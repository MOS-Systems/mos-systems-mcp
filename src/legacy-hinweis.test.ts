import { readFileSync } from "node:fs";
import { request as httpRequest, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { describe, expect, it, vi } from "vitest";
import { CORS_HEADERS, createFetchHandler, DEPRECATION_INFO_URL } from "./app.js";
import { ConfigError, DEFAULT_SUCCESSOR_URL, DEFAULT_SUNSET_DATE, loadConfig } from "./config.js";
import { infoPage } from "./infoPage.js";
import { startHttpServer } from "./nodeAdapter.js";
import { SERVER_VERSION } from "./server.js";

/**
 * Legacy notice (variant A, approved for delivery on 16 December 2026): every HTTP response
 * of this former self-built server says that it is deprecated, points to
 * https://mos-systems.ch/mcp, and carries Sunset for 15 March 2027 unless MOS_SUNSET_DATE
 * is set to an empty string. The live host is updated by hand; see docs/DEPLOY_PLESK.md.
 * No network: the MOS origin is a closed local port and no test calls a tool.
 */

const testEnv = { MOS_TRANSPORT: "http", MOS_API_ORIGIN: "http://127.0.0.1:9" };

function config(extra: Record<string, string> = {}) {
  return loadConfig({ ...testEnv, ...extra });
}

/** 15 December 2026, 00:00:00 UTC. */
const DEFAULT_DEPRECATION = "@1797292800";
/** 15 March 2027, 00:00:00 UTC, the approved shutdown date. */
const DEFAULT_SUNSET = "Mon, 15 Mar 2027 00:00:00 GMT";
const SUCCESSOR_LINK = '<https://mos-systems.ch/mcp>; rel="successor-version"';
const DEPRECATION_LINK = '<https://github.com/MOS-Systems/mos-systems-mcp#eigenbau-legacy>; rel="deprecation"; type="text/html"';
/** IMF-fixdate as required for HTTP-date (RFC 9110 section 5.6.7), always GMT. */
const HTTP_DATE = /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/;

const initializeBody = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
});

function initializeRequest(): Request {
  return new Request("http://127.0.0.1/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
    body: initializeBody,
  });
}

function expectLegacyHeaders(headers: Headers, sunset: string | null = DEFAULT_SUNSET): void {
  expect(headers.get("deprecation")).toBe(DEFAULT_DEPRECATION);
  expect(headers.get("deprecation")).toMatch(/^@\d+$/);
  const link = headers.get("link") ?? "";
  expect(link).toContain(SUCCESSOR_LINK);
  expect(link).toContain(DEPRECATION_LINK);
  if (sunset === null) expect(headers.get("sunset")).toBeNull();
  else {
    expect(headers.get("sunset")).toBe(sunset);
    expect(headers.get("sunset")).toMatch(HTTP_DATE);
  }
  expect(headers.get("access-control-expose-headers")).toBe(
    "Mcp-Session-Id, MCP-Protocol-Version, Deprecation, Link, Sunset",
  );
}

