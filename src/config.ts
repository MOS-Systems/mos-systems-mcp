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
}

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
  };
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
