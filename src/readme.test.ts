import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The README documents the official server https://mos-systems.ch/mcp. It is checked against the
 * snapshots of that server (test/official-profiles.json, test/official-free-tools.json), not against
 * the legacy code under src/.
 */
const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const LINES = README.split(/\r?\n/);

interface Profile {
  endpoint: string;
  profile_title: string;
  authentication: { required: boolean; methods: string[]; scopes: string[] };
  rate_limit: { per_minute: number; per_day: number; scope: string } | null;
  tools: Array<{ name: string; title: string }>;
}

const PROFILES_SNAPSHOT = JSON.parse(
  readFileSync(new URL("../test/official-profiles.json", import.meta.url), "utf8"),
) as { fetchedAt: string; profiles: Record<string, Profile> };
const FREE_SNAPSHOT = JSON.parse(readFileSync(new URL("../test/official-free-tools.json", import.meta.url), "utf8")) as {
  tools: Array<{ name: string; inputSchema: { properties?: Record<string, unknown>; required?: string[] } }>;
};

const PROFILES = PROFILES_SNAPSHOT.profiles;
const PROFILE_ORDER = ["full", "free", "docs", "crm", "finanzen", "projekte"];
const FULL_TOOLS = PROFILES.full!.tools;

const LEGACY_TERMS = [
  "mcp.mos-systems.ch",
  "mos://map",
  "mos_get_health",
  "mos_get_me",
  "mos_get_openapi",
  "mos_list_contacts",
  "mos_get_contact",
  "mos_list_invoices",
  "mos_get_invoice",
  "mos_list_projects",
  "mos_get_project",
  "mos_list_webhooks",
  "mos_create_webhook",
  "mos_delete_webhook",
  "mos_list_webhook_deliveries",
  "mos_chat",
  "mos_get_answer_billing",
  "mos_where_is",
];

function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function markIndex(mark: string): number {
  return LINES.findIndex((line) => line.trim() === mark);
}

