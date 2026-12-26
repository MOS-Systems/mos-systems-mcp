import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createFetchHandler, CORS_HEADERS, extractCredentials } from "./app.js";
import { loadConfig } from "./config.js";
import { applyPath, MosClient } from "./mosClient.js";
import { SERVER_INSTRUCTIONS, SERVER_VERSION } from "./server.js";
import { httpErrorText, MISSING_KEY_TEXT, TOOL_NAMES, TOOL_SPECS } from "./tools.js";

/** Snapshot of tools/list from the legacy server https://mcp.mos-systems.ch/mcp. */
const LIVE = JSON.parse(readFileSync(new URL("../test/legacy-tools-list.json", import.meta.url), "utf8")) as {
  tools: Array<Record<string, unknown> & { name: string }>;
};

/**
 * Deliberate differences between the legacy code under src/ and the legacy snapshot above. They
 * disappear once this build is deployed and the snapshot is pulled again. Everything not listed
 * here must stay identical.
 */
const PENDING: { changed: Record<string, { paths: string[]; reason: string }> } = {
  changed: {
    mos_list_invoices: {
      paths: ["description", "inputSchema.properties.status"],
      reason:
        "Invoice status 4 is overdue, not cancelled; 5 cancelled and 6 draft are now filterable (same values as the MOS REST API).",
    },
  },
};

/** Removes the listed dotted paths, so the rest of a tool can still be compared exactly. */
function withoutPaths(tool: Record<string, unknown>, paths: string[]): Record<string, unknown> {
  const copy = structuredClone(tool);
  for (const path of paths) {
    const parts = path.split(".");
    let node: any = copy;
    for (const part of parts.slice(0, -1)) node = node?.[part];
    if (node && typeof node === "object") delete node[parts[parts.length - 1]!];
  }
  return copy;
}

const LIVE_401 =
  "HTTP 401: Der MOS-API-Key fehlt oder ist ungültig. Neuen Schlüssel anlegen: https://mos-systems.ch/apps/developer (vorher MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto). HTTP 401: The MOS API key is missing or invalid. Create a new key at https://mos-systems.ch/apps/developer (set a MOS-PIN under Personal settings → Security & account first). MOS sagte / MOS said: invalid_api_key: Invalid API key format.";

const LIVE_MISSING_KEY =
  "Kein MOS-API-Key auf diesem Request. Senden Sie Authorization: Bearer mos_live_… oder den Header X-MOS-API-Key. Schlüssel anlegen: https://mos-systems.ch/apps/developer — zuerst einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto setzen. No MOS API key on this request. Send Authorization: Bearer mos_live_… or the X-MOS-API-Key header. Create a key at https://mos-systems.ch/apps/developer after setting a MOS-PIN under Personal settings → Security & account.";

const testEnv = { MOS_TRANSPORT: "http", MOS_API_ORIGIN: "http://127.0.0.1:9" };

function config(extra: Record<string, string> = {}) {
  return loadConfig({ ...testEnv, ...extra });
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

interface Captured {
  url: string;
  method: string;
  headers: Headers;
  body?: string;
}

function recordingFetch(reply: (call: Captured) => Response) {
  const calls: Captured[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const call: Captured = {
      url: input.toString(),
      method: init?.method ?? "GET",
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? init.body : undefined,
    };
    calls.push(call);
    return reply(call);
  }) as typeof fetch;
  return { calls, impl };
}

