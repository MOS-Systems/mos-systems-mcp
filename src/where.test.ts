import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { createFetchHandler } from "./app.js";
import { loadConfig } from "./config.js";
import { LIVE_MAP_OFF, MAP_PATH, normalizeMap, searchMap } from "./map.js";
import { MOS_GUIDE } from "./server.js";

const testEnv = { MOS_TRANSPORT: "http", MOS_API_ORIGIN: "http://127.0.0.1:9" };

function config(extra: Record<string, string> = {}) {
  return loadConfig({ ...testEnv, ...extra });
}

/** The live map (GET /api/v1/public/ai/map) is opt-in until MOS serves it. */
const liveConfig = () => config({ MOS_LIVE_MAP: "true" });

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
    headers: { "content-type": typeof body === "string" ? "text/html" : "application/json", ...headers },
  });
}

interface Captured {
  url: string;
  method: string;
  headers: Headers;
}

function recordingFetch(reply: (call: Captured) => Response) {
  const calls: Captured[] = [];
  const impl = (async (input: string | URL | Request, init?: RequestInit) => {
    const call: Captured = {
      url: input.toString(),
      method: init?.method ?? "GET",
      headers: new Headers(init?.headers),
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
) {
  const response = await handler(
    new Request("http://127.0.0.1/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
  );
  return { status: response.status, body: (await response.json()) as any };
}

const key = { authorization: "Bearer mos_live_test" };

describe("mos_where_is", () => {
  it("uses the bundled map by default and does not call MOS, even with a key", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({}));
    const handler = createFetchHandler(config(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Offerte" } }, key);
    const text = body.result.content[0].text as string;
    expect(body.result.isError).toBeUndefined();
    expect(text).toContain("gebündelte Karte");
    expect(text).toContain(LIVE_MAP_OFF);
    expect(text).toContain("mos_get_me");
    expect(text).toContain("/sales/estimates");
    expect(text).toContain("MOS.INVOICE");
    expect(text).toContain("Gebucht: unbekannt");
    expect(text).toContain("KUNDEN & VERKAUF → Belege → Offerten");
    expect(calls).toHaveLength(0);
  });

  it("uses the bundled map without a key when the live map is switched on", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({}));
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Offerte" } });
    const text = body.result.content[0].text as string;
    expect(text).toContain("kein API-Schlüssel");
    expect(text).toContain("/sales/estimates");
    expect(calls).toHaveLength(0);
  });

  it("does not promise a booking status in the tool description", async () => {
    const { body } = await rpc(createFetchHandler(config()), "tools/list", {});
    const where = body.result.tools.find((tool: { name: string }) => tool.name === "mos_where_is");
    expect(where.description).toContain("mos_get_me");
    expect(where.description).not.toContain("/ai/map");
    expect(MOS_GUIDE).not.toMatch(/mos_where_is sagt, ob etwas gebucht ist/);
  });

  it("falls back on HTTP 404 and says so", async () => {
    const { calls, impl } = recordingFetch(() => jsonResponse({ error: "not_found" }, 404));
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Mahnung" } }, key);
    const text = body.result.content[0].text as string;
    expect(text).toContain("gebündelte Karte");
    expect(text).toContain("HTTP 404");
    expect(text).toContain("/finance/reminders");
    expect(text).toContain("Gebucht: unbekannt");
    expect(calls[0]?.url).toBe(`http://127.0.0.1:9${MAP_PATH}`);
    expect(calls[0]?.headers.get("authorization")).toBe("Bearer mos_live_test");
  });

  it("reads booking from the live map and drops fields that are not part of the map", async () => {
    const live = {
      gruppen: [
        {
          label: "KUNDEN & VERKAUF",
          items: [
            {
              label: "Offerten",
              pfad: "/sales/estimates",
              abschnitt: "Belege",
              modulId: "invoice",
              alsAliase: ["Offerte"],
              aufgaben: ["Offerte schreiben"],
              mcpTools: [],
              freigabe: "entwurf",
              verfuegbar: "ja",
              kunde: "Geheim AG",
              tenant: "999097",
            },
          ],
        },
      ],
      module: [{ registryId: "invoice", marke: "MOS.INVOICE" }],
    };
    const { impl } = recordingFetch(() => jsonResponse(live));
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Offerte" } }, key);
    const text = body.result.content[0].text as string;
    expect(text).toContain("Quelle: Live-Karte");
    expect(text).toContain("Modul: MOS.INVOICE");
    expect(text).toContain("Gebucht: ja");
    expect(text).toContain("/sales/estimates");
    expect(text).not.toContain("Geheim AG");
    expect(text).not.toContain("999097");
    expect(text).not.toContain("gebündelte Karte");
  });

  it("marks a missing module as not booked", async () => {
    const live = {
      items: [
        {
          label: "Kasse",
          path: "/kasse/firma",
          module: "MOS.POS",
          menu: "KASSE / POS → Kasse",
          verfuegbar: "modul_fehlt",
          freigabe: "lesen",
        },
      ],
    };
    const { impl } = recordingFetch(() => jsonResponse(live));
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Kasse" } }, key);
    const text = body.result.content[0].text as string;
    expect(text).toContain("Gebucht: nein");
    expect(text).toContain("/kasse/firma");
    expect(text).toContain("MOS.POS");
  });

  it("falls back when the body is not a map, including an HTML page", async () => {
    const { impl } = recordingFetch(() => jsonResponse("<html>soft</html>", 200));
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(handler, "tools/call", { name: "mos_where_is", arguments: { aufgabe: "Kasse" } }, key);
    const text = body.result.content[0].text as string;
    expect(text).toContain("keine Karte in der Antwort");
    expect(text).toContain("/kasse/<Mandantenkürzel>");
    expect(text).toContain("Unbestätigt");
    expect(text).not.toContain("<html>");
  });

  it("forwards X-MOS-API-Key and falls back when MOS is unreachable", async () => {
    const { calls, impl } = recordingFetch(() => {
      throw new Error("connect ECONNREFUSED");
    });
    const handler = createFetchHandler(liveConfig(), { fetch: impl });
    const { body } = await rpc(
      handler,
      "tools/call",
      { name: "mos_where_is", arguments: { aufgabe: "Ticket" } },
      { "x-mos-api-key": "mos_live_header" },
    );
    const text = body.result.content[0].text as string;
    expect(text).toContain("MOS nicht erreichbar");
    expect(text).toContain("/support");
    expect(calls[0]?.headers.get("x-mos-api-key")).toBe("mos_live_header");
    expect(calls[0]?.headers.get("authorization")).toBeNull();
    expect(text).not.toContain("mos_live_header");
  });
});

describe("map resource and prompts", () => {
  it("lists mos://map and returns the bundled map without a key", async () => {
    const handler = createFetchHandler(config());
    const listed = await rpc(handler, "resources/list", {});
    const uris = listed.body.result.resources.map((resource: { uri: string }) => resource.uri);
    expect(uris).toContain("mos://map");
    const read = await rpc(handler, "resources/read", { uri: "mos://map" });
    const contents = read.body.result.contents as Array<{ mimeType: string; text: string }>;
    expect(contents.map((part) => part.mimeType)).toEqual(["text/markdown", "application/json"]);
    expect(contents[0]?.text).toContain("gebündelte Karte");
    expect(contents[0]?.text).toContain("/kunden");
    expect(contents[1]?.text).toContain("/finance/journal");
  });

  it("lists the five task prompts and states the approval level", async () => {
    const handler = createFetchHandler(config());
    const listed = await rpc(handler, "prompts/list", {});
    const names = listed.body.result.prompts.map((prompt: { name: string }) => prompt.name);
    expect(names).toEqual([
      "offerte_vorbereiten",
      "offene_rechnungen",
      "ticket_ueberblick",
      "kunde_nachschlagen",
      "modul_finden",
    ]);
    const offer = await rpc(handler, "prompts/get", {
      name: "offerte_vorbereiten",
      arguments: { kunde: "Beispiel AG" },
    });
    const text = offer.body.result.messages[0].content.text as string;
    expect(text).toContain("Beispiel AG");
    expect(text).toContain("nichts versenden");
    expect(text).toContain("mos_where_is");
    expect(text).toMatch(/löschen/i);
    const invoices = await rpc(handler, "prompts/get", { name: "offene_rechnungen" });
    const invoiceText = invoices.body.result.messages[0].content.text as string;
    expect(invoiceText).toContain("status 1");
    expect(invoiceText).toContain("status 3");
    expect(invoiceText).toContain("status 4 (überfällig)");
  });
});

describe("bundled map and public skills", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const banned = [
    "999097",
    "Testwerk",
    "grok@",
    "testmos",
    "Standing Rules",
    "Daten bleiben in der Schweiz",
    "gehostet in der Schweiz",
    "in der Schweiz gehostet",
    "screens/",
  ];

  it("keeps the bundled map free of tenant data and finds the verified places", () => {
    const raw = readFileSync(new URL("./mos-map.json", import.meta.url), "utf8");
    for (const phrase of banned) expect(raw).not.toContain(phrase);
    expect(raw).not.toMatch(/\bMartin\b/);
    const entries = normalizeMap(JSON.parse(raw), true);
    expect(entries.length).toBeGreaterThan(20);
    const by = (query: string) => searchMap(entries, query)[0];
    expect(by("Offerte")?.pfad).toBe("/sales/estimates");
    expect(by("Mahnung")?.pfad).toBe("/finance/reminders");
    expect(by("Kasse")?.pfad).toBe("/kasse/<Mandantenkürzel>");
    expect(by("Kunde")?.werkzeuge).toContain("mos_list_contacts");
    expect(by("Rechnung")?.api).toContain("/api/v1/public/invoices");
    for (const entry of entries) {
      expect(entry.gebucht).toBe("unbekannt");
      if (entry.pfad) expect(entry.pfad.startsWith("/")).toBe(true);
    }
  });

  it("ships the fourteen public skills without internal data", () => {
    const expected = [
      "mos-crm",
      "mos-offerten-rechnungen",
      "mos-buchhaltung",
      "mos-projekte",
      "mos-kasse",
      "mos-support-tickets",
      "mos-dokumente",
      "mos-website-shop-domains",
      "mos-personal-lohn",
      "mos-lizenzen",
      "mos-nachrichten",
      "mos-store",
      "mos-arbeiten",
      "mos-einstieg",
    ];
    for (const name of expected) {
      const text = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8");
      expect(text).toMatch(/^---\r?\n/);
      expect(text).toMatch(new RegExp(`^name: ${name}$`, "m"));
      expect(text).toMatch(/^description:/m);
      // The public skills now point to the official server's lookup tools
      // (mos_discover, mos_docs_search) instead of the legacy mos_where_is.
      expect(text, name).toMatch(/mos_discover|mos_docs_search/);
      expect(text, name).not.toContain("mos_where_is");
      for (const phrase of banned) expect(text, name).not.toContain(phrase);
      expect(text, name).not.toMatch(/\bMartin\b/);
      expect(text, name).not.toMatch(/Tresor|Vault/i);
    }
    expect(MOS_GUIDE).toContain("mos_chat");
    expect(MOS_GUIDE).toContain("kostenpflichtig");
  });
});