describe("legacy notice headers (fetch handler: Worker, Vercel and Node)", () => {
  it("are on GET /, HEAD /, /health, POST /mcp initialize, OPTIONS and 404", async () => {
    const handler = createFetchHandler(config());
    const responses = [
      await handler(new Request("http://127.0.0.1/")),
      await handler(new Request("http://127.0.0.1/", { method: "HEAD" })),
      await handler(new Request("http://127.0.0.1/health")),
      await handler(new Request("http://127.0.0.1/health", { method: "HEAD" })),
      await handler(initializeRequest()),
      await handler(new Request("http://127.0.0.1/mcp", { method: "OPTIONS" })),
      await handler(new Request("http://127.0.0.1/does-not-exist")),
      await handler(new Request("http://127.0.0.1/", { method: "POST", body: "{}" })),
    ];
    expect(responses.map((response) => response.status)).toEqual([200, 200, 200, 200, 200, 204, 404, 404]);
    for (const response of responses) expectLegacyHeaders(response.headers);
  });

  it("are on error answers of /mcp (client without text/event-stream)", async () => {
    const response = await createFetchHandler(config())(new Request("http://127.0.0.1/mcp"));
    expect(response.status).toBeGreaterThanOrEqual(400);
    expectLegacyHeaders(response.headers);
  });

  it("do not change the MCP answer itself", async () => {
    const response = await createFetchHandler(config())(initializeRequest());
    const body = (await response.json()) as any;
    expect(body.result.serverInfo.name).toBe("mos-systems");
    expect(body.result.serverInfo.version).toBe("1.0.0");
    expect(SERVER_VERSION).toBe("1.0.0");
  });

  it("send Sunset for 15 March 2027 by default, and omit it when MOS_SUNSET_DATE is empty", async () => {
    const response = await createFetchHandler(config())(new Request("http://127.0.0.1/health"));
    const sunset = response.headers.get("sunset");
    expect(sunset).toBe(DEFAULT_SUNSET);
    expect(Date.parse(sunset!)).toBe(Date.UTC(2027, 2, 15));
    expect(config().legacyNotice.sunsetAt).toBe(Date.UTC(2027, 2, 15));
    expect(DEFAULT_SUNSET_DATE).toBe("2027-03-15");

    const omitted = await createFetchHandler(config({ MOS_SUNSET_DATE: "" }))(new Request("http://127.0.0.1/health"));
    expectLegacyHeaders(omitted.headers, null);
  });

  it("take MOS_DEPRECATION_DATE and MOS_SUCCESSOR_URL from the environment", async () => {
    const successor = "https://mos-systems.ch/mcp/free";
    const handler = createFetchHandler(
      config({ MOS_SUCCESSOR_URL: successor, MOS_DEPRECATION_DATE: "2027-01-01T12:00:00Z" }),
    );
    const response = await handler(new Request("http://127.0.0.1/"));
    expect(response.headers.get("deprecation")).toBe(`@${Date.UTC(2027, 0, 1, 12) / 1000}`);
    expect(response.headers.get("link")).toContain(`<${successor}>; rel="successor-version"`);
    expect(response.headers.get("link")).not.toContain(SUCCESSOR_LINK);
    const html = await response.text();
    expect(html).toContain(`href="${successor}"`);
  });

  it("are on the 500 answer of /mcp when the transport fails", async () => {
    const spy = vi
      .spyOn(WebStandardStreamableHTTPServerTransport.prototype, "handleRequest")
      .mockRejectedValue(new Error("test: transport failed"));
    try {
      const response = await createFetchHandler(config())(initializeRequest());
      expect(spy).toHaveBeenCalled();
      expect(response.status).toBe(500);
      expectLegacyHeaders(response.headers);
      expect(response.headers.get("access-control-allow-origin")).toBe("*");
    } finally {
      spy.mockRestore();
    }
  });

  it("keep MOS_SUCCESSOR_URL safe in the Link header and on the info page", async () => {
    const handler = createFetchHandler(config({ MOS_SUCCESSOR_URL: "https://mos-systems.ch/a b<c>\"d'e&f" }));
    const response = await handler(new Request("http://127.0.0.1/"));
    const link = response.headers.get("link") ?? "";
    expect(link.startsWith('<https://mos-systems.ch/a%20b%3Cc%3E%22d\'e&f>; rel="successor-version"')).toBe(true);
    expect(link.split("<")).toHaveLength(3);
    expect(link.split(">")).toHaveLength(3);
    const html = await response.text();
    expect(html).toContain('href="https://mos-systems.ch/a%20b%3Cc%3E%22d&#39;e&#38;f"');
    expect(html).not.toContain("d'e");
    expect(html).not.toContain("e&f");
  });

  it("escape the successor URL on the info page", () => {
    const html = infoPage("1.0.0", 'https://x.test/"><script>');
    expect(html).not.toContain("<script");
    expect(html).not.toContain('x.test/">');
    expect(html).toContain('href="https://x.test/&#34;&#62;&#60;script&#62;"');
  });

  it("reject invalid settings at start", () => {
    expect(() => config({ MOS_DEPRECATION_DATE: "true" })).toThrow(ConfigError);
    expect(() => config({ MOS_DEPRECATION_DATE: "15.12.2026" })).toThrow(ConfigError);
    expect(() => config({ MOS_DEPRECATION_DATE: "2026-02-30" })).toThrow(ConfigError);
    expect(() => config({ MOS_SUNSET_DATE: "2026-12-14" })).toThrow(/must not be earlier/);
    expect(() => config({ MOS_SUCCESSOR_URL: "not a url" })).toThrow(ConfigError);
    expect(() => config({ MOS_SUCCESSOR_URL: "http://example.com/mcp" })).toThrow(/https/);
    expect(() => config({ MOS_SUCCESSOR_URL: "https://user:pw@mos-systems.ch/mcp" })).toThrow(/credentials/);
    expect(config({ MOS_SUNSET_DATE: "" }).legacyNotice.sunsetAt).toBeUndefined();
    expect(config().legacyNotice.successorUrl).toBe(DEFAULT_SUCCESSOR_URL);
  });
});

