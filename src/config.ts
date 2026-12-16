/**
 * Process configuration. Secrets come from the environment (stdio) or the
 * caller's HTTP headers. Nothing in this file has a default API key.
 */

export type TransportMode = "http" | "stdio";

export interface ServerConfig {
  transport: TransportMode;
  host: string;
  port: number;
  /** Origin of the MOS platform. Tools call /api/v1/public/… and /api/v1/answer/… below it. */
  apiOrigin: string;
  /**
   * Server-side key used by stdio, and by HTTP only when allowEnvApiKeyOnHttp is set.
   * A shared remote deployment leaves this empty and takes the key from each request.
   */
  apiKey?: string;
  allowEnvApiKeyOnHttp: boolean;
  requestTimeoutMs: number;
  maxResponseBytes: number;
  /** JSON responses instead of an SSE stream for POST /mcp. */
  jsonResponse: boolean;
  /**
   * Ask MOS for the live map (GET /api/v1/public/ai/map) in mos_where_is and mos://map.
   * Off by default: MOS does not serve that endpoint yet, so every call would only end in HTTP 404.
   */
  liveMap: boolean;
  /** Largest request body the Node server reads, in bytes. Larger bodies get HTTP 413. */
  maxRequestBytes: number;
  /** Deprecation notice of this legacy server: sent as HTTP headers on every response and shown on GET /. */
  legacyNotice: LegacyNoticeConfig;
}

/**
 * This server is the former self-built (legacy) MOS MCP server. The official server is
 * https://mos-systems.ch/mcp. Every HTTP response carries Deprecation (RFC 9745),
 * Link rel="successor-version" (RFC 5829) and, only when a date is set, Sunset (RFC 8594).
 */
export interface LegacyNoticeConfig {
  /** MOS_SUCCESSOR_URL. Target of Link rel="successor-version" and of the notice on GET /. */
  successorUrl: string;
  /** MOS_DEPRECATION_DATE as Unix milliseconds (UTC). */
  deprecationAt: number;
  /** MOS_SUNSET_DATE as Unix milliseconds (UTC); undefined means no Sunset header. */
  sunsetAt?: number;
}

export const DEFAULT_SUCCESSOR_URL = "https://mos-systems.ch/mcp";
/** 15 December 2026, 00:00:00 UTC. */
export const DEFAULT_DEPRECATION_DATE = "2026-12-15";
/**
 * 15 March 2027, 00:00:00 UTC. Approved for delivery on 16 December 2026 (variant A).
 * Used when MOS_SUNSET_DATE is unset. An explicit empty value omits the Sunset header.
 */
export const DEFAULT_SUNSET_DATE = "2027-03-15";

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

export function loadConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const transport = parseTransport(env.MOS_TRANSPORT);
  const apiOrigin = stripSlash(env.MOS_API_ORIGIN?.trim() || "https://mos-systems.ch");
  assertOrigin(apiOrigin, "MOS_API_ORIGIN");

  const apiKey = blankToUndefined(env.MOS_API_KEY);
  if (apiKey && /[\r\n]/.test(apiKey)) throw new ConfigError("MOS_API_KEY contains a newline.");

  return {
    transport,
    host: env.HOST?.trim() || "0.0.0.0",
    port: parseInteger(env.PORT, 8787, 0, 65535),
    apiOrigin,
    apiKey,
    allowEnvApiKeyOnHttp: parseBool(env.MOS_ALLOW_ENV_API_KEY_ON_HTTP),
    requestTimeoutMs: parseInteger(env.MOS_FETCH_TIMEOUT_MS, 25_000, 1, 600_000),
    maxResponseBytes: parseInteger(env.MOS_MAX_RESPONSE_BYTES, 5_000_000, 1, 100_000_000),
    jsonResponse: env.MOS_MCP_JSON_RESPONSE === undefined ? true : parseBool(env.MOS_MCP_JSON_RESPONSE),
    liveMap: parseBool(env.MOS_LIVE_MAP),
    maxRequestBytes: parseInteger(env.MOS_MAX_REQUEST_BYTES, 1_000_000, 1_024, 50_000_000),
    legacyNotice: parseLegacyNotice(env),
  };
}

