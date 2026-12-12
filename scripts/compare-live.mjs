#!/usr/bin/env node
// Compare tools/list and initialize of the local build with the saved live snapshot
// (test/live-tools-list.json) or, with --live, with https://mcp.mos-systems.ch/mcp.
// Read-only: only initialize and tools/list are sent, never a key.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../dist/config.js";
import { createFetchHandler } from "../dist/app.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const live = process.argv.includes("--live");
const headers = { "content-type": "application/json", accept: "application/json, text/event-stream" };

async function rpc(fetcher, method, id) {
  const params =
    method === "initialize"
      ? { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "compare-live", version: "0" } }
      : {};
  const response = await fetcher(
    new Request("http://local.test/mcp", { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id, method, params }) }),
  );
  return (await response.json()).result;
}

const localFetch = createFetchHandler(loadConfig({ MOS_TRANSPORT: "http" }));
const remoteFetch = (request) =>
  fetch("https://mcp.mos-systems.ch/mcp", { method: "POST", headers, body: request.body, duplex: "half" });

const localTools = (await rpc(localFetch, "tools/list", 2)).tools;
const localInit = await rpc(localFetch, "initialize", 1);
const refTools = live
  ? (await rpc(remoteFetch, "tools/list", 2)).tools
  : JSON.parse(readFileSync(join(root, "test/live-tools-list.json"), "utf8")).tools;

function canon(value) {
  if (Array.isArray(value)) return value.map(canon);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canon(value[key])]));
  }
  return value;
}

function diff(a, b, path, out) {
  if (JSON.stringify(canon(a)) === JSON.stringify(canon(b))) return;
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[key], b[key], `${path}.${key}`, out);
    return;
  }
  out.push(`${path}: local=${JSON.stringify(a)} reference=${JSON.stringify(b)}`);
}

// Deliberate differences until the next deploy. They are reported, but do not fail the run.
const pending = JSON.parse(readFileSync(join(root, "test/pending-deploy.json"), "utf8")).changed ?? {};
const pendingPrefixes = Object.entries(pending).flatMap(([name, entry]) => entry.paths.map((path) => `${name}.${path}`));
const isPending = (line) => pendingPrefixes.some((prefix) => line.startsWith(`${prefix}:`) || line.startsWith(`${prefix}.`));

const allDifferences = [];
const localNames = localTools.map((tool) => tool.name);
const refNames = refTools.map((tool) => tool.name);
const byName = new Map(localTools.map((tool) => [tool.name, tool]));
for (const ref of refTools) {
  const local = byName.get(ref.name);
  if (!local) allDifferences.push(`missing ${ref.name}`);
  else diff(local, ref, ref.name, allDifferences);
}
let cursor = 0;
for (const name of localNames) if (name === refNames[cursor]) cursor += 1;
if (cursor !== refNames.length) allDifferences.push("reference tools are not in the same relative order");
const extras = localNames.filter((name) => !refNames.includes(name));
console.log(`extra local tools: ${extras.join(", ") || "none"}`);

if (live) {
  const remoteInit = await rpc(remoteFetch, "initialize", 1);
  diff(localInit.serverInfo, remoteInit.serverInfo, "initialize.serverInfo", allDifferences);
  diff(localInit.capabilities?.tools, remoteInit.capabilities?.tools, "initialize.capabilities.tools", allDifferences);
  if (localInit.instructions !== remoteInit.instructions) {
    console.log("note: instructions differ from live (the guide is new until this build is deployed)");
  }
  if (JSON.stringify(localInit.capabilities) !== JSON.stringify(remoteInit.capabilities)) {
    console.log("note: capabilities differ from live (resources and prompts are new until this build is deployed)");
  }
}

const differences = allDifferences.filter((line) => !isPending(line));
const expected = allDifferences.filter(isPending);
if (expected.length) {
  console.log(`pending deploy (${expected.length}, see test/pending-deploy.json):`);
  for (const line of expected) console.log(`- ${line.split(": local=")[0]}`);
}

console.log(`reference: ${live ? "https://mcp.mos-systems.ch/mcp" : "test/live-tools-list.json"}`);
console.log(`tools: local ${localTools.length}, reference ${refTools.length}`);
if (differences.length) {
  console.log(`differences (${differences.length}):`);
  for (const line of differences) console.log(`- ${line}`);
  process.exit(1);
}
const pendingNote = expected.length ? ` apart from ${expected.length} pending-deploy change(s)` : "";
console.log(
  extras.length
    ? `reference tools identical${pendingNote} (${extras.length} extra local, not on the reference)`
    : "tools/list identical" + pendingNote + (live ? ", serverInfo identical" : ""),
);
