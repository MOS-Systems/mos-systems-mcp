#!/usr/bin/env node
// Compares this repository with the official MOS MCP server (https://mos-systems.ch/mcp).
//
//   node scripts/compare-live.mjs                  offline (default, used in CI): README against
//                                                  test/official-profiles.json and test/official-free-tools.json
//   node scripts/compare-live.mjs --live           fetches the public metadata of the six profiles plus
//                                                  initialize and tools/list of /mcp/free and compares them
//                                                  with the snapshots
//   node scripts/compare-live.mjs --live --update  as --live, then rewrites both snapshots
//
// Exit codes: 0 identical, 1 differences, 2 the live server could not be read (network, HTTP error, 429).
// Never sends credentials: no Authorization header, no key from the environment. At most two POST requests.
// The free profile is limited to 10 calls per minute and 100 per day per IP.
//
// Root directory: the repository by default. Override with --root <dir> or MOS_REPO_ROOT.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const live = args.includes("--live");
const update = args.includes("--update");

function repoRoot() {
  const index = args.indexOf("--root");
  if (index !== -1 && args[index + 1]) return resolve(args[index + 1]);
  if (process.env.MOS_REPO_ROOT) return resolve(process.env.MOS_REPO_ROOT);
  return fileURLToPath(new URL("..", import.meta.url));
}

const root = repoRoot();
const PROFILES_FILE = "test/official-profiles.json";
const FREE_TOOLS_FILE = "test/official-free-tools.json";
const BASE_URL = "https://mos-systems.ch/mcp";
const FREE_URL = `${BASE_URL}/free`;
const PROFILE_ORDER = ["full", "free", "docs", "crm", "finanzen", "projekte"];

if (update && !live) {
  console.error("--update only works together with --live");
  process.exit(2);
}

function readJson(path) {
  const full = join(root, path);
  if (!existsSync(full)) {
    console.error(`${path}: file missing`);
    process.exit(2);
  }
  return JSON.parse(readFileSync(full, "utf8"));
}

const profilesSnapshot = readJson(PROFILES_FILE);
const freeSnapshot = readJson(FREE_TOOLS_FILE);
const differences = [];
const differ = (message) => differences.push(message);

// ---------------------------------------------------------------------------
// Expected values derived from the snapshots

/** Profiles (in PROFILE_ORDER) that list a tool. */
function profilesOf(toolName, profiles) {
  return PROFILE_ORDER.filter((name) => (profiles[name]?.tools ?? []).some((tool) => tool.name === toolName));
}

/**
 * Scope column of the README tool table, derived from the profile metadata:
 * "–" if a profile without sign-in lists the tool; otherwise the scope common to every
 * signed-in profile that lists it, leaving out scopes of narrow profiles that do not list it;
 * "Anmeldung" if no single scope remains (mos_whoami).
 */
function expectedScope(toolName, profiles) {
  const holders = profilesOf(toolName, profiles);
  if (holders.some((name) => profiles[name]?.authentication?.required === false)) return "–";
  let candidates = null;
  for (const name of holders) {
    const scopes = profiles[name]?.authentication?.scopes ?? [];
    candidates = candidates === null ? [...scopes] : candidates.filter((scope) => scopes.includes(scope));
  }
  candidates ??= [];
  if (candidates.length > 1) {
    for (const name of PROFILE_ORDER) {
      if (name === "full" || holders.includes(name)) continue;
      const foreign = profiles[name]?.authentication?.scopes ?? [];
      candidates = candidates.filter((scope) => !foreign.includes(scope));
    }
  }
  return candidates.length === 1 ? `\`${candidates[0]}\`` : "Anmeldung";
}

function expectedLimit(rateLimit) {
  if (!rateLimit) return "keines angegeben";
  const scope = rateLimit.scope === "ip" ? "je IP" : `je ${rateLimit.scope}`;
  return `${rateLimit.per_minute} pro Minute, ${rateLimit.per_day} pro Tag, ${scope}`;
}

function expectedSignIn(authentication) {
  if (!authentication?.required) return "keine";
  const labels = { oauth2: "OAuth 2", api_key: "API-Key" };
  return (authentication.methods ?? []).map((method) => labels[method] ?? method).join(" oder ");
}

// ---------------------------------------------------------------------------
// README parsing