describe("info page on GET /", () => {
  it("opens with a deprecation notice in German and English that names the official server", async () => {
    const response = await createFetchHandler(config())(new Request("http://127.0.0.1/"));
    const html = await response.text();
    const notice = html.indexOf('class="deprecated"');
    expect(notice).toBeGreaterThan(-1);
    expect(notice).toBeLessThan(html.indexOf("Model-Context-Protocol-Server"));
    expect(html).toContain("Dieser Server ist der frühere Eigenbau (Legacy) und veraltet.");
    expect(html).toContain("This server is the former self-built (legacy) server and is deprecated.");
    expect(html).toContain('href="https://mos-systems.ch/mcp"');
    expect(html).toContain("https://mos-systems.ch/mcp/free");
    expect(html).toContain(`href="${DEPRECATION_INFO_URL}"`);
    expect(html).toContain("OAuth");
    expect(html).toContain("Abschaltung: nach dem 15.03.2027 (00:00:00 UTC).");
    expect(html).toContain("Shutdown: after 15 March 2027 (00:00:00 UTC).");
    expect(html).not.toMatch(/<script|<iframe|<img|<link|<form|\bsrc=|@import|url\(/i);
    expect(response.headers.get("content-security-policy")).toBe(
      "default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    );
    expect(html).not.toContain("ß");
  });

  it("names no shutdown date when MOS_SUNSET_DATE is empty", async () => {
    const response = await createFetchHandler(config({ MOS_SUNSET_DATE: "" }))(new Request("http://127.0.0.1/"));
    const html = await response.text();
    expect(html).toContain("Dieser Server ist der frühere Eigenbau (Legacy) und veraltet.");
    expect(html).not.toMatch(/Abschaltung|Shutdown|abgeschaltet|shut ?down/i);
    expect(response.headers.get("sunset")).toBeNull();
  });
});

describe("pending deploy of the legacy notice", () => {
  it("stays filled until the live host serves variant A and compare:live matches", () => {
    const pending = JSON.parse(readFileSync(new URL("../test/pending-deploy.json", import.meta.url), "utf8")) as {
      host: string;
      variant: string;
      sunset: string;
      changed: Record<string, { paths: string[] }>;
    };
    expect(pending.host).toBe("https://mcp.mos-systems.ch");
    expect(pending.variant).toBe("A");
    expect(pending.sunset).toBe("2027-03-15");
    expect(pending.changed["legacy-notice"]?.paths).toEqual(["Deprecation", "Link", "Sunset", "GET /"]);
  });
});

describe("/health is unchanged", () => {
  it("keeps status, body and cache header", async () => {
    const response = await createFetchHandler(config({ MOS_SUNSET_DATE: "2027-03-15" }))(
      new Request("http://127.0.0.1/health"),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(await response.text()).toBe(
      '{"ok":true,"service":"mos-systems","version":"1.0.0","transport":"streamable-http","mcp":"/mcp"}',
    );
    for (const [key, value] of Object.entries(CORS_HEADERS)) expect(response.headers.get(key)).toBe(value);
  });
});

describe("legacy notice headers on the Node server (Plesk, Vercel)", () => {
  interface Answer {
    status: number;
    headers: IncomingHttpHeaders;
  }

  function send(
    port: number,
    method: string,
    path: string,
    body?: string,
    contentLength?: number,
    host?: string,
  ): Promise<Answer> {
    return new Promise((resolve, reject) => {
      const headers: Record<string, string | number> = {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      };
      if (contentLength !== undefined) headers["content-length"] = contentLength;
      if (host !== undefined) headers.host = host;
      const req = httpRequest({ host: "127.0.0.1", port, path, method, headers }, (res) => {
        res.resume();
        res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers }));
      });
      req.on("error", (error: NodeJS.ErrnoException) => {
        if (error.code !== "ECONNRESET" && error.code !== "EPIPE") reject(error);
      });
      if (body !== undefined) req.write(body);
      req.end();
    });
  }

  it("are on the 500 answer (request cannot be read), with CORS", async () => {
    const server = startHttpServer(loadConfig({ ...testEnv, HOST: "127.0.0.1", PORT: "0" }));
    try {
      await new Promise<void>((resolve) => server.once("listening", () => resolve()));
      const port = (server.address() as AddressInfo).port;
      // An invalid Host header makes the URL of the request unreadable: internal_error.
      const answer = await send(port, "GET", "/health", undefined, undefined, "bad host");
      expect(answer.status).toBe(500);
      expect(answer.headers.deprecation).toBe(DEFAULT_DEPRECATION);
      expect(answer.headers.link).toContain(SUCCESSOR_LINK);
      expect(answer.headers.link).toContain(DEPRECATION_LINK);
      expect(answer.headers.sunset).toBe(DEFAULT_SUNSET);
      expect(answer.headers["access-control-allow-origin"]).toBe("*");
      expect(answer.headers["access-control-expose-headers"]).toContain("Deprecation, Link, Sunset");
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it("are on 200, 404 and 413 answers", async () => {
    const server = startHttpServer(
      loadConfig({ ...testEnv, HOST: "127.0.0.1", PORT: "0", MOS_MAX_REQUEST_BYTES: "4096", MOS_SUNSET_DATE: "2027-03-15" }),
    );
    try {
      await new Promise<void>((resolve) => server.once("listening", () => resolve()));
      const port = (server.address() as AddressInfo).port;
      const answers = [
        await send(port, "GET", "/"),
        await send(port, "GET", "/health"),
        await send(port, "POST", "/mcp", initializeBody, Buffer.byteLength(initializeBody)),
        await send(port, "GET", "/nothing-here"),
        await send(port, "POST", "/mcp", "{}", 10_000_000),
      ];
      expect(answers.map((answer) => answer.status)).toEqual([200, 200, 200, 404, 413]);
      for (const answer of answers) {
        expect(answer.headers.deprecation).toBe(DEFAULT_DEPRECATION);
        expect(answer.headers.link).toContain(SUCCESSOR_LINK);
        expect(answer.headers.link).toContain(DEPRECATION_LINK);
        expect(answer.headers.sunset).toBe("Mon, 15 Mar 2027 00:00:00 GMT");
        expect(answer.headers["access-control-expose-headers"]).toContain("Deprecation, Link, Sunset");
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
