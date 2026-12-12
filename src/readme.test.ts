import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { createFetchHandler } from "./app.js";
import { loadConfig } from "./config.js";
import { TOOL_SPECS } from "./tools.js";
import { TOOL_TEXT } from "./toolText.js";

const README = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const LIVE_NAMES = (
  JSON.parse(readFileSync(new URL("../test/live-tools-list.json", import.meta.url), "utf8")) as {
    tools: Array<{ name: string }>;
  }
).tools.map((tool) => tool.name);

/** Rows of the README tool table: | `name` | purpose | scope | access | live today | */
function readmeRows(): Map<string, string[]> {
  const rows = new Map<string, string[]>();
  for (const line of README.split(/\r?\n/)) {
    const match = line.match(/^\| `(mos_[a-z_]+)` \|(.*)\|\s*$/);
    if (!match) continue;
    rows.set(match[1]!, match[2]!.split("|").map((cell) => cell.trim()));
  }
  return rows;
}

describe("README tool table", () => {
  it("lists exactly the tools the server registers, in the same order", async () => {
    const handler = createFetchHandler(loadConfig({ MOS_TRANSPORT: "http", MOS_API_ORIGIN: "http://127.0.0.1:9" }));
    const response = await handler(
      new Request("http://127.0.0.1/mcp", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      }),
    );
    const served = ((await response.json()) as { result: { tools: Array<{ name: string }> } }).result.tools.map(
      (tool) => tool.name,
    );
    expect([...readmeRows().keys()]).toEqual(served);
  });

  it("matches method, path, scope and access from src/tools.ts", () => {
    const rows = readmeRows();
    for (const spec of TOOL_SPECS) {
      const [purpose, scope, access, live] = rows.get(spec.name) ?? [];
      expect(purpose, spec.name).toContain(`\`${spec.method} ${spec.path}\``);
      const declared = TOOL_TEXT[spec.name].description.match(/Scope: ([a-z:]+)/)?.[1];
      if (declared) expect(scope, spec.name).toBe(`\`${declared}\``);
      else expect(scope, spec.name).toMatch(/^none/);
      if (spec.annotations.readOnlyHint) expect(access, spec.name).toBe("read");
      else expect(access, spec.name).toMatch(/write/);
      expect(access?.includes("destructive"), spec.name).toBe(spec.annotations.destructiveHint);
      expect(live, spec.name).toMatch(LIVE_NAMES.includes(spec.name) ? /^yes/ : /next deploy/);
    }
    expect(rows.get("mos_where_is")?.[3]).toContain("next deploy");
  });

  it("states what is live today and promises no OAuth", () => {
    expect(README).toContain(`serves **${LIVE_NAMES.length} tools today**`);
    expect(README).toContain("MOS.API");
    expect(README).toContain("https://mos-systems.ch/apps/developer");
    expect(README).not.toMatch(/not verified/i);
    expect(README).toMatch(/There is no OAuth/);
  });
});
