import { readFileSync } from "node:fs";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as z from "zod/v4";
import type { ServerConfig } from "./config.js";
import type { CallerCredentials } from "./context.js";
import { callerFor } from "./tools.js";
import { MissingApiKeyError, MosClient } from "./mosClient.js";
import { redactSecrets } from "./redact.js";

export const MAP_PATH = "/api/v1/public/ai/map";
export const MAP_URI = "mos://map";

const STATIC_DOCUMENT = JSON.parse(readFileSync(new URL("./mos-map.json", import.meta.url), "utf8")) as unknown;

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

const TOOL_API: Record<string, string> = {
  mos_get_health: "GET /api/v1/public/health",
  mos_get_me: "GET /api/v1/public/me",
  mos_get_openapi: "GET /api/v1/public/openapi.json",
  mos_list_contacts: "GET /api/v1/public/contacts",
  mos_get_contact: "GET /api/v1/public/contacts/{id}",
  mos_list_invoices: "GET /api/v1/public/invoices",
  mos_get_invoice: "GET /api/v1/public/invoices/{id}",
  mos_list_projects: "GET /api/v1/public/projects",
  mos_get_project: "GET /api/v1/public/projects/{id}",
  mos_list_webhooks: "GET /api/v1/public/webhooks",
  mos_create_webhook: "POST /api/v1/public/webhooks",
  mos_delete_webhook: "DELETE /api/v1/public/webhooks/{id}",
  mos_list_webhook_deliveries: "GET /api/v1/public/webhooks/{id}/deliveries",
  mos_chat: "POST /api/v1/answer/chat",
  mos_get_answer_billing: "GET /api/v1/answer/billing/status",
  mos_where_is: `GET ${MAP_PATH}`,
};

export type Gebucht = "ja" | "nein" | "unbekannt";

export interface MapEntry {
  modul: string;
  label: string;
  gruppe: string;
  menue: string;
  pfad: string;
  aliase: string[];
  aufgaben: string[];
  werkzeuge: string[];
  api: string;
  freigabe: string;
  schreiben: string;
  hinweis: string;
  gebucht: Gebucht;
  unbestaetigt: boolean;
}

export interface LoadedMap {
  source: "live" | "static";
  reason: string;
  entries: MapEntry[];
  zugaenge: Record<string, string>;
}

export function sourceNote(loaded: LoadedMap): string {
  if (loaded.source === "live") {
    return `Quelle: Live-Karte GET ${MAP_PATH} (Mandant des Schlüssels).`;
  }
  return `Quelle: gebündelte Karte (${loaded.reason}). Ob ein Modul gebucht ist, zeigt mos_get_me.`;
}

export function isMapDocument(body: unknown): body is Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) return false;
  return ["eintraege", "entries", "items", "gruppen", "groups"].some((key) => key in body);
}

