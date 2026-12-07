import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { ServerConfig } from "./config.js";
import { callerCredentials, type CallerCredentials, type KeyForward } from "./context.js";
import {
  isProtectedResourceMetadataPath,
  metadataDocument,
  metadataUrlFor,
  publicOrigin,
  resourceIdentifier,
  wwwAuthenticate,
} from "./oauth.js";
import { createMcpServer, SERVER_VERSION } from "./server.js";

export interface AppDependencies {
  fetch?: typeof fetch;
}

export function createFetchHandler(
  config: ServerConfig,
  deps: AppDependencies = {},
): (request: Request) => Promise<Response> {
  return async (request) => {
    const origin = publicOrigin(request);
    const credentials = extractCredentials(request);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }

    if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/healthz")) {
      return withCors(json({
        ok: true,
        name: "mos-systems-mcp",
        version: SERVER_VERSION,
        mcp: "/mcp",
        endpointProfile: config.endpointProfile,
        apiBaseUrl: config.apiBaseUrl,
        oauthEnabled: config.oauth.enabled,
      }));
    }

    if (request.method === "GET" && isProtectedResourceMetadataPath(url.pathname)) {
      if (!config.oauth.enabled) {
        return withCors(json({
          error: "oauth_disabled",
          message: "Protected-resource metadata is off. Set MOS_OAUTH_ENABLED=true once MOS publishes an authorization server.",
        }, 404));
      }
      const resource = resourceIdentifier(config, origin);
      return withCors(json(metadataDocument(config, resource), 200, {
        "cache-control": "no-store",
      }));
    }

    if (url.pathname !== "/mcp") {
      return withCors(json({ error: "not_found", mcp: "/mcp" }, 404));
    }

    if (config.oauth.enabled && !credentials.apiKey) {
      const challenge = wwwAuthenticate(metadataUrlFor(origin));
      return withCors(json({
        error: "unauthorized",
        message: "This MCP server requires a MOS access token or API key because MOS_OAUTH_ENABLED=true.",
      }, 401, { "www-authenticate": challenge }));
    }

    return callerCredentials.run(credentials, async () => {
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: config.jsonResponse,
      });
      const server = createMcpServer(config, deps.fetch ?? fetch);
      try {
        await server.connect(transport);
        const response = await transport.handleRequest(request);
        return withCors(response);
      } catch {
        return withCors(json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: null,
        }, 500));
      } finally {
        await transport.close().catch(() => undefined);
        await server.close().catch(() => undefined);
      }
    });
  };
}

export function extractCredentials(request: Request): CallerCredentials {
  const headerKey = request.headers.get("x-mos-api-key")?.trim();
  const authorization = request.headers.get("authorization")?.trim();
  const bearer = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (headerKey && bearer && headerKey !== bearer) {
    return { apiKey: headerKey, forward: "x-mos-api-key" };
  }
  if (headerKey) return { apiKey: headerKey, forward: "x-mos-api-key" };
  if (bearer) return { apiKey: bearer, forward: "authorization" };
  return { forward: "both" };
}

export function credentialForwardForTests(value: KeyForward): KeyForward {
  return value;
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra },
  });
}

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("access-control-allow-origin", "*");
  headers.set(
    "access-control-allow-headers",
    "content-type, accept, authorization, x-mos-api-key, mcp-protocol-version, mcp-session-id, last-event-id",
  );
  headers.set("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
  headers.set("access-control-expose-headers", "www-authenticate, mcp-session-id, mcp-protocol-version");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