function cells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

const stripTicks = (text) => text.replace(/^`(.*)`$/, "$1");

/** Tables as { header, rows: [{ line, cells }] }; tables inside code fences are skipped. */
function tables(lineList, offset = 0) {
  const out = [];
  let fence = false;
  let current = null;
  lineList.forEach((line, index) => {
    if (/^\s*```/.test(line)) fence = !fence;
    const isRow = !fence && /^\s*\|/.test(line);
    if (!isRow) {
      current = null;
      return;
    }
    if (!current) {
      current = { header: cells(line), rows: [], line: index + 1 + offset };
      out.push(current);
      return;
    }
    if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) return; // separator row
    current.rows.push({ line: index + 1 + offset, cells: cells(line) });
  });
  return out;
}

function offline() {
  const readmePath = join(root, "README.md");
  if (!existsSync(readmePath)) {
    differ("README.md: file missing");
    return;
  }
  const readme = readFileSync(readmePath, "utf8");
  const readmeLines = readme.split(/\r?\n/);
  const profiles = profilesSnapshot.profiles ?? {};

  // 1. Tool table between the marks.
  const start = readmeLines.findIndex((line) => line.trim() === "<!-- werkzeuge:start -->");
  const end = readmeLines.findIndex((line) => line.trim() === "<!-- werkzeuge:end -->");
  if (start === -1 || end === -1 || end < start) {
    differ("README.md: marks <!-- werkzeuge:start --> and <!-- werkzeuge:end --> missing or in the wrong order");
  } else {
    const rows = [];
    readmeLines.slice(start + 1, end).forEach((line, index) => {
      const match = line.match(/^\| `(mos_[a-z0-9_]+)` \|(.*)\|\s*$/);
      if (match) rows.push({ line: start + 2 + index, name: match[1], cells: match[2].split("|").map((cell) => cell.trim()) });
    });
    const expected = profiles.full?.tools ?? [];
    const readmeNames = rows.map((row) => row.name);
    const expectedNames = expected.map((tool) => tool.name);
    for (const name of expectedNames) {
      if (!readmeNames.includes(name)) differ(`README tool table: ${name} missing`);
    }
    for (const row of rows) {
      if (!expectedNames.includes(row.name)) differ(`README.md:${row.line}: ${row.name} is not a tool of the full profile`);
    }
    const common = readmeNames.filter((name) => expectedNames.includes(name));
    const expectedCommon = expectedNames.filter((name) => readmeNames.includes(name));
    if (JSON.stringify(common) !== JSON.stringify(expectedCommon)) {
      differ(`README tool table: order ${common.join(", ")} differs from profiles.full.tools ${expectedCommon.join(", ")}`);
    }
    for (const row of rows) {
      const tool = expected.find((entry) => entry.name === row.name);
      if (!tool) continue;
      const [title, profileList, scope, access] = row.cells;
      if (title !== tool.title) differ(`README.md:${row.line}: ${row.name} title «${title}», snapshot «${tool.title}»`);
      const holders = profilesOf(row.name, profiles).join(", ");
      if (profileList !== holders) differ(`README.md:${row.line}: ${row.name} profiles «${profileList}», snapshot «${holders}»`);
      const wantScope = expectedScope(row.name, profiles);
      if (scope !== wantScope) differ(`README.md:${row.line}: ${row.name} scope «${scope}», expected «${wantScope}»`);
      if (access !== "nur lesend") differ(`README.md:${row.line}: ${row.name} access «${access}», expected «nur lesend»`);
    }
    if (rows.length !== readmeLines.slice(start + 1, end).filter((line) => /^\| `mos_/.test(line)).length) {
      differ("README tool table: a row does not have the form | `mos_name` | ... |");
    }
  }
  // Outside the marks no table row may start with | `mos_.
  readmeLines.forEach((line, index) => {
    if ((index < start || index > end) && /^\| `mos_/.test(line)) {
      differ(`README.md:${index + 1}: table row with a tool name outside the werkzeuge marks`);
    }
  });

  // 2. Profile table in "## Profile" and every other table with the columns Profil and URL.
  const profileSection = sectionLines(readmeLines, /^## Profile\s*$/);
  if (!profileSection) differ("README.md: section «## Profile» missing");
  const seenInProfileSection = new Set();
  for (const table of tables(readmeLines)) {
    const column = (name) => table.header.indexOf(name);
    const profileColumn = column("Profil");
    if (profileColumn === -1 || column("URL") === -1) continue;
    const inProfileSection = profileSection && table.line > profileSection.from && table.line <= profileSection.to;
    for (const row of table.rows) {
      const name = stripTicks(row.cells[profileColumn] ?? "");
      const profile = profiles[name];
      if (!profile) {
        differ(`README.md:${row.line}: unknown profile «${name}»`);
        continue;
      }
      if (inProfileSection) seenInProfileSection.add(name);
      const check = (header, actual, wanted) => {
        if (actual !== undefined && actual !== wanted) {
          differ(`README.md:${row.line}: profile ${name}, column ${header} «${actual}», expected «${wanted}»`);
        }
      };
      const value = (header) => (column(header) === -1 ? undefined : row.cells[column(header)]);
      check("URL", value("URL"), `\`${profile.endpoint}\``);
      check("Limit", value("Limit"), expectedLimit(profile.rate_limit));
      check("Titel", value("Titel"), profile.profile_title);
      check("Anmeldung", value("Anmeldung"), expectedSignIn(profile.authentication));
      const tools = value("Werkzeuge");
      if (tools !== undefined && Number.parseInt(tools, 10) !== (profile.tools ?? []).length) {
        differ(`README.md:${row.line}: profile ${name}, column Werkzeuge «${tools}», snapshot ${(profile.tools ?? []).length}`);
      }
      const scopes = profile.authentication?.scopes ?? [];
      check("Scopes", value("Scopes"), scopes.length ? scopes.map((scope) => `\`${scope}\``).join(", ") : "keine");
    }
  }
  if (profileSection) {
    for (const name of PROFILE_ORDER) {
      if (!seenInProfileSection.has(name)) differ(`README section «## Profile»: row for profile ${name} missing`);
    }
  }
  for (const version of profiles.full?.protocol_versions ?? []) {
    if (!readme.includes(`\`${version}\``)) differ(`README.md: protocol version ${version} not named`);
  }

  // 3. Parameters of the free-profile tools: a section "#### mos_name" up to the next heading.
  for (const tool of freeSnapshot.tools ?? []) {
    const section = sectionLines(readmeLines, new RegExp(`^#### ${tool.name}\\s*$`));
    if (!section) {
      differ(`README.md: section «#### ${tool.name}» missing`);
      continue;
    }
    const sectionText = readmeLines.slice(section.from, section.to);
    const documented = new Map();
    for (const table of tables(sectionText, section.from)) {
      const required = table.header.indexOf("Pflicht");
      for (const row of table.rows) {
        const match = (row.cells[0] ?? "").match(/^`([^`]+)`$/);
        if (match) documented.set(match[1], { line: row.line, required: required === -1 ? undefined : row.cells[required] });
      }
    }
    const properties = Object.keys(tool.inputSchema?.properties ?? {});
    const requiredList = tool.inputSchema?.required ?? [];
    for (const name of properties) {
      const entry = documented.get(name);
      if (!entry) {
        differ(`README «#### ${tool.name}»: parameter ${name} missing`);
        continue;
      }
      if (entry.required !== undefined) {
        const wanted = requiredList.includes(name) ? "ja" : "nein";
        if (entry.required !== wanted) {
          differ(`README.md:${entry.line}: ${tool.name}.${name} Pflicht «${entry.required}», schema «${wanted}»`);
        }
      }
    }
    for (const [name, entry] of documented) {
      if (!properties.includes(name)) differ(`README.md:${entry.line}: ${tool.name} documents ${name}, the schema has no such parameter`);
    }
  }
}

