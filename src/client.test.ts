import { describe, expect, it } from "vitest";
import { createFetchHandler } from "./app.js";
import { loadConfig } from "./config.js";
import { MosClient } from "./mosClient.js";
import { redactSecrets } from "./redact.js";
import { isHttpsWebhookUrl } from "./tools.js";

const testEnv = { MOS_TRANSPORT: "http", MOS_API_ORIGIN: "http://127.0.0.1:9" };

function config(extra: Record<string, string> = {}) {
  return loadConfig({ ...testEnv, ...extra });
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
}

async function callTool(
  handler: (request: Request) => Promise<Response>,
  name: string,
  args: unknown,
  headers: Record<string, string> = {},
) {
  const response = await handler(
    new Request("http://127.0.0.1/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
    }),
  );
  return { status: response.status, body: (await response.json()) as { result: { isError?: boolean; content: Array<{ text: string }> } } };
}

describe("redactSecrets", () => {
  it("replaces every occurrence of a secret that is long enough", () => {
    expect(redactSecrets("key mos_live_abcd and again mos_live_abcd", ["mos_live_abcd"])).toBe(
      "key [redacted] and again [redacted]",
    );
  });

  it("leaves short, empty and missing secrets untouched", () => {
    expect(redactSecrets("abc xyz", ["abc", "", undefined])).toBe("abc xyz");
  });
});

describe("MOS client limits", () => {
  const credentials = { apiKey: "mos_live_test", forward: "authorization" as const };

  it("turns an aborted request into a timeout error", async () => {
    const hanging: typeof fetch = async (_input, init) => {
      await new Promise<never>((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) return;
        const fail = () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
        if (signal.aborted) fail();
        else signal.addEventListener("abort", fail, { once: true });
      });
      return new Response();
    };
    const client = new MosClient(config({ MOS_FETCH_TIMEOUT_MS: "40" }), hanging);
    await expect(client.call({ method: "GET", path: "/api/v1/public/me", credentials })).rejects.toThrow(
      /nicht innerhalb von 40 ms/,
    );
  });

  it("rejects a declared Content-Length above MOS_MAX_RESPONSE_BYTES", async () => {
    const fetchImpl: typeof fetch = async () =>
      new Response("{}", { status: 200, headers: { "content-type": "application/json", "content-length": "1000" } });
    const client = new MosClient(config({ MOS_MAX_RESPONSE_BYTES: "32" }), fetchImpl);
    await expect(client.call({ method: "GET", path: "/api/v1/public/me", credentials })).rejects.toThrow(/32 Bytes/);
  });

  it("stops reading a streamed body as soon as it passes MOS_MAX_RESPONSE_BYTES", async () => {
    const fetchImpl: typeof fetch = async () => new Response("x".repeat(80), { status: 200, headers: { "content-type": "text/plain" } });
    const client = new MosClient(config({ MOS_MAX_RESPONSE_BYTES: "32" }), fetchImpl);
    await expect(client.call({ method: "GET", path: "/api/v1/public/me", credentials })).rejects.toThrow(/32 Bytes/);
  });
});

describe("HEAD /health", () => {
  it("answers 200 with the same headers as GET and an empty body", async () => {
    const handler = createFetchHandler(config());
    const get = await handler(new Request("http://127.0.0.1/health"));
    const head = await handler(new Request("http://127.0.0.1/health", { method: "HEAD" }));
    expect(get.status).toBe(200);
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    expect(head.headers.get("content-type")).toBe(get.headers.get("content-type"));
    expect(head.headers.get("cache-control")).toBe("no-store");
    expect(head.headers.get("deprecation")).toBe(get.headers.get("deprecation"));
  });
});

describe("mos_create_webhook URL", () => {
  it("accepts only https URLs without embedded credentials", () => {
    expect(isHttpsWebhookUrl("https://example.ch/hook")).toBe(true);
    expect(isHttpsWebhookUrl("http://example.ch/hook")).toBe(false);
    expect(isHttpsWebhookUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpsWebhookUrl("https://user:pw@example.ch/hook")).toBe(false);
  });

  it("rejects http, javascript and credential URLs before calling MOS", async () => {
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      calls.push(String(input));
      return jsonResponse({ ok: true });
    };
    const handler = createFetchHandler(config(), { fetch: fetchImpl });
    const key = { authorization: "Bearer mos_live_test" };
    for (const url of ["http://example.ch/hook", "javascript:alert(1)", "https://user:pw@example.ch/hook"]) {
      const { body } = await callTool(handler, "mos_create_webhook", { url, events: ["invoice.paid"] }, key);
      expect(body.result.isError, url).toBe(true);
      expect(body.result.content[0]?.text, url).toMatch(/HTTPS|Invalid|invalid|URL/i);
    }
    expect(calls).toHaveLength(0);

    const ok = await callTool(
      handler,
      "mos_create_webhook",
      { url: "https://example.ch/hook", events: ["invoice.paid"], secret: "hook-secret-1" },
      key,
    );
    expect(ok.body.result.isError).toBeUndefined();
    expect(calls).toEqual(["http://127.0.0.1:9/api/v1/public/webhooks"]);
  });

  it("redacts the webhook secret if MOS echoes it", async () => {
    const fetchImpl: typeof fetch = async () => jsonResponse({ id: 9, secret: "hook-secret-1" });
    const handler = createFetchHandler(config(), { fetch: fetchImpl });
    const { body } = await callTool(
      handler,
      "mos_create_webhook",
      { url: "https://example.ch/hook", events: ["invoice.paid"], secret: "hook-secret-1" },
      { authorization: "Bearer mos_live_test" },
    );
    const text = body.result.content[0]?.text ?? "";
    expect(text).toContain("[redacted]");
    expect(text).not.toContain("hook-secret-1");
  });
});
