import type { ServerConfig } from "./config.js";

/**
 * OAuth 2.1 readiness for MCP (RFC 9728 protected-resource metadata).
 * The metadata and the WWW-Authenticate challenge exist only when
 * MOS_OAUTH_ENABLED=true. MOS itself does not publish an authorization server yet.
 */

export interface ProtectedResourceMetadata {
  resource: string;
  authorization_servers: string[];
  bearer_methods_supported: ["header"];
  scopes_supported: string[];
  resource_name: string;
  resource_documentation: string;
}

const WELL_KNOWN = "/.well-known/oauth-protected-resource";

export function isProtectedResourceMetadataPath(pathname: string): boolean {
  return pathname === WELL_KNOWN || pathname === `${WELL_KNOWN}/mcp`;
}

export function metadataDocument(config: ServerConfig, resource: string): ProtectedResourceMetadata {
  return {
    resource,
    authorization_servers: [config.oauth.authorizationServer],
    bearer_methods_supported: ["header"],
    scopes_supported: config.oauth.scopes,
    resource_name: "MOS Systems MCP",
    resource_documentation: "https://mos-systems.ch/landingpage/mos-api",
  };
}

export function resourceIdentifier(config: ServerConfig, origin: string): string {
  return config.oauth.resource ?? `${origin}/mcp`;
}

/** RFC 9728 challenge. `resource_metadata` is the well-known URL, not the resource URL. */
export function wwwAuthenticate(metadataUrl: string): string {
  return `Bearer realm="mos-systems", resource_metadata="${metadataUrl}"`;
}

export function metadataUrlFor(origin: string): string {
  return `${origin}${WELL_KNOWN}/mcp`;
}

export function publicOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = firstToken(request.headers.get("x-forwarded-host"));
  const proto = firstToken(request.headers.get("x-forwarded-proto"));
  const safeHost = host && /^[A-Za-z0-9.-]+(?::\d{1,5})?$/.test(host) ? host : url.host;
  const safeProto = proto === "https" || proto === "http" ? proto : url.protocol.replace(":", "");
  return `${safeProto}://${safeHost}`;
}

function firstToken(value: string | null): string | undefined {
  const token = value?.split(",")[0]?.trim();
  return token || undefined;
}
