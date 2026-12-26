import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import type { LegacyNoticeConfig, ServerConfig } from "./config.js";
import { callerCredentials, type CallerCredentials } from "./context.js";
import { INFO_PAGE_HEADERS, infoPage } from "./infoPage.js";
import { createMcpServer, SERVER_VERSION } from "./server.js";

export interface AppDependencies {
  fetch?: typeof fetch;
}

/**
 * CORS headers as https://mcp.mos-systems.ch sends them, plus Deprecation, Link and Sunset
 * in the exposed headers (legacy notice, see legacyNoticeHeaders).
 */
export const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-expose-headers": "Mcp-Session-Id, MCP-Protocol-Version, Deprecation, Link, Sunset",
  "access-control-allow-headers":
    "Content-Type, Accept, Authorization, X-MOS-API-Key, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
};

/** Section of the repository README that explains the legacy server and maps old tool names to new ones. */
export const DEPRECATION_INFO_URL = "https://github.com/MOS-Systems/mos-systems-mcp#eigenbau-legacy";

/**
 * Headers that mark every response of this legacy server as deprecated:
 * Deprecation (RFC 9745, Structured Field Date "@<Unix seconds>"), Link with
 * rel="successor-version" (RFC 5829) and rel="deprecation" (RFC 9745), and Sunset
 * (RFC 8594, HTTP-date) only when a sunset date is configured.
 */
export function legacyNoticeHeaders(notice: LegacyNoticeConfig): Record<string, string> {
  const headers: Record<string, string> = {
    deprecation: `@${Math.floor(notice.deprecationAt / 1000)}`,
    link: `<${notice.successorUrl}>; rel="successor-version", <${DEPRECATION_INFO_URL}>; rel="deprecation"; type="text/html"`,
  };
  if (notice.sunsetAt !== undefined) headers.sunset = new Date(notice.sunsetAt).toUTCString();
  return headers;
}

/** CORS and legacy notice headers, set on every HTTP response of this server. */
export function standardHeaders(config: ServerConfig): Record<string, string> {
  return { ...CORS_HEADERS, ...legacyNoticeHeaders(config.legacyNotice) };
}

export function createFetchHandler(
  config: ServerConfig,
  deps: AppDependencies = {},
): (request: Request) => Promise<Response> {
  const extraHeaders = standardHeaders(config);
  const withCors = (response: Response) => withHeaders(response, extraHeaders);
  return async (request) => {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }

    if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/health") {
      const response = json(
        { ok: true, service: "mos-systems", version: SERVER_VERSION, transport: "streamable-http", mcp: "/mcp" },
        200,
        { "cache-control": "no-store" },
      );
      if (request.method === "HEAD") {
        return withCors(new Response(null, { status: 200, headers: response.headers }));
      }
      return withCors(response);
    }

    if ((request.method === "GET" || request.method === "HEAD") && url.pathname === "/") {
      const page =
        request.method === "GET"
          ? infoPage(SERVER_VERSION, config.legacyNotice.successorUrl, config.legacyNotice.sunsetAt)
          : null;
      return withCors(new Response(page, { status: 200, headers: INFO_PAGE_HEADERS }));
    }

    if (url.pathname !== "/mcp") {
      return withCors(
        json({ error: "not_found", message: "MOS Systems MCP. Use GET /health and POST /mcp (Streamable HTTP)." }, 404),
      );
    }

    const credentials = extractCredentials(request);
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
        return withCors(json({ jsonrpc: "2.0", error: { code: -32603, message: "Internal server error" }, id: null }, 500));
      } finally {
        await transport.close().catch(() => undefined);
        await server.close().catch(() => undefined);
      }
    });
  };
}

/** X-MOS-API-Key wins over Authorization when both are present. The header the caller used is forwarded. */
export function extractCredentials(request: Request): CallerCredentials {
  const headerKey = request.headers.get("x-mos-api-key")?.trim();
  const authorization = request.headers.get("authorization")?.trim();
  const bearer = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (headerKey) return { apiKey: headerKey, forward: "x-mos-api-key" };
  if (bearer) return { apiKey: bearer, forward: "authorization" };
  return { forward: "authorization" };
}

function json(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra },
  });
}

function withHeaders(response: Response, extra: Record<string, string>): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