/** Invalid values stop the start with a ConfigError, like every other setting in this file. */
function parseLegacyNotice(env: Record<string, string | undefined>): LegacyNoticeConfig {
  const successorUrl = parseSuccessorUrl(env.MOS_SUCCESSOR_URL?.trim() || DEFAULT_SUCCESSOR_URL);
  const deprecationAt = parseUtcDate(env.MOS_DEPRECATION_DATE?.trim() || DEFAULT_DEPRECATION_DATE, "MOS_DEPRECATION_DATE");
  const sunsetAt = parseSunset(env, deprecationAt);
  return { successorUrl, deprecationAt, sunsetAt };
}

/**
 * Unset means the approved shutdown date. An explicit empty string omits Sunset,
 * so a deployment can still turn the header off without a code change.
 */
function parseSunset(env: Record<string, string | undefined>, deprecationAt: number): number | undefined {
  if (env.MOS_SUNSET_DATE === undefined) {
    return sunsetNotBefore(parseUtcDate(DEFAULT_SUNSET_DATE, "MOS_SUNSET_DATE"), deprecationAt);
  }
  const raw = env.MOS_SUNSET_DATE.trim();
  if (raw === "") return undefined;
  return sunsetNotBefore(parseUtcDate(raw, "MOS_SUNSET_DATE"), deprecationAt);
}

function sunsetNotBefore(sunsetAt: number, deprecationAt: number): number {
  // RFC 9745 section 4: the Sunset time must not be earlier than the Deprecation time.
  if (sunsetAt < deprecationAt) {
    throw new ConfigError("MOS_SUNSET_DATE must not be earlier than MOS_DEPRECATION_DATE.");
  }
  return sunsetAt;
}

function parseSuccessorUrl(value: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ConfigError("MOS_SUCCESSOR_URL is not a valid URL.");
  }
  if (url.username || url.password) {
    throw new ConfigError("MOS_SUCCESSOR_URL must not contain embedded credentials.");
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost(url.hostname))) {
    throw new ConfigError("MOS_SUCCESSOR_URL must use https (http is allowed only for localhost).");
  }
  if (url.search || url.hash) {
    throw new ConfigError("MOS_SUCCESSOR_URL must not contain a query or fragment.");
  }
  // URL serialization percent-encodes characters such as < > " and spaces, so the value is safe in a Link header.
  return url.href;
}

/**
 * Accepts an ISO date (2026-12-15, read as 00:00:00 UTC) or an ISO UTC timestamp
 * (2026-12-15T00:00:00Z). Returns Unix milliseconds rounded down to whole seconds.
 */
function parseUtcDate(value: string, name: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})Z)?$/.exec(value);
  if (!match) {
    throw new ConfigError(`${name} must be an ISO date such as 2026-12-15 or 2026-12-15T00:00:00Z.`);
  }
  const [year, month, day, hour, minute, second] = match.slice(1).map((part) => Number(part ?? "0")) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const ms = Date.UTC(year, month - 1, day, hour, minute, second);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59 ||
    second > 59
  ) {
    throw new ConfigError(`${name} is not a valid calendar date.`);
  }
  return ms;
}

export function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1" || hostname === "[::1]";
}

function parseTransport(value: string | undefined): TransportMode {
  const raw = (value?.trim() || "http").toLowerCase();
  if (raw === "http" || raw === "stdio") return raw;
  throw new ConfigError("MOS_TRANSPORT must be 'http' or 'stdio'.");
}

function parseBool(value: string | undefined): boolean {
  if (!value) return false;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function parseInteger(value: string | undefined, fallback: number, min: number, max: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new ConfigError(`Invalid numeric value '${value}'.`);
  }
  return parsed;
}

function stripSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function assertOrigin(value: string, name: string): void {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ConfigError(`${name} is not a valid URL.`);
  }
  if (url.username || url.password) {
    throw new ConfigError(`${name} must not contain embedded credentials.`);
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost(url.hostname))) {
    throw new ConfigError(`${name} must use https (http is allowed only for localhost).`);
  }
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new ConfigError(`${name} must be an origin such as https://mos-systems.ch, without a path.`);
  }
}

function blankToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