async function rpc(
  handler: (request: Request) => Promise<Response>,
  method: string,
  params: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; body: any; headers: Headers }> {
  const response = await handler(
    new Request("http://127.0.0.1/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  return { status: response.status, body: await response.json(), headers: response.headers };
}

const callTool = (handler: (request: Request) => Promise<Response>, name: string, args: unknown, headers = {}) =>
  rpc(handler, "tools/call", { name, arguments: args }, headers);

describe("configuration", () => {
  it("defaults to the MOS origin and a 25 s timeout", () => {
    const value = loadConfig({});
    expect(value.apiOrigin).toBe("https://mos-systems.ch");
    expect(value.requestTimeoutMs).toBe(25_000);
    expect(value.port).toBe(8787);
    expect(value.liveMap).toBe(false);
  });

  it("rejects a non-https origin, an origin with a path, and a key with a newline", () => {
    expect(() => loadConfig({ MOS_API_ORIGIN: "http://mos-systems.ch" })).toThrow(/https/);
    expect(() => loadConfig({ MOS_API_ORIGIN: "https://mos-systems.ch/api" })).toThrow(/without a path/);
    expect(() => loadConfig({ MOS_API_KEY: "abc\nBearer evil" })).toThrow(/newline/);
  });
});

describe("tools/list matches the live server", () => {
  it("keeps the live 15 tools in order and adds mos_where_is", async () => {
    const { body } = await rpc(createFetchHandler(config()), "tools/list", {});
    const names = body.result.tools.map((tool: { name: string }) => tool.name);
    const liveNames = LIVE.tools.map((tool) => tool.name);
    expect(names.slice(0, 15)).toEqual(liveNames);
    expect(names).toEqual([...liveNames, "mos_where_is"]);
    expect(TOOL_NAMES).toEqual(liveNames);
  });

  it("serves identical titles, descriptions, schemas, annotations, and execution hints for the live tools", async () => {
    const { body } = await rpc(createFetchHandler(config()), "tools/list", {});
    const local = body.result.tools.slice(0, 15) as Array<Record<string, unknown> & { name: string }>;
    expect(Object.keys(PENDING.changed).every((name) => LIVE.tools.some((tool) => tool.name === name))).toBe(true);
    local.forEach((tool, index) => {
      const paths = PENDING.changed[tool.name]?.paths;
      if (paths) expect(withoutPaths(tool, paths), tool.name).toEqual(withoutPaths(LIVE.tools[index]!, paths));
      else expect(tool, tool.name).toEqual(LIVE.tools[index]);
    });
    const where = body.result.tools[15];
    expect(where.name).toBe("mos_where_is");
    expect(where.annotations.readOnlyHint).toBe(true);
    expect(where.annotations.destructiveHint).toBe(false);
  });

  it("uses only the documented MOS paths", () => {
    for (const spec of TOOL_SPECS) {
      expect(spec.path).toMatch(/^\/api\/v1\/(public|answer)\//);
      const description = LIVE.tools.find((tool) => tool.name === spec.name)?.description as string;
      expect(description).toContain(`${spec.method} ${spec.path}`);
    }
  });

  it("labels invoice status like the MOS REST API (4 overdue, 5 cancelled, 6 draft)", async () => {
    const { body } = await rpc(createFetchHandler(config()), "tools/list", {});
    const invoices = body.result.tools.find((tool: { name: string }) => tool.name === "mos_list_invoices");
    const status = invoices.inputSchema.properties.status;
    expect(status.anyOf.map((option: { const: number }) => option.const)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const text of [status.description, invoices.description]) {
      expect(text).toMatch(/4[ =]überfällig\/overdue/);
      expect(text).toMatch(/5[ =]storniert\/cancelled/);
      expect(text).toMatch(/6[ =]Entwurf\/draft/);
      expect(text).not.toMatch(/4[ =]storniert/);
    }
    expect(SERVER_INSTRUCTIONS).toContain("4 overdue, 5 cancelled, 6 draft");
    expect(SERVER_INSTRUCTIONS).not.toContain("4 cancelled");
  });

  it("marks read, write, and destructive tools like the live server", () => {
    const writes = TOOL_SPECS.filter((spec) => !spec.annotations.readOnlyHint).map((spec) => spec.name);
    expect(writes.sort()).toEqual(["mos_chat", "mos_create_webhook", "mos_delete_webhook"]);
    const destructive = TOOL_SPECS.filter((spec) => spec.annotations.destructiveHint).map((spec) => spec.name);
    expect(destructive).toEqual(["mos_delete_webhook"]);
  });
});

describe("HTTP surface", () => {
  it("answers initialize like the live server", async () => {
    const { status, body, headers } = await rpc(createFetchHandler(config()), "initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "test", version: "0" },
    });
    expect(status).toBe(200);
    expect(headers.get("content-type")).toContain("application/json");
    expect(body.result.serverInfo).toEqual({
      name: "mos-systems",
      version: "1.0.0",
      title: "MOS Systems",
      websiteUrl: "https://mos-systems.ch",
    });
    expect(body.result.capabilities).toEqual({
      tools: { listChanged: true },
      resources: { listChanged: true },
      prompts: { listChanged: true },
    });
    expect(body.result.instructions).toContain("mos_where_is");
    expect(body.result.instructions).toContain("mos://map");
    expect(body.result.instructions).toContain("Endgültig löschen ist verboten");
    expect(body.result.instructions).not.toMatch(/Daten bleiben in der Schweiz|gehostet in der Schweiz/i);
    expect(body.result.instructions).toBe(SERVER_INSTRUCTIONS);
    expect(SERVER_VERSION).toBe("1.0.0");
  });

  it("serves /health, 404 elsewhere (also /healthz), and the live CORS headers", async () => {
    const handler = createFetchHandler(config());
    const health = await handler(new Request("http://127.0.0.1/health"));
    expect(health.status).toBe(200);
    expect(health.headers.get("cache-control")).toBe("no-store");
    const healthHead = await handler(new Request("http://127.0.0.1/health", { method: "HEAD" }));
    expect(healthHead.status).toBe(200);
    expect(await healthHead.text()).toBe("");
    expect(await health.json()).toEqual({
      ok: true,
      service: "mos-systems",
      version: "1.0.0",
      transport: "streamable-http",
      mcp: "/mcp",
    });
    for (const [key, value] of Object.entries(CORS_HEADERS)) expect(health.headers.get(key)).toBe(value);

    // /robots.txt stays a 404 here: on mcp.mos-systems.ch Cloudflare answers it before the app.
    for (const path of ["/healthz", "/robots.txt", "/index.html", "/.well-known/oauth-protected-resource"]) {
      const response = await handler(new Request(`http://127.0.0.1${path}`));
      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: "not_found",
        message: "MOS Systems MCP. Use GET /health and POST /mcp (Streamable HTTP).",
      });
    }

    const options = await handler(new Request("http://127.0.0.1/mcp", { method: "OPTIONS" }));
    expect(options.status).toBe(204);
  });

  it("serves a static info page on GET / without scripts or external resources", async () => {
    const handler = createFetchHandler(config());
    const response = await handler(new Request("http://127.0.0.1/"));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(response.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const html = await response.text();
    expect(html).toContain("POST /mcp");
    expect(html).toContain('href="/health"');
    expect(html).toContain('href="https://github.com/MOS-Systems/mos-systems-mcp"');
    expect(html).toContain('href="https://mos-systems.ch"');
    expect(html).toContain("API-Schlüssel nie in den Chat einfügen");
    expect(html).toContain("Never paste your API key into the chat");
    expect(html).toContain("Version 1.0.0");
    expect(html).not.toMatch(/<script|<iframe|<img|<link|<form|\bsrc=|@import|url\(/i);
    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      // Legacy notice: the official server (/mcp, /mcp/free) and the README section on the legacy server.
      expect(match[1]).toMatch(
        /^(\/health|https:\/\/(mos-systems\.ch(\/mcp(\/free)?)?|github\.com\/MOS-Systems\/mos-systems-mcp(#eigenbau-legacy)?))$/,
      );
    }

    const head = await handler(new Request("http://127.0.0.1/", { method: "HEAD" }));
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    const post = await handler(new Request("http://127.0.0.1/", { method: "POST", body: "{}" }));
    expect(post.status).toBe(404);
  });

  it("rejects a client that does not accept text/event-stream", async () => {
    const response = await createFetchHandler(config())(new Request("http://127.0.0.1/mcp"));
    expect(response.status).toBe(406);
  });
});

describe("tool calls without or with an invalid key", () => {
  it("returns the live missing-key text and calls nothing", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({}));
    const handler = createFetchHandler(config(), { fetch: impl });
    for (const name of ["mos_get_health", "mos_get_me", "mos_list_contacts"]) {
      const { body } = await callTool(handler, name, {});
      expect(body.result.isError).toBe(true);
      expect(body.result.content[0].text).toBe(LIVE_MISSING_KEY);
    }
    expect(MISSING_KEY_TEXT).toBe(LIVE_MISSING_KEY);
    expect(calls).toHaveLength(0);
  });

  it("forwards an invalid key and returns the live 401 text", async () => {
    const { calls, impl } = recordingFetch(() =>
      jsonResponse({ error: "invalid_api_key", message: "Invalid API key format." }, 401),
    );
    const handler = createFetchHandler(config(), { fetch: impl });
    const { body } = await callTool(handler, "mos_get_me", {}, { authorization: "Bearer mos_live_invalid" });
    expect(body.result).toEqual({ content: [{ type: "text", text: LIVE_401 }], isError: true });
    expect(calls[0]?.url).toBe("http://127.0.0.1:9/api/v1/public/me");
    expect(calls[0]?.headers.get("authorization")).toBe("Bearer mos_live_invalid");
    expect(calls[0]?.headers.get("x-mos-api-key")).toBeNull();
  });

  it("forwards X-MOS-API-Key as X-MOS-API-Key", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({ data: [], meta: { total: 0, limit: 5, offset: 0 } }));
    const handler = createFetchHandler(config(), { fetch: impl });
    await callTool(handler, "mos_list_contacts", { q: "Muster", limit: 5 }, { "x-mos-api-key": "mos_live_test" });
    expect(calls[0]?.url).toBe("http://127.0.0.1:9/api/v1/public/contacts?q=Muster&limit=5");
    expect(calls[0]?.headers.get("x-mos-api-key")).toBe("mos_live_test");
    expect(calls[0]?.headers.get("authorization")).toBeNull();
  });

  it("validates arguments like the live server", async () => {
    const handler = createFetchHandler(config());
    const { body } = await callTool(handler, "mos_get_contact", {});
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toBe(
      "MCP error -32602: Input validation error: Invalid arguments for tool mos_get_contact: Invalid input at id",
    );
    const unknown = await callTool(handler, "nope", {});
    expect(unknown.body.result.content[0].text).toBe("MCP error -32602: Tool nope not found");
  });
});