/** Lines of a section: from the heading (exclusive, 0-based index) up to the next heading of any level. */
function sectionLines(lineList, headingPattern) {
  const from = lineList.findIndex((line) => headingPattern.test(line));
  if (from === -1) return null;
  let to = lineList.length;
  let fence = false;
  for (let index = from + 1; index < lineList.length; index += 1) {
    if (/^\s*```/.test(lineList[index])) fence = !fence;
    if (!fence && /^#{1,6} /.test(lineList[index])) {
      to = index;
      break;
    }
  }
  return { from: from + 1, to };
}

// ---------------------------------------------------------------------------
// Live comparison

function canon(value) {
  if (Array.isArray(value)) return value.map(canon);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canon(value[key])]));
  }
  return value;
}

function diff(snapshot, current, path) {
  if (JSON.stringify(canon(snapshot)) === JSON.stringify(canon(current))) return;
  const bothObjects =
    snapshot && current && typeof snapshot === "object" && typeof current === "object" && !Array.isArray(snapshot) && !Array.isArray(current);
  if (bothObjects) {
    for (const key of new Set([...Object.keys(snapshot), ...Object.keys(current)])) diff(snapshot[key], current[key], `${path}.${key}`);
    return;
  }
  differ(`${path}: snapshot=${JSON.stringify(snapshot)} live=${JSON.stringify(current)}`);
}

class LiveError extends Error {}

const BASE_HEADERS = { accept: "application/json, text/event-stream", "user-agent": "mos-systems-mcp compare-live" };
/** Upper limit per request (connect and body), so a hanging server cannot block the run. */
const TIMEOUT_MS = 20_000;
let posts = 0;

function requestError(what, error) {
  if (error?.name === "TimeoutError" || error?.name === "AbortError") {
    return new LiveError(`${what}: no answer within ${TIMEOUT_MS / 1000} seconds`);
  }
  return new LiveError(`${what} failed: ${error?.cause?.message ?? error?.message ?? String(error)}`);
}

/** Reads the body as text; a timeout or a broken connection while reading counts as "could not be read". */
async function readText(response, what) {
  try {
    return await response.text();
  } catch (error) {
    throw requestError(what, error);
  }
}

function parseJson(text, what) {
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new LiveError(`${what}: answer is not valid JSON (${error.message})`);
  }
}

function httpError(response, url) {
  if (response.status === 429) {
    const retry = response.headers.get("retry-after");
    return new LiveError(
      `HTTP 429 from ${url}: rate limit reached (free profile: 10 per minute, 100 per day per IP).` +
        (retry ? ` Retry after ${retry} seconds.` : " Try again later."),
    );
  }
  return new LiveError(`HTTP ${response.status} from ${url}`);
}

async function getJson(url) {
  let response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: { ...BASE_HEADERS, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw requestError(`GET ${url}`, error);
  }
  if (!response.ok) throw httpError(response, url);
  return parseJson(await readText(response, `GET ${url}`), `GET ${url}`);
}

/** Reads a JSON-RPC response that is either JSON or an SSE stream with data: lines. */
async function readRpc(response, id, what) {
  const text = await readText(response, what);
  const type = response.headers.get("content-type") ?? "";
  const messages = [];
  if (type.includes("text/event-stream")) {
    let data = [];
    for (const line of `${text}\n`.split(/\r?\n/)) {
      if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
      else if (line === "" && data.length) {
        messages.push(parseJson(data.join("\n"), `${what} (SSE data)`));
        data = [];
      }
    }
  } else {
    const parsed = parseJson(text, what);
    messages.push(...(Array.isArray(parsed) ? parsed : [parsed]));
  }
  const message = messages.find((entry) => entry.id === id);
  if (!message) throw new LiveError(`no JSON-RPC response with id ${id}`);
  if (message.error) throw new LiveError(`JSON-RPC error ${message.error.code}: ${message.error.message}`);
  return message.result;
}

async function post(method, id, params, extraHeaders = {}) {
  posts += 1;
  if (posts > 2) throw new LiveError("internal: more than two POST requests");
  let response;
  try {
    response = await fetch(FREE_URL, {
      method: "POST",
      headers: { ...BASE_HEADERS, "content-type": "application/json", ...extraHeaders },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw requestError(`POST ${FREE_URL} (${method})`, error);
  }
  if (!response.ok) throw httpError(response, `${FREE_URL} (${method})`);
  return {
    result: await readRpc(response, id, `POST ${FREE_URL} (${method})`),
    sessionId: response.headers.get("mcp-session-id"),
  };
}

function today() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

async function compareLive() {
  const liveProfiles = {};
  for (const name of PROFILE_ORDER) {
    liveProfiles[name] = await getJson(name === "full" ? BASE_URL : `${BASE_URL}/${name}`);
  }
  const protocolVersion = profilesSnapshot.profiles?.full?.protocol_versions?.[0] ?? "2025-06-18";
  const init = await post("initialize", 1, {
    protocolVersion,
    capabilities: {},
    clientInfo: { name: "mos-systems-mcp-compare", version: "0" },
  });
  const followHeaders = { "mcp-protocol-version": init.result.protocolVersion ?? protocolVersion };
  if (init.sessionId) followHeaders["mcp-session-id"] = init.sessionId;
  const list = await post("tools/list", 2, {}, followHeaders);
  const liveTools = list.result.tools ?? [];

  // fetchedAt and note are left out on purpose: they change with every refresh.
  diff(profilesSnapshot.serverInfo, init.result.serverInfo, "initialize.serverInfo");
  const snapshotProfiles = profilesSnapshot.profiles ?? {};
  for (const name of new Set([...Object.keys(snapshotProfiles), ...PROFILE_ORDER])) {
    diff(snapshotProfiles[name], liveProfiles[name], `profiles.${name}`);
  }
  const snapshotTools = freeSnapshot.tools ?? [];
  const snapshotNames = snapshotTools.map((tool) => tool.name);
  const liveNames = liveTools.map((tool) => tool.name);
  for (const tool of snapshotTools) {
    const current = liveTools.find((entry) => entry.name === tool.name);
    if (!current) differ(`tools/list: ${tool.name} missing on the live server`);
    else diff(tool, current, `tools.${tool.name}`);
  }
  for (const name of liveNames) {
    if (!snapshotNames.includes(name)) differ(`tools/list: ${name} is new on the live server`);
  }
  const common = liveNames.filter((name) => snapshotNames.includes(name));
  if (JSON.stringify(common) !== JSON.stringify(snapshotNames.filter((name) => liveNames.includes(name)))) {
    differ(`tools/list: order ${liveNames.join(", ")} differs from the snapshot ${snapshotNames.join(", ")}`);
  }

  if (update) {
    const fetchedAt = today();
    const profilesOut = {
      source: profilesSnapshot.source ?? `GET ${BASE_URL} and ${BASE_URL}/<profile>`,
      note:
        profilesSnapshot.note ??
        "Public server metadata, fetched without credentials. Refresh with: node scripts/compare-live.mjs --live --update",
      fetchedAt,
      serverInfo: init.result.serverInfo,
      profiles: liveProfiles,
    };
    const toolsOut = {
      source: freeSnapshot.source ?? FREE_URL,
      method: freeSnapshot.method ?? "tools/list",
      note: freeSnapshot.note ?? "Fetched without credentials. Refresh with: node scripts/compare-live.mjs --live --update",
      fetchedAt,
      tools: liveTools,
    };
    writeFileSync(join(root, PROFILES_FILE), `${JSON.stringify(profilesOut, null, 2)}\n`);
    writeFileSync(join(root, FREE_TOOLS_FILE), `${JSON.stringify(toolsOut, null, 2)}\n`);
  }
  return liveTools.length;
}

// ---------------------------------------------------------------------------

if (live) {
  let liveCount;
  try {
    liveCount = await compareLive();
  } catch (error) {
    if (!(error instanceof LiveError)) throw error;
    console.error(error.message);
    console.error(`reference: ${BASE_URL} (live), result: not compared`);
    process.exit(2);
  }
  for (const line of differences) console.log(`- ${line}`);
  if (update) {
    console.log(`snapshots rewritten: ${PROFILES_FILE}, ${FREE_TOOLS_FILE} (${differences.length} difference(s) before the update)`);
    console.log(`reference: ${BASE_URL} (live, ${liveCount} tools on /mcp/free), result: snapshots updated`);
    process.exit(0);
  }
  console.log(
    `reference: ${BASE_URL} (live, ${liveCount} tools on /mcp/free), result: ` +
      (differences.length ? `${differences.length} difference(s)` : "identical to the snapshots"),
  );
  process.exit(differences.length ? 1 : 0);
}

offline();
for (const line of differences) console.log(`- ${line}`);
console.log(
  `reference: ${PROFILES_FILE} and ${FREE_TOOLS_FILE} (fetched ${profilesSnapshot.fetchedAt}), result: ` +
    (differences.length ? `README differs in ${differences.length} point(s)` : "README matches"),
);
process.exit(differences.length ? 1 : 0);