export function normalizeMap(body: unknown, forceUnbooked: boolean): MapEntry[] {
  if (!isMapDocument(body)) return [];
  const brands = moduleBrands(body);
  const seen = new Set<string>();
  const entries: MapEntry[] = [];
  for (const { item, group } of collectItems(body)) {
    const entry = toEntry(item, group, brands, forceUnbooked);
    if (!entry) continue;
    const key = `${fold(entry.label)}|${entry.pfad}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push(entry);
  }
  return entries;
}

/** Why the bundled map is used when the live map is switched off (MOS_LIVE_MAP). */
export const LIVE_MAP_OFF = "MOS bietet noch keine Live-Karte an";

export async function loadMap(
  client: MosClient,
  credentials: CallerCredentials | undefined,
  live: boolean,
): Promise<LoadedMap> {
  const fallback = staticMap();
  if (!live) return { ...fallback, reason: LIVE_MAP_OFF };
  if (!credentials?.apiKey) return { ...fallback, reason: "kein API-Schlüssel" };
  try {
    const response = await client.call({ method: "GET", path: MAP_PATH, credentials });
    if (!response.ok) return { ...fallback, reason: `Live-Karte GET ${MAP_PATH}: HTTP ${response.status}` };
    if (!isMapDocument(response.body)) return { ...fallback, reason: "keine Karte in der Antwort" };
    const entries = normalizeMap(response.body, false);
    if (!entries.length) return { ...fallback, reason: "keine Karte in der Antwort" };
    return {
      source: "live",
      reason: "",
      entries,
      zugaenge: readZugaenge(response.body),
    };
  } catch (error) {
    const reason = error instanceof MissingApiKeyError ? "kein API-Schlüssel" : "MOS nicht erreichbar";
    return { ...fallback, reason };
  }
}

export function searchMap(entries: MapEntry[], query: string, limit = 5): MapEntry[] {
  return entries
    .map((entry) => ({ entry, score: scoreEntry(entry, query) }))
    .filter((row) => row.score >= 40)
    .sort((a, b) => b.score - a.score || a.entry.label.length - b.entry.label.length)
    .slice(0, limit)
    .map((row) => row.entry);
}

export function formatWhereIs(loaded: LoadedMap, query: string): string {
  const hits = searchMap(loaded.entries, query);
  const lines = [sourceNote(loaded), ""];
  if (!hits.length) {
    const groups = [...new Set(loaded.entries.map((entry) => entry.gruppe).filter(Boolean))];
    lines.push(`Kein Treffer für «${clip(query, 80)}».`);
    lines.push("Menügruppen: " + (groups.join(" · ") || "keine"));
    lines.push("Die Bezeichnung vom Bildschirm übernehmen und nicht raten. Nichts endgültig löschen.");
    return lines.join("\n");
  }
  lines.push(`Treffer für «${clip(query, 80)}»: ${hits.length}`);
  hits.forEach((hit, index) => {
    lines.push("");
    lines.push(formatHit(hit, index + 1));
  });
  lines.push("");
  lines.push(JSON.stringify(hits.map(publicHit)));
  return lines.join("\n");
}

export function formatMapResource(loaded: LoadedMap): { markdown: string; json: string } {
  const header = [
    "# MOS-Karte",
    "",
    sourceNote(loaded),
    "",
    "Keine Kundendaten. Lesen ist frei. Entwürfe nur mit Ja, nichts wird dabei versendet. Senden, buchen, bezahlen, veröffentlichen, mahnen, Lohn, MWST und Module aktivieren nur mit ausdrücklichem Ja. Endgültig löschen ist verboten.",
    "",
  ];
  const access = Object.entries(loaded.zugaenge);
  if (access.length) {
    header.push("Zugänge:");
    for (const [key, value] of access) header.push(`- ${key}: ${value}`);
    header.push("");
  }
  header.push("| Modul | Menü | Adresse | Werkzeug oder API | Freigabe | Gebucht |");
  header.push("| --- | --- | --- | --- | --- | --- |");
  for (const entry of loaded.entries) {
    const tool = entry.werkzeuge.length ? entry.werkzeuge.join(", ") : entry.api || "nur Oberfläche";
    const path = entry.pfad || "kein fester Pfad";
    const flag = entry.unbestaetigt ? "unbestätigt" : entry.freigabe;
    header.push(`| ${cell(entry.modul)} | ${cell(entry.menue)} | ${cell(path)} | ${cell(tool)} | ${cell(flag)} | ${entry.gebucht} |`);
  }
  const json = JSON.stringify({
    quelle: loaded.source === "live" ? "live" : "gebuendelt",
    hinweis: sourceNote(loaded),
    zugaenge: loaded.zugaenge,
    eintraege: loaded.entries.map(publicHit),
  });
  return { markdown: header.join("\n"), json };
}

export function registerMapResource(server: McpServer, config: ServerConfig, client: MosClient): void {
  server.registerResource(
    "map",
    MAP_URI,
    {
      title: "MOS-Karte",
      description:
        "Wo liegt was in MOS: Modul, Menü, Adresse, Werkzeug oder API und Freigabe. Gebündelte Karte; ob ein Modul gebucht ist, zeigt mos_get_me. Keine Kundendaten. / Where things live in MOS: module, menu, URL, tool or API, approval level. Bundled map; mos_get_me shows which modules are booked. No customer data.",
      mimeType: "text/markdown",
    },
    async (uri) => {
      const loaded = await loadMap(client, callerFor(config), config.liveMap);
      const rendered = formatMapResource(loaded);
      const key = callerFor(config)?.apiKey;
      return {
        contents: [
          { uri: uri.href, mimeType: "text/markdown", text: redactSecrets(rendered.markdown, [key]) },
          { uri: uri.href, mimeType: "application/json", text: redactSecrets(rendered.json, [key]) },
        ],
      };
    },
  );
}

export function registerWhereIs(server: McpServer, config: ServerConfig, client: MosClient): void {
  server.registerTool(
    "mos_where_is",
    {
      title: "Wo liegt das in MOS? / Where is it in MOS?",
      description:
        "Lesen / Read-only. Aufgabe oder Begriff (Offerte, Mahnung, Kasse, Ticket, Lohn) → Modul, Menü, Adresse, passendes Werkzeug oder API und Freigabe, aus der mitgelieferten Karte. Ruft MOS nicht auf und braucht keinen Schlüssel. Ob ein Modul gebucht ist, zeigt mos_get_me; hier steht «Gebucht: unbekannt». Keine Kundendaten. Adressen nicht raten. / Maps a task or term to module, menu, URL, tool or API, and approval level from the bundled map. Does not call MOS and needs no key. mos_get_me shows which modules are booked.",
      inputSchema: {
        aufgabe: z
          .string()
          .min(1)
          .max(200)
          .describe("Aufgabe oder Begriff, z. B. Offerte, Mahnung, Kasse. / A task or term."),
      },
      annotations: { title: "Wo liegt das in MOS? / Where is it in MOS?", ...READ },
    },
    async (args: { aufgabe: string }): Promise<CallToolResult> => {
      const credentials = callerFor(config);
      try {
        const loaded = await loadMap(client, credentials, config.liveMap);
        const text = formatWhereIs(loaded, args.aufgabe);
        return { content: [{ type: "text", text: redactSecrets(text, [credentials?.apiKey]) }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : "MOS request failed";
        return { content: [{ type: "text", text: redactSecrets(message, [credentials?.apiKey]) }], isError: true };
      }
    },
  );
}

function staticMap(): LoadedMap {
  const doc = isMapDocument(STATIC_DOCUMENT) ? STATIC_DOCUMENT : {};
  return {
    source: "static",
    reason: "",
    entries: normalizeMap(doc, true),
    zugaenge: readZugaenge(doc),
  };
}

function publicHit(entry: MapEntry): Record<string, unknown> {
  return {
    modul: entry.modul,
    menue: entry.menue,
    pfad: entry.pfad,
    werkzeuge: entry.werkzeuge,
    api: entry.api || "keine öffentliche API, nur die Oberfläche",
    gebucht: entry.gebucht,
    freigabe: entry.freigabe,
    schreiben: entry.schreiben,
    unbestaetigt: entry.unbestaetigt,
    hinweis: entry.hinweis,
  };
}

function formatHit(entry: MapEntry, index: number): string {
  const tools = entry.werkzeuge.length ? entry.werkzeuge.join(", ") : "keins";
  const api = entry.api || "keine öffentliche API, nur die Oberfläche";
  const path = entry.pfad || "kein fester Pfad";
  const lines = [
    `${index}. ${entry.label}`,
    `Modul: ${entry.modul}`,
    `Menü: ${entry.menue || "—"}`,
    `Adresse: ${path}`,
    `Werkzeug: ${tools}`,
    `API: ${api}`,
    `Gebucht: ${entry.gebucht}`,
    `Freigabe: ${entry.freigabe}${entry.schreiben ? `. ${entry.schreiben}` : ""}`,
  ];
  if (entry.unbestaetigt) lines.push("Unbestätigt: Bezeichnung vom Bildschirm übernehmen.");
  if (entry.hinweis) lines.push(`Hinweis: ${entry.hinweis}`);
  return lines.join("\n");
}

function collectItems(doc: Record<string, unknown>): Array<{ item: Record<string, unknown>; group?: string }> {
  const out: Array<{ item: Record<string, unknown>; group?: string }> = [];
  for (const key of ["eintraege", "entries", "items"]) {
    for (const value of asArray(doc[key])) {
      const item = asRecord(value);
      if (item) out.push({ item });
    }
  }
  if (out.length) return out;
  for (const key of ["gruppen", "groups"]) {
    for (const value of asArray(doc[key])) {
      const group = asRecord(value);
      if (!group) continue;
      const groupLabel = textOf(group.label) || textOf(group.id);
      for (const child of asArray(group.items ?? group.eintraege)) {
        const item = asRecord(child);
        if (item) out.push({ item, group: groupLabel });
      }
    }
  }
  return out;
}

function toEntry(
  item: Record<string, unknown>,
  group: string | undefined,
  brands: Map<string, string>,
  forceUnbooked: boolean,
): MapEntry | null {
  const label = clip(textOf(item.label) || textOf(item.name), 120);
  if (!label) return null;
  const modulId = textOf(item.modulId) || textOf(item.registryId) || textOf(item.marktplatzId);
  const modul =
    textOf(item.modul) || textOf(item.module) || textOf(item.marke) || (modulId ? brands.get(modulId) : "") || modulId || "—";
  const werkzeuge = unique(
    [...asStringList(item.werkzeuge), ...asStringList(item.mcpTools), ...asStringList(item.tools)].filter((name) =>
      /^mos_[a-z0-9_]+$/.test(name),
    ),
  );
  const api = clip(textOf(item.api), 200) || werkzeuge.map((name) => TOOL_API[name]).filter(Boolean).join("; ");
  const menue =
    textOf(item.menue) ||
    textOf(item.menu) ||
    textOf(item.menueweg) ||
    [group, textOf(item.abschnitt) || textOf(item.section), label].filter(Boolean).join(" → ");
  return {
    modul: clip(modul, 80),
    label,
    gruppe: clip(textOf(item.gruppe) || textOf(item.group) || group || "", 80),
    menue: clip(menue, 240),
    pfad: safePath(textOf(item.pfad) || textOf(item.path) || textOf(item.to)),
    aliase: unique(asStringList(item.aliase ?? item.aliases ?? item.alsAliase ?? item.searchAliases)).map((value) =>
      clip(value, 80),
    ),
    aufgaben: unique(asStringList(item.aufgaben ?? item.tasks)).map((value) => clip(value, 120)),
    werkzeuge,
    api,
    freigabe: clip(textOf(item.freigabe) || "lesen", 40),
    schreiben: clip(textOf(item.schreiben) || textOf(item.hinweisSchreiben), 300),
    hinweis: clip(textOf(item.hinweis) || textOf(item.note), 400),
    gebucht: forceUnbooked ? "unbekannt" : bookedFrom(item.verfuegbar ?? item.gebucht ?? item.booked ?? item.available),
    unbestaetigt: item.unbestaetigt === true || item.unconfirmed === true,
  };
}

function moduleBrands(doc: Record<string, unknown>): Map<string, string> {
  const brands = new Map<string, string>();
  for (const value of asArray(doc.module ?? doc.modules)) {
    const record = asRecord(value);
    if (!record) continue;
    const id = textOf(record.registryId) || textOf(record.modulId) || textOf(record.id);
    const name = asRecord(record.name);
    const marke = textOf(record.marke) || textOf(record.modul) || (name ? textOf(name.de) : "") || textOf(record.name);
    if (id && marke) brands.set(id, marke);
  }
  return brands;
}

function readZugaenge(doc: Record<string, unknown>): Record<string, string> {
  const raw = asRecord(doc.zugaenge) ?? asRecord(doc.access);
  if (!raw) return {};
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    const text = textOf(value);
    if (text.startsWith("/") || text.startsWith("https://mos-systems.ch") || text.startsWith("https://mcp.mos-systems.ch")) {
      out[clip(key, 40)] = clip(text, 200);
    }
  }
  return out;
}

function bookedFrom(raw: unknown): Gebucht {
  if (raw === false) return "nein";
  if (raw === true) return "ja";
  if (typeof raw !== "string") return "unbekannt";
  const value = raw.trim().toLowerCase();
  if (
    value === "nein" ||
    value === "false" ||
    value === "modul_fehlt" ||
    value.includes("nicht gebucht") ||
    value.includes("modul_fehlt")
  ) {
    return "nein";
  }
  if (value === "ja" || value === "true" || value === "gebucht" || value === "booked") return "ja";
  return "unbekannt";
}

function safePath(value: string): string {
  if (!value) return "";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("://") || /\s/.test(value)) return "";
  return clip(value, 160);
}

function scoreEntry(entry: MapEntry, query: string): number {
  const needle = fold(query);
  if (!needle) return 0;
  const fields = [entry.label, entry.modul, entry.menue, entry.pfad, entry.gruppe, ...entry.aliase, ...entry.aufgaben];
  let best = 0;
  for (const field of fields) {
    const hay = fold(field);
    if (!hay) continue;
    if (hay === needle) best = Math.max(best, 100);
    else if (hay.startsWith(needle) || (needle.startsWith(hay) && hay.length >= 4)) best = Math.max(best, 80);
    else if (hay.includes(needle) || (needle.includes(hay) && hay.length >= 4)) best = Math.max(best, 60);
    else {
      const words = needle.split(" ").filter((word) => word.length >= 3);
      const fieldWords = hay.split(" ");
      const hits = words.filter((word) => fieldWords.some((part) => part.startsWith(word) || word.startsWith(part)));
      if (hits.length) best = Math.max(best, 40 + hits.length * 10);
    }
  }
  return best;
}

function fold(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9<]+/g, " ")
    .trim();
}

function cell(value: string): string {
  return value.replace(/\|/g, "/").replace(/\n/g, " ");
}

function clip(value: string, max: number): string {
  const clean = value.replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1)}…`;
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  return undefined;
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asStringList(value: unknown): string[] {
  if (typeof value === "string" && value.trim()) return [value.trim()];
  if (!Array.isArray(value)) return [];
  return value.map(textOf).filter(Boolean);
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
