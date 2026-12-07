import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";
import { ENDPOINTS, PLATFORM_ROUTES } from "./endpoints.js";
import { createFetchHandler } from "./app.js";
import { MosClient } from "./mosClient.js";
import { TOOL_NAMES } from "./tools.js";

const testEnv = {
  MOS_TRANSPORT: "http",
  MOS_API_BASE_URL: "http://127.0.0.1:9/api/v1/public",
  MOS_PLATFORM_ORIGIN: "http://127.0.0.1:9",
  MOS_OAUTH_AUTHORIZATION_SERVER: "http://127.0.0.1:9",
};

function config(extra: Record<string, string> = {}) {
  return loadConfig({ ...testEnv, ...extra });
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

async function rpc(
  handler: (request: Request) => Promise<Response>,
  method: string,
  params: unknown,
  headers: Record<string, string> = {},
  id = 1,
): Promise<{ status: number; body: unknown; headers: Headers }> {
  const response = await handler(
    new Request("http://127.0.0.1/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        ...headers,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    }),
  );
  const body: unknown = await response.json();
  return { status: response.status, body, headers: response.headers };
}

describe("configuration", () => {
  it("rejects a non-https public base URL", () => {
    expect(() => loadConfig({ MOS_API_BASE_URL: "http://mos-systems.ch/api/v1/public" })).toThrow(/https/);
  });

  it("rejects an API key with a newline", () => {
    expect(() => loadConfig({ ...testEnv, MOS_API_KEY: "abc\nBearer evil" })).toThrow(/newline/);
  });
});

describe("endpoint table", () => {
  it("marks only the platform routes as verified", () => {
    expect(PLATFORM_ROUTES.health.verified).toBe(true);
    expect(PLATFORM_ROUTES.status.verified).toBe(true);
    for (const entry of Object.values(ENDPOINTS)) {
      expect(entry.verified).toBe(false);
      expect(entry.assumption.length).toBeGreaterThan(20);
      expect(entry.rest.path.startsWith("/")).toBe(true);
      expect(entry.session.path.startsWith("/")).toBe(true);
    }
  });

  it("covers every published tool except health", () => {
    const tools = new Set(Object.values(ENDPOINTS).map((entry) => entry.tool));
    expect(tools).toEqual(new Set(TOOL_NAMES.filter((name) => name !== "mos_health")));
  });
});

describe("MOS client", () => {
  it("joins the public base, encodes ids, and does not follow redirects", async () => {
    const seen: Array<{ url: string; init: RequestInit }> = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
      seen.push({ url, init: init ?? {} });
      return new Response(null, { status: 302, headers: { location: "https://evil.example/steal" } });
    };
    const client = new MosClient(config(), fetchImpl);
    await expect(
      client.call({
        route: { method: "GET", path: "/contacts/:id" },
        params: { id: "a/b .." },
        credentials: { apiKey: "secret-key-value", forward: "authorization" },
      }),
    ).rejects.toThrow(/Invalid id/);
    expect(seen).toHaveLength(0);

    await expect(
      client.call({
        route: { method: "GET", path: "/contacts/:id" },
        params: { id: "contact 1" },
        credentials: { apiKey: "secret-key-value", forward: "x-mos-api-key" },
      }),
    ).rejects.toThrow(/Redirects are not followed/);
    expect(seen[0]?.url).toBe("http://127.0.0.1:9/api/v1/public/contacts/contact%201");
    const headers = new Headers(seen[0]?.init.headers);
    expect(headers.get("x-mos-api-key")).toBe("secret-key-value");
    expect(headers.get("authorization")).toBeNull();
  });

  it("refuses a base URL that would escape the configured origin", async () => {
    const client = new MosClient(config(), fetch);
    expect(() => client.buildUrl("/contacts", {}, {})).not.toThrow();
    const url = client.buildUrl("/contacts", {}, { q: "Müller", limit: 2 });
    expect(url.origin).toBe("http://127.0.0.1:9");
    expect(url.pathname).toBe("/api/v1/public/contacts");
    expect(url.searchParams.get("q")).toBe("Müller");
  });
});

describe("MCP HTTP", () => {
  it("answers initialize and tools/list", async () => {
    const handler = createFetchHandler(config(), {
      fetch: async () => jsonResponse({ status: "ok" }),
    });
    const init = await rpc(handler, "initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "test", version: "0" },
    });
    expect(init.status).toBe(200);
    const initBody = init.body as { result: { serverInfo: { name: string }; protocolVersion: string } };
    expect(initBody.result.serverInfo.name).toBe("mos-systems");
    expect(initBody.result.protocolVersion).toBeTruthy();

    const listed = await rpc(handler, "tools/list", {});
    const tools = (listed.body as { result: { tools: Array<{ name: string; description: string; annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean } }> } }).result.tools;
    expect(tools.map((tool) => tool.name).sort()).toEqual([...TOOL_NAMES].sort());
    for (const tool of tools) {
      expect(tool.description).toMatch(/EN:/);
      expect(tool.description).toMatch(/DE:/);
    }
    const update = tools.find((tool) => tool.name === "mos_update_contact");
    const search = tools.find((tool) => tool.name === "mos_search_contacts");
    const draft = tools.find((tool) => tool.name === "mos_create_invoice_draft");
    expect(search?.annotations?.readOnlyHint).toBe(true);
    expect(update?.annotations?.readOnlyHint).toBe(false);
    expect(update?.annotations?.destructiveHint).toBe(true);
    expect(draft?.annotations?.destructiveHint).toBe(false);
  });

  it("forwards the caller key and returns MOS JSON", async () => {
    const seen: Array<{ url: string; authorization: string | null; mosKey: string | null; body: string | null }> = [];
    const handler = createFetchHandler(config(), {
      fetch: async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
        const headers = new Headers(init?.headers);
        seen.push({
          url,
          authorization: headers.get("authorization"),
          mosKey: headers.get("x-mos-api-key"),
          body: typeof init?.body === "string" ? init.body : null,
        });
        return jsonResponse({ data: [{ id: "c1", echo: "live-key-9999" }] }, 200, {
          "x-ratelimit-limit": "100",
          "x-ratelimit-remaining": "99",
        });
      },
    });
    const response = await rpc(
      handler,
      "tools/call",
      { name: "mos_search_contacts", arguments: { q: "Muster", limit: 5 } },
      { authorization: "Bearer live-key-9999" },
    );
    const text = JSON.stringify(response.body);
    expect(response.status).toBe(200);
    expect(text).not.toContain("live-key-9999");
    expect(text).toContain("[redacted]");
    expect(text).toContain("Muster");
    expect(seen[0]?.url).toBe("http://127.0.0.1:9/api/v1/public/contacts?q=Muster&limit=5");
    expect(seen[0]?.authorization).toBe("Bearer live-key-9999");
    expect(seen[0]?.mosKey).toBeNull();
  });

  it("sends a draft invoice without calling a send route", async () => {
    let body = "";
    let url = "";
    const handler = createFetchHandler(config({ MOS_ENDPOINT_PROFILE: "session", MOS_API_BASE_URL: "http://127.0.0.1:9/api" }), {
      fetch: async (input, init) => {
        url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
        body = typeof init?.body === "string" ? init.body : "";
        return jsonResponse({ id: "draft-1", status: "draft" });
      },
    });
    const response = await rpc(
      handler,
      "tools/call",
      {
        name: "mos_create_invoice_draft",
        arguments: {
          title: "Wartung",
          client_id: "42",
          lines: [{ description: "Stunde", quantity: 2, unit_price: 150, tax_rate: 8.1 }],
        },
      },
      { "x-mos-api-key": "mos-test-key-123456" },
    );
    expect(response.status).toBe(200);
    expect(url).toBe("http://127.0.0.1:9/api/invoice_create");
    expect(JSON.parse(body)).toEqual({
      status: "draft",
      title: "Wartung",
      client_id: "42",
      currency: "CHF",
      lines: [{ description: "Stunde", quantity: 2, unit_price: 150, tax_rate: 8.1 }],
    });
    expect(JSON.stringify(response.body)).not.toContain("mos-test-key-123456");
  });

  it("returns a tool error when the key is missing and does not call MOS", async () => {
    let called = false;
    const handler = createFetchHandler(config(), {
      fetch: async () => {
        called = true;
        return jsonResponse({});
      },
    });
    const response = await rpc(handler, "tools/call", {
      name: "mos_list_projects",
      arguments: {},
    });
    expect(called).toBe(false);
    const text = JSON.stringify(response.body);
    expect(text).toContain("No MOS API key");
    expect(text).toContain("isError");
  });

  it("calls the verified health routes with no key", async () => {
    const urls: string[] = [];
    const handler = createFetchHandler(config(), {
      fetch: async (input, init) => {
        urls.push(typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url);
        const headers = new Headers(init?.headers);
        expect(headers.get("authorization")).toBeNull();
        return jsonResponse({ status: "ok", service: "mos-core" });
      },
    });
    const response = await rpc(handler, "tools/call", { name: "mos_health", arguments: {} });
    expect(urls.sort()).toEqual([
      "http://127.0.0.1:9/api/health",
      "http://127.0.0.1:9/api/status",
    ]);
    const result = response.body as { result: { content: Array<{ text: string }> } };
    expect(result.result.content[0]?.text).toContain('"verified": true');
  });

  it("hides OAuth metadata until the flag is on, then challenges", async () => {
    const off = createFetchHandler(config());
    const hidden = await off(new Request("http://127.0.0.1/.well-known/oauth-protected-resource"));
    expect(hidden.status).toBe(404);

    const on = createFetchHandler(config({ MOS_OAUTH_ENABLED: "true", MOS_OAUTH_RESOURCE: "http://127.0.0.1/mcp" }));
    const metadata = await on(new Request("http://mcp.example/.well-known/oauth-protected-resource/mcp"));
    expect(metadata.status).toBe(200);
    const document = (await metadata.json()) as { resource: string; authorization_servers: string[] };
    expect(document.resource).toBe("http://127.0.0.1/mcp");
    expect(document.authorization_servers).toEqual(["http://127.0.0.1:9"]);

    const denied = await on(new Request("http://127.0.0.1/mcp", { method: "POST", body: "{}" }));
    expect(denied.status).toBe(401);
    expect(denied.headers.get("www-authenticate")).toContain(
      'resource_metadata="http://127.0.0.1/.well-known/oauth-protected-resource/mcp"',
    );

    const allowed = await on(
      new Request("http://127.0.0.1/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: "Bearer oauth-access-token",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      }),
    );
    expect(allowed.status).toBe(200);
  });
});