describe("routing with a key", () => {
  const key = { authorization: "Bearer mos_live_test" };

  it("maps every tool to its method, path, query, and body", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({ ok: true }));
    const handler = createFetchHandler(config(), { fetch: impl });
    const cases: Array<[string, Record<string, unknown>, string, string, unknown?]> = [
      ["mos_get_health", {}, "GET", "/api/v1/public/health"],
      ["mos_get_openapi", {}, "GET", "/api/v1/public/openapi.json"],
      ["mos_get_contact", { id: 7 }, "GET", "/api/v1/public/contacts/7"],
      ["mos_list_invoices", { status: 1, limit: 10, offset: 20 }, "GET", "/api/v1/public/invoices?status=1&limit=10&offset=20"],
      ["mos_list_invoices", { status: 6 }, "GET", "/api/v1/public/invoices?status=6"],
      ["mos_get_invoice", { id: "42" }, "GET", "/api/v1/public/invoices/42"],
      ["mos_list_projects", { status: "in_progress" }, "GET", "/api/v1/public/projects?status=in_progress"],
      ["mos_get_project", { id: 3 }, "GET", "/api/v1/public/projects/3"],
      ["mos_list_webhooks", {}, "GET", "/api/v1/public/webhooks"],
      [
        "mos_create_webhook",
        { url: "https://example.ch/hook", events: ["invoice.paid"] },
        "POST",
        "/api/v1/public/webhooks",
        { url: "https://example.ch/hook", events: ["invoice.paid"] },
      ],
      ["mos_delete_webhook", { id: 5 }, "DELETE", "/api/v1/public/webhooks/5"],
      ["mos_list_webhook_deliveries", { id: 5, limit: 50 }, "GET", "/api/v1/public/webhooks/5/deliveries?limit=50"],
      ["mos_chat", { message: "Offene Rechnungen?" }, "POST", "/api/v1/answer/chat", { message: "Offene Rechnungen?" }],
      ["mos_get_answer_billing", {}, "GET", "/api/v1/answer/billing/status"],
    ];
    for (const [name, args, method, path, body] of cases) {
      const before = calls.length;
      const result = await callTool(handler, name, args, key);
      expect(result.body.result.isError, name).toBeUndefined();
      const call = calls[before];
      expect(call?.method, name).toBe(method);
      expect(call?.url, name).toBe(`http://127.0.0.1:9${path}`);
      if (body !== undefined) expect(JSON.parse(call?.body ?? "null"), name).toEqual(body);
    }
  });

  it("encodes ids so they cannot leave the resource path", () => {
    expect(applyPath("/api/v1/public/contacts/{id}", { id: "../x" })).toBe("/api/v1/public/contacts/..%2Fx");
    expect(() => applyPath("/api/v1/public/webhooks/{id}/deliveries", { id: ".." })).toThrow(/Invalid id/);
    expect(() => applyPath("/api/v1/public/webhooks/{id}", { id: "." })).toThrow(/Invalid id/);
  });

  it("does not call MOS for the ids . and ..", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({}));
    const handler = createFetchHandler(config(), { fetch: impl });
    for (const [name, id] of [["mos_delete_webhook", ".."], ["mos_list_webhook_deliveries", "."]] as const) {
      const { body } = await callTool(handler, name, { id }, { authorization: "Bearer mos_live_test" });
      expect(body.result.isError, name).toBe(true);
      expect(body.result.content[0].text, name).toBe("Invalid id.");
    }
    expect(calls).toHaveLength(0);
  });

  it("returns MOS JSON unchanged on success and never echoes the key", async () => {
    const { impl } = recordingFetch(() => jsonResponse({ data: [{ id: 1, token: "mos_live_test" }] }));
    const handler = createFetchHandler(config(), { fetch: impl });
    const { body } = await callTool(handler, "mos_list_contacts", {}, key);
    const text = body.result.content[0].text as string;
    expect(text).toContain('"id": 1');
    expect(text).not.toContain("mos_live_test");
  });

  it("explains 402, 403, 404, and 429 in German and English", () => {
    expect(httpErrorText({ ok: false, status: 402, body: null })).toMatch(/^HTTP 402: .*nicht gebucht.*not booked/);
    expect(httpErrorText({ ok: false, status: 403, body: null })).toMatch(/Scope.*scope/);
    expect(httpErrorText({ ok: false, status: 404, body: { error: "not_found" } })).toBe(
      "HTTP 404: Diese ID wurde nicht gefunden. HTTP 404: That id was not found. MOS sagte / MOS said: not_found",
    );
    expect(httpErrorText({ ok: false, status: 429, body: null, retryAfter: "30" })).toMatch(/Retry-After: 30\.$/);
  });

  it("does not follow redirects", async () => {
    const { impl } = recordingFetch(() => new Response(null, { status: 302, headers: { location: "https://evil.test" } }));
    const handler = createFetchHandler(config(), { fetch: impl });
    const { body } = await callTool(handler, "mos_get_me", {}, key);
    expect(body.result.isError).toBe(true);
    expect(body.result.content[0].text).toMatch(/redirect/i);
  });

  it("uses MOS_API_KEY only for stdio unless HTTP is allowed explicitly", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({}));
    const http = createFetchHandler(config({ MOS_API_KEY: "mos_live_env" }), { fetch: impl });
    const { body } = await callTool(http, "mos_get_me", {});
    expect(body.result.content[0].text).toBe(LIVE_MISSING_KEY);
    const allowed = createFetchHandler(config({ MOS_API_KEY: "mos_live_env", MOS_ALLOW_ENV_API_KEY_ON_HTTP: "true" }), {
      fetch: impl,
    });
    await callTool(allowed, "mos_get_me", {});
    expect(calls[0]?.headers.get("authorization")).toBe("Bearer mos_live_env");
  });

  it("prefers X-MOS-API-Key over Authorization", () => {
    const request = new Request("http://127.0.0.1/mcp", {
      headers: { authorization: "Bearer a", "x-mos-api-key": "b" },
    });
    expect(extractCredentials(request)).toEqual({ apiKey: "b", forward: "x-mos-api-key" });
  });

  it("refuses an origin outside MOS", () => {
    const client = new MosClient(config());
    expect(() => client.buildUrl("https://evil.test/api/v1/public/me", {}, {})).toThrow();
  });
});