/** Lines after a heading up to the next heading of any level (code fences are skipped). */
function section(heading: RegExp): string[] {
  const from = LINES.findIndex((line) => heading.test(line));
  expect(from, `heading ${heading}`).toBeGreaterThanOrEqual(0);
  const out: string[] = [];
  let fence = false;
  for (const line of LINES.slice(from + 1)) {
    if (/^\s*```/.test(line)) fence = !fence;
    if (!fence && /^#{1,6} /.test(line)) break;
    out.push(line);
  }
  return out;
}

/** First table of a block of lines: header cells and data rows. */
function firstTable(block: string[]): { header: string[]; rows: string[][] } {
  const start = block.findIndex((line) => line.trim().startsWith("|"));
  expect(start, "table").toBeGreaterThanOrEqual(0);
  const tableLines: string[] = [];
  for (const line of block.slice(start)) {
    if (!line.trim().startsWith("|")) break;
    tableLines.push(line);
  }
  const [header, , ...rows] = tableLines;
  return { header: cells(header!), rows: rows.map(cells) };
}

function profilesOf(tool: string): string {
  return PROFILE_ORDER.filter((name) => PROFILES[name]!.tools.some((entry) => entry.name === tool)).join(", ");
}

/** Scope column: "–" without sign-in, "Anmeldung" without a single scope, else the scope in backticks. */
function expectedScope(tool: string): string {
  const holders = PROFILE_ORDER.filter((name) => PROFILES[name]!.tools.some((entry) => entry.name === tool));
  if (holders.some((name) => !PROFILES[name]!.authentication.required)) return "–";
  let candidates = [...PROFILES[holders[0]!]!.authentication.scopes];
  for (const name of holders) candidates = candidates.filter((scope) => PROFILES[name]!.authentication.scopes.includes(scope));
  if (candidates.length > 1) {
    for (const name of PROFILE_ORDER) {
      if (name === "full" || holders.includes(name)) continue;
      candidates = candidates.filter((scope) => !PROFILES[name]!.authentication.scopes.includes(scope));
    }
  }
  return candidates.length === 1 ? `\`${candidates[0]}\`` : "Anmeldung";
}

function expectedLimit(profile: Profile): string {
  const limit = profile.rate_limit;
  if (!limit) return "keines angegeben";
  return `${limit.per_minute} pro Minute, ${limit.per_day} pro Tag, ${limit.scope === "ip" ? "je IP" : `je ${limit.scope}`}`;
}

describe("README tool table (between the werkzeuge marks)", () => {
  const start = markIndex("<!-- werkzeuge:start -->");
  const end = markIndex("<!-- werkzeuge:end -->");
  const rows = LINES.slice(start + 1, end)
    .map((line) => line.match(/^\| `(mos_[a-z0-9_]+)` \|(.*)\|\s*$/))
    .filter((match): match is RegExpMatchArray => match !== null)
    .map((match) => ({ name: match[1]!, cells: match[2]!.split("|").map((cell) => cell.trim()) }));

  it("has both marks in the right order", () => {
    expect(start).toBeGreaterThanOrEqual(0);
    expect(end).toBeGreaterThan(start);
  });

  it("lists the 15 tools of the full profile in the same order", () => {
    expect(FULL_TOOLS).toHaveLength(15);
    expect(rows.map((row) => row.name)).toEqual(FULL_TOOLS.map((tool) => tool.name));
  });

  it("matches title, profiles, scope and access of the snapshot", () => {
    for (const row of rows) {
      const [title, profiles, scope, access] = row.cells;
      expect(title, row.name).toBe(FULL_TOOLS.find((tool) => tool.name === row.name)?.title);
      expect(profiles, row.name).toBe(profilesOf(row.name));
      expect(scope, row.name).toBe(expectedScope(row.name));
      expect(access, row.name).toBe("nur lesend");
    }
  });

  it("has no tool row outside the marks", () => {
    LINES.forEach((line, index) => {
      if (index < start || index > end) expect(line, `line ${index + 1}`).not.toMatch(/^\| `mos_/);
    });
  });
});

describe("README profiles", () => {
  const table = firstTable(section(/^## Profile\s*$/));
  const column = (name: string) => table.header.indexOf(name);

  it("has one row per profile with URL, limit and number of tools from the snapshot", () => {
    for (const name of ["Profil", "URL", "Limit", "Werkzeuge"]) expect(column(name), name).toBeGreaterThanOrEqual(0);
    expect(table.rows.map((row) => row[column("Profil")]!.replace(/`/g, ""))).toEqual(PROFILE_ORDER);
    for (const row of table.rows) {
      const name = row[column("Profil")]!.replace(/`/g, "");
      const profile = PROFILES[name]!;
      expect(row[column("URL")], name).toBe(`\`${profile.endpoint}\``);
      expect(row[column("Limit")], name).toBe(expectedLimit(profile));
      expect(Number.parseInt(row[column("Werkzeuge")]!, 10), name).toBe(profile.tools.length);
      if (column("Titel") >= 0) expect(row[column("Titel")], name).toBe(profile.profile_title);
    }
  });

  it("names the free and docs limits in the quick start as well", () => {
    for (const name of ["free", "docs"]) {
      const profile = PROFILES[name]!;
      expect(README).toContain(`\`${profile.endpoint}\``);
      expect(README).toContain(expectedLimit(profile));
    }
  });
});

describe("README parameters of the tools without sign-in", () => {
  it("names every parameter of the seven free-profile tools in its own section", () => {
    expect(FREE_SNAPSHOT.tools).toHaveLength(7);
    for (const tool of FREE_SNAPSHOT.tools) {
      const block = section(new RegExp(`^#### ${tool.name}\\s*$`));
      const documented = block
        .map((line) => line.match(/^\| `([^`]+)` \|/)?.[1])
        .filter((name): name is string => name !== undefined);
      expect(documented.sort(), tool.name).toEqual(Object.keys(tool.inputSchema.properties ?? {}).sort());
    }
  });
});

describe("README content", () => {
  it("contains the required URLs and terms", () => {
    for (const phrase of [
      "https://mos-systems.ch/mcp",
      "https://mos-systems.ch/mcp/free",
      "https://mos-systems.ch/mcp/docs",
      "https://mos-systems.ch/mcp/crm",
      "https://mos-systems.ch/mcp/finanzen",
      "https://mos-systems.ch/mcp/projekte",
      "https://mos-systems.ch/.well-known/oauth-protected-resource",
      "https://mos-systems.ch/.well-known/oauth-authorization-server",
      "https://mos-systems.ch/oauth/authorize",
      "https://mos-systems.ch/api/oauth/token",
      "https://mos-systems.ch/api/oauth/register",
      "https://mos-systems.ch/api/oauth/revoke",
      "https://mos-systems.ch/apps/developer",
      "mos://api/openapi.json",
      "mos_api_integration",
      "How to test it",
      "Assumptions",
      "Annahmen",
      "nicht getestet",
    ]) {
      expect(README, phrase).toContain(phrase);
    }
  });

  it("states the check date of the snapshots", () => {
    const [year, month, day] = PROFILES_SNAPSHOT.fetchedAt.split("-");
    expect(README).toContain(`${day}.${month}.${year}`);
    const english = new Date(`${PROFILES_SNAPSHOT.fetchedAt}T12:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    expect(README).toContain(english);
  });

  it("does not document the old header, OpenID discovery or a server card", () => {
    expect(README).not.toContain("X-MOS-API-Key");
    expect(README).not.toContain("/.well-known/openid-configuration");
    expect(README).not.toContain("/.well-known/mcp/server-card.json");
  });

  it("uses Swiss spelling without «ß»", () => {
    LINES.forEach((line, index) => expect(line, `line ${index + 1}`).not.toContain("ß"));
  });

  it("keeps the legacy server and its tool names between the legacy marks", () => {
    const starts = LINES.flatMap((line, index) => (line.includes("<!-- legacy:start -->") ? [index] : []));
    const ends = LINES.flatMap((line, index) => (line.includes("<!-- legacy:end -->") ? [index] : []));
    expect(starts).toHaveLength(1);
    expect(ends).toHaveLength(1);
    expect(LINES[starts[0]!]!.trim()).toBe("<!-- legacy:start -->");
    expect(LINES[ends[0]!]!.trim()).toBe("<!-- legacy:end -->");
    expect(ends[0]!).toBeGreaterThan(starts[0]!);
    const legacyHeading = LINES.findIndex((line) => /^## Eigenbau \(Legacy\)\s*$/.test(line));
    expect(legacyHeading).toBeGreaterThanOrEqual(0);
    expect(starts[0]!).toBeGreaterThan(legacyHeading);
    const nextHeading = LINES.findIndex((line, index) => index > legacyHeading && /^## /.test(line));
    expect(nextHeading === -1 || ends[0]! < nextHeading).toBe(true);

    LINES.forEach((line, index) => {
      if (index > starts[0]! && index < ends[0]!) return;
      for (const term of LEGACY_TERMS) {
        const pattern = term.startsWith("mos_") ? new RegExp(`\\b${term}\\b`) : new RegExp(term.replace(/[.]/g, "\\."));
        expect(pattern.test(line), `line ${index + 1}: ${term}`).toBe(false);
      }
    });
  });
});
