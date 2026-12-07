/**
 * Process configuration. Secrets come from the environment or the caller's
 * HTTP headers. Nothing in this file has a default API key.
 */

export type EndpointProfile = "rest" | "session";
export type TransportMode = "http" | "stdio";

export interface OAuthConfig {
  /** When false, the MCP endpoint does not challenge with OAuth. */
  enabled: boolean;
  /** Issuer the protected-resource metadata will advertise. MOS does not publish this yet. */
  authorizationServer: string;
  /** Scopes advertised to clients. MOS must honor them once an authorization server exists. */
  scopes: string[];
  /**
   * Canonical resource identifier (RFC 8707). Defaults to the request origin + /mcp
   * when unset.
   */
  resource?: string;
}

export interface ServerConfig {
  transport: TransportMode;
  host: string;
  port: number;
  /** REST base for resource tools. Default: https://mos-systems.ch/api/v1/public */
  apiBaseUrl: string;
  /** Origin that serves the verified /api/health and /api/status routes. */
  platformOrigin: string;
  endpointProfile: EndpointProfile;
  /**
   * Server-side key used by stdio, and by HTTP only when allowEnvApiKeyOnHttp is set.
   * A shared remote deployment should leave this empty and take the key from the caller.
   */
  apiKey?: string;
  allowEnvApiKeyOnHttp: boolean;
  /** Forwarded as X-Company-Id only when set. Observed in the web app, not verified on the public API. */
  companyId?: string;
  /** Forwarded as X-MOS-Lang only when set. Observed in the web app, not verified on the public API. */
  lang?: string;
  requestTimeoutMs: number;
  maxResponseBytes: number;
  /** JSON responses are easier to curl. SSE remains available when this is false. */
  jsonResponse: boolean;
  oauth: OAuthConfig;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const DEFAULT_SCOPES = [
  "contacts:read",
  "contacts:write",
  "offers:read",
  "offers:write",
  "invoices:read",
  "invoices:write",
  "projects:read",
  "tickets:read",
  "tickets:write",
];

export function loadConfig(env: Record<string, string | undefined> = process.env): ServerConfig {
  const transport = parseTransport(env.MOS_TRANSPORT);
  const apiBaseUrl = stripSlash(env.MOS_API_BASE_URL?.trim() || "https://mos-systems.ch/api/v1/public");
  const platformOrigin = stripSlash(env.MOS_PLATFORM_ORIGIN?.trim() || originOf(apiBaseUrl));
  assertHttpUrl(apiBaseUrl, "MOS_API_BASE_URL");
  assertHttpUrl(platformOrigin, "MOS_PLATFORM_ORIGIN");

  const profileRaw = (env.MOS_ENDPOINT_PROFILE?.trim() || "rest").toLowerCase();
  if (profileRaw !== "rest" && profileRaw !== "session") {
    throw new ConfigError("MOS_ENDPOINT_PROFILE must be 'rest' or 'session'.");
  }

  const authorizationServer = stripSlash(
    env.MOS_OAUTH_AUTHORIZATION_SERVER?.trim() || platformOrigin,
  );
  assertHttpUrl(authorizationServer, "MOS_OAUTH_AUTHORIZATION_SERVER");

  const resource = env.MOS_OAUTH_RESOURCE?.trim();
  if (resource) assertHttpUrl(resource, "MOS_OAUTH_RESOURCE");

  const apiKey = blankToUndefined(env.MOS_API_KEY);
  if (apiKey) assertHeaderSafe(apiKey, "MOS_API_KEY");

  const companyId = blankToUndefined(env.MOS_COMPANY_ID);
  if (companyId && !/^[\w.-]{1,64}$/.test(companyId)) {
    throw new ConfigError("MOS_COMPANY_ID must be 1-64 characters of letters, numbers, '.', '_' or '-'.");
  }
  const lang = blankToUndefined(env.MOS_LANG);
  if (lang && !/^[A-Za-z0-9_-]{1,16}$/.test(lang)) {
    throw new ConfigError("MOS_LANG must be a short language tag such as de or de-CH.");
  }

  return {
    transport,
    host: env.HOST?.trim() || "0.0.0.0",
    port: parsePort(env.PORT, 8787),
    apiBaseUrl,
    platformOrigin,
    endpointProfile: profileRaw,
    apiKey,
    allowEnvApiKeyOnHttp: parseBool(env.MOS_ALLOW_ENV_API_KEY_ON_HTTP),
    companyId,
    lang,
    requestTimeoutMs: parsePort(env.MOS_REQUEST_TIMEOUT_MS, 20_000),
    maxResponseBytes: parsePort(env.MOS_MAX_RESPONSE_BYTES, 1_000_000),
    jsonResponse: env.MOS_MCP_JSON_RESPONSE === undefined ? true : parseBool(env.MOS_MCP_JSON_RESPONSE),
    oauth: {
      enabled: parseBool(env.MOS_OAUTH_ENABLED),
      authorizationServer,
      scopes: parseScopes(env.MOS_OAUTH_SCOPES),
      resource: resource || undefined,
    },
  };
}

export function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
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

function parsePort(value: string | undefined, fallback: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) {
    throw new ConfigError(`Invalid numeric value '${value}'.`);
  }
  return parsed;
}

function parseScopes(value: string | undefined): string[] {
  const source = value?.trim() ? value.split(",") : DEFAULT_SCOPES;
  const scopes = source.map((item) => item.trim()).filter(Boolean);
  if (scopes.some((scope) => !/^[\w:./-]{1,80}$/.test(scope))) {
    throw new ConfigError("MOS_OAUTH_SCOPES contains an invalid scope token.");
  }
  return scopes;
}

function stripSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

function originOf(urlValue: string): string {
  return new URL(urlValue).origin;
}

function assertHttpUrl(value: string, name: string): void {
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
}

function assertHeaderSafe(value: string, name: string): void {
  if (/[\r\n]/.test(value)) throw new ConfigError(`${name} contains a newline.`);
}

function blankToUndefined(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
