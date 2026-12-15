#!/usr/bin/env node
// Checks manifests, README, skills, rules and snapshots against the contract for the
// official MOS MCP server (https://mos-systems.ch/mcp). Offline: reads files only.
// Every violation is printed on its own line; exit code 1 if there is at least one.
//
// Root directory: the repository by default. Override with --root <dir> or the
// environment variable MOS_REPO_ROOT (used to test the script on a copy).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function repoRoot() {
  const index = process.argv.indexOf("--root");
  if (index !== -1 && process.argv[index + 1]) return resolve(process.argv[index + 1]);
  if (process.env.MOS_REPO_ROOT) return resolve(process.env.MOS_REPO_ROOT);
  return fileURLToPath(new URL("..", import.meta.url));
}

const root = repoRoot();
const errors = [];
const fail = (message) => errors.push(message);

const OFFICIAL_URL = "https://mos-systems.ch/mcp";
const VERSION = "2.0.0";
const CONTACT = "support@mos-systems.ch";
const PROMPT = "mos_api_integration";
const LEGACY_HOST = "mcp.mos-systems.ch";
const LEGACY_RESOURCE = "mos://map";
const OLD_HEADER = "X-MOS-API-Key";

/** Tool names of the former self-hosted server (src/). Allowed only between the legacy marks. */
const LEGACY_TOOLS = [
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

const README_REQUIRED = [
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
  PROMPT,
  "How to test it",
  "Assumptions",
  "Annahmen",
  "nicht getestet",
  "15.12.2026",
];

const README_FORBIDDEN = [OLD_HEADER, "/.well-known/openid-configuration", "/.well-known/mcp/server-card.json"];

const SUBMISSION_REQUIRED = [
  "MOS Systems GmbH",
  "mos-systems",
  CONTACT,
  "https://mos-systems.ch",
  "https://mos-systems.ch/icon.png",
  "Grok Bot and Cursor",
  "How to test it",
  OFFICIAL_URL,
];

// ---------------------------------------------------------------------------
// Helpers

function read(path) {
  const full = join(root, path);
  if (!existsSync(full)) {
    fail(`${path}: file missing`);
    return null;
  }
  return readFileSync(full, "utf8");
}

function readJson(path) {
  const text = read(path);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(`${path}: invalid JSON (${error.message})`);
    return null;
  }
}

function lines(text) {
  return text.split(/\r?\n/);
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Regex for a term; tool names get word boundaries, so mos_get_me does not match mos_get_metadata. */
function termPattern(term) {
  return /^[a-z0-9_]+$/i.test(term) ? new RegExp(`\\b${escapeRegExp(term)}\\b`) : new RegExp(escapeRegExp(term));
}

/**
 * True if the text contains the phrase. A phrase without spaces (URL, handle, identifier) must
 * stand on its own: "https://mos-systems.ch/mcp" is not found inside "https://mos-systems.ch/mcp/free",
 * and "mos-systems" not inside "https://mos-systems.ch". A full stop that ends a sentence is allowed.
 */
function containsPhrase(text, phrase) {
  if (/\s/.test(phrase)) return text.includes(phrase);
  return new RegExp(`(?<![\\w./:@-])${escapeRegExp(phrase)}(?![\\w/@-]|[.:]\\w)`).test(text);
}

/** All files below a directory (recursive), relative to the root. */
function filesBelow(dir) {
  const full = join(root, dir);
  if (!existsSync(full)) return [];
  const out = [];
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) out.push(...filesBelow(path));
    else if (entry.isFile()) out.push(path);
  }
  return out;
}

const TEXT_EXTENSIONS = /\.(md|mdc|txt|json|ya?ml)$/i;

/**
 * Lines outside the legacy marks, as [lineNumber, text]. Checks that the marks stand on
 * their own line and come in pairs (start, end, start, end ...).
 */
function outsideLegacy(path, text) {
  const out = [];
  let inside = false;
  let openedAt = 0;
  lines(text).forEach((line, index) => {
    const number = index + 1;
    const trimmed = line.trim();
    const hasStart = line.includes("<!-- legacy:start -->");
    const hasEnd = line.includes("<!-- legacy:end -->");
    if ((hasStart && trimmed !== "<!-- legacy:start -->") || (hasEnd && trimmed !== "<!-- legacy:end -->")) {
      fail(`${path}:${number}: legacy mark must stand alone on its line`);
    }
    if (hasStart) {
      if (inside) fail(`${path}:${number}: legacy:start without legacy:end for the start in line ${openedAt}`);
      inside = true;
      openedAt = number;
      return;
    }
    if (hasEnd) {
      if (!inside) fail(`${path}:${number}: legacy:end without legacy:start`);
      inside = false;
      return;
    }
    if (!inside) out.push([number, line]);
  });
  if (inside) fail(`${path}:${openedAt}: legacy:start is never closed`);
  return out;
}

const LEGACY_TERMS = [LEGACY_HOST, LEGACY_RESOURCE, ...LEGACY_TOOLS];

function checkLegacyTerms(path, numberedLines, where) {
  for (const [number, line] of numberedLines) {
    for (const term of LEGACY_TERMS) {
      if (termPattern(term).test(line)) fail(`${path}:${number}: «${term}» ${where}`);
    }
  }
}

function checkNoSharpS(path, text) {
  lines(text).forEach((line, index) => {
    if (line.includes("ß")) fail(`${path}:${index + 1}: contains «ß» (Swiss spelling uses «ss»)`);
  });
}

// ---------------------------------------------------------------------------
// 7. Snapshots (first, the tool names come from here)

const profilesSnapshot = readJson("test/official-profiles.json");
const freeSnapshot = readJson("test/official-free-tools.json");
const PROFILE_NAMES = ["full", "free", "docs", "crm", "finanzen", "projekte"];
let officialTools = [];
if (profilesSnapshot) {
  const profiles = profilesSnapshot.profiles ?? {};
  for (const name of PROFILE_NAMES) {
    if (!profiles[name]) fail(`test/official-profiles.json: profile ${name} missing`);
  }
  officialTools = (profiles.full?.tools ?? []).map((tool) => tool.name);
  if (officialTools.length !== 15) {
    fail(`test/official-profiles.json: profiles.full.tools has ${officialTools.length} tools, expected 15`);
  }
  const freeNames = (profiles.free?.tools ?? []).map((tool) => tool.name);
  if (freeNames.length !== 7) {
    fail(`test/official-profiles.json: profiles.free.tools has ${freeNames.length} tools, expected 7`);
  }
  for (const name of PROFILE_NAMES) {
    for (const tool of profiles[name]?.tools ?? []) {
      if (!officialTools.includes(tool.name)) {
        fail(`test/official-profiles.json: profile ${name} lists ${tool.name}, which the full profile does not have`);
      }
    }
  }
  if (freeSnapshot) {
    const snapshotNames = (freeSnapshot.tools ?? []).map((tool) => tool.name);
    if (JSON.stringify(snapshotNames) !== JSON.stringify(freeNames)) {
      fail(
        `test/official-free-tools.json: tool names ${snapshotNames.join(", ")} differ from profiles.free.tools ${freeNames.join(", ")}`,
      );
    }
  }
}
const allowedIdentifiers = new Set([...officialTools, PROMPT]);

// ---------------------------------------------------------------------------
// 1. Email addresses

const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
for (const path of [
  "package.json",
  "plugin.json",
  ".cursor-plugin/plugin.json",
  "server.json",
  "SUBMISSION.md",
  "README.md",
  "docs/PUBLISHING.md",
]) {
  const text = read(path);
  if (text === null) continue;
  lines(text).forEach((line, index) => {
    for (const match of line.matchAll(emailPattern)) {
      if (match[0] !== CONTACT) fail(`${path}:${index + 1}: email address ${match[0]}; only ${CONTACT} is allowed`);
    }
  });
}

// ---------------------------------------------------------------------------
// 2. Manifests

const namePattern = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;
const MANIFESTS = ["package.json", "plugin.json", ".cursor-plugin/plugin.json", "server.json", "mcp.json"];
for (const path of MANIFESTS) {
  const text = read(path);
  if (text === null) continue;
  lines(text).forEach((line, index) => {
    if (line.includes(LEGACY_HOST)) fail(`${path}:${index + 1}: contains ${LEGACY_HOST} (legacy host)`);
    if (line.includes(OLD_HEADER)) fail(`${path}:${index + 1}: contains ${OLD_HEADER}; document only Authorization: Bearer`);
  });
}

function checkDescription(path, description) {
  if (typeof description !== "string" || !description.trim()) {
    fail(`${path}: description missing`);
    return;
  }
  if (description.includes("MOS.Answer")) fail(`${path}: description mentions MOS.Answer`);
}

function checkKeywords(path, keywords) {
  if (Array.isArray(keywords) && keywords.includes("webhooks")) fail(`${path}: keyword «webhooks» must be removed`);
}

function checkVersion(path, version) {
  if (version !== VERSION) fail(`${path}: version ${version}, expected ${VERSION}`);
}

const agent = readJson("plugin.json");
if (agent) {
  if (agent.$schema !== "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json") fail("plugin.json: $schema changed");
  if (!namePattern.test(agent.name ?? "")) fail(`plugin.json: invalid name ${agent.name}`);
  if (!agent.author?.name) fail("plugin.json: author.name missing");
  checkDescription("plugin.json", agent.description);
  checkKeywords("plugin.json", agent.keywords);
  checkVersion("plugin.json", agent.version);
}

const cursor = readJson(".cursor-plugin/plugin.json");
if (cursor) {
  const path = ".cursor-plugin/plugin.json";
  if (!namePattern.test(cursor.name ?? "")) fail(`${path}: invalid name ${cursor.name}`);
  if (cursor.logo !== "assets/logo.png" || !existsSync(join(root, "assets/logo.png"))) fail(`${path}: logo assets/logo.png missing`);
  checkDescription(path, cursor.description);
  checkKeywords(path, cursor.keywords);
  checkVersion(path, cursor.version);
  if (cursor.mcpServers !== "./mcp.json") fail(`${path}: mcpServers ${cursor.mcpServers}, expected ./mcp.json`);
  // mcp.json carries a fixed URL (Agent Plugins specification §7.2 forbids placeholders in url),
  // so plugin variables would have no effect.
  if ("variables" in cursor) fail(`${path}: field variables must be removed (mcp.json uses the fixed URL ${OFFICIAL_URL})`);
}

const mcp = readJson("mcp.json");
if (mcp) {
  if (mcp.$schema !== "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json") fail("mcp.json: $schema changed");
  const entry = mcp.mcpServers?.["mos-systems"];
  if (!entry) fail("mcp.json: server entry mos-systems missing");
  else {
    if (entry.type !== "streamable-http") fail(`mcp.json: type ${entry.type}, expected streamable-http`);
    if (entry.url !== OFFICIAL_URL) fail(`mcp.json: url ${entry.url}, expected ${OFFICIAL_URL}`);
    if ("headers" in entry) fail("mcp.json: headers block must be removed (OAuth is the default, the free profile needs none)");
  }
  // Agent Plugins specification §7.2: clients must not expand placeholders in url or headers.
  if (JSON.stringify(mcp).includes("${")) fail("mcp.json: contains a placeholder «${»; the specification forbids expansion");
}

const serverJson = readJson("server.json");
if (serverJson) {
  if (serverJson.$schema !== "https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json") {
    fail("server.json: $schema changed");
  }
  checkVersion("server.json", serverJson.version);
  const description = serverJson.description ?? "";
  if (description.length > 100) fail(`server.json: description has ${description.length} characters, at most 100`);
  if (/webhook/i.test(description)) fail("server.json: description mentions webhooks");
  checkDescription("server.json", description);
  const remote = serverJson.remotes?.[0];
  if (!remote) fail("server.json: remotes[0] missing");
  else {
    if (remote.type !== "streamable-http") fail(`server.json: remotes[0].type ${remote.type}, expected streamable-http`);
    if (remote.url !== OFFICIAL_URL) fail(`server.json: remotes[0].url ${remote.url}, expected ${OFFICIAL_URL}`);
    const headers = Array.isArray(remote.headers) ? remote.headers : [];
    if (!Array.isArray(remote.headers)) fail("server.json: remotes[0].headers must be an array");
    for (const header of headers) {
      if (header.name === OLD_HEADER) fail(`server.json: header ${OLD_HEADER} must be removed`);
    }
    const auth = headers.find((header) => header.name === "Authorization");
    if (!auth) fail("server.json: header Authorization missing");
    else {
      if (auth.isRequired !== false) fail("server.json: header Authorization must have isRequired false");
      for (const [name, variable] of Object.entries(auth.variables ?? {})) {
        if (variable.isRequired !== false) fail(`server.json: variable ${name} of the Authorization header must have isRequired false`);
      }
    }
  }
}

const pkg = readJson("package.json");
if (pkg) {
  checkVersion("package.json", pkg.version);
  checkDescription("package.json", pkg.description);
  checkKeywords("package.json", pkg.keywords);
  if (!/legacy self-host/i.test(pkg.description ?? "")) {
    fail("package.json: description must say that the code under src/ is a «legacy self-host» server");
  }
  if (serverJson && pkg.mcpName !== serverJson.name) {
    fail(`package.json: mcpName ${pkg.mcpName} differs from server.json name ${serverJson.name}`);
  }
}

const lock = readJson("package-lock.json");
if (lock) {
  checkVersion("package-lock.json (root)", lock.version);
  checkVersion('package-lock.json (packages[""])', lock.packages?.[""]?.version);
}

const submission = read("SUBMISSION.md");
if (submission !== null) {
  for (const phrase of SUBMISSION_REQUIRED) {
    if (!containsPhrase(submission, phrase)) fail(`SUBMISSION.md: missing «${phrase}»`);
  }
  // Headings such as "### What it does (389 characters)" must match the text block below them.
  const normalized = submission.replace(/\r\n/g, "\n");
  const counted = /^(#+ .*\((\d+) characters\))\s*\n+```[a-z]*\n([\s\S]*?)\n```/gm;
  for (const match of normalized.matchAll(counted)) {
    const actual = [...match[3]].length;
    if (actual !== Number(match[2])) fail(`SUBMISSION.md: «${match[1]}» but the text has ${actual} characters`);
  }
}

// ---------------------------------------------------------------------------
// 3. Skills and rules

function checkIdentifiers(path, text) {
  lines(text).forEach((line, index) => {
    // URLs (for example ?id=mos_module%2F...) and the key placeholder mos_live_… are not identifiers.
    const stripped = line.replace(/https?:\/\/\S+/g, "");
    for (const match of stripped.matchAll(/\bmos_[a-z0-9_]+/g)) {
      const name = match[0];
      if (name.startsWith("mos_live_")) continue;
      if (!allowedIdentifiers.has(name)) {
        fail(`${path}:${index + 1}: identifier ${name} is not an official tool or the prompt ${PROMPT}`);
      }
    }
  });
}

function checkForbiddenEverywhere(path, text) {
  lines(text).forEach((line, index) => {
    for (const term of [...LEGACY_TERMS, OLD_HEADER]) {
      if (termPattern(term).test(line)) fail(`${path}:${index + 1}: «${term}» is not allowed here`);
    }
  });
}

const skillsDir = join(root, "skills");
const skillDirs = existsSync(skillsDir)
  ? readdirSync(skillsDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  : [];
if (!existsSync(skillsDir)) fail("skills/: directory missing");
if (skillDirs.length < 3 || skillDirs.length > 40) fail(`skills/: expected 3 to 40 skills, found ${skillDirs.length}`);
for (const dir of skillDirs) {
  const path = `skills/${dir.name}/SKILL.md`;
  const text = read(path);
  if (text === null) continue;
  const front = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!front) fail(`${path}: front matter missing (--- ... ---)`);
  else {
    const name = front[1].match(/^name:\s*(.+?)\s*$/m)?.[1]?.replace(/^["']|["']$/g, "");
    const description = front[1].match(/^description:\s*(.*?)\s*$/m)?.[1];
    if (!name) fail(`${path}: front matter without name`);
    else if (name !== dir.name) fail(`${path}: name ${name} differs from the folder name ${dir.name}`);
    if (description === undefined || description === "") {
      // Multi-line descriptions (">" or "|") need at least one indented line.
      if (!/^description:\s*[>|]?[-+]?\s*\r?\n\s+\S/m.test(front[1])) fail(`${path}: front matter without description`);
    }
  }
  checkIdentifiers(path, text);
  checkForbiddenEverywhere(path, text);
}

const rules = read("rules/mos-data.mdc");
if (rules !== null) {
  checkIdentifiers("rules/mos-data.mdc", rules);
  checkForbiddenEverywhere("rules/mos-data.mdc", rules);
}
for (const path of filesBelow("rules").filter((file) => file !== "rules/mos-data.mdc" && TEXT_EXTENSIONS.test(file))) {
  checkForbiddenEverywhere(path, readFileSync(join(root, path), "utf8"));
}

// ---------------------------------------------------------------------------
// 4. README

const readme = read("README.md");
if (readme !== null) {
  for (const phrase of README_REQUIRED) {
    if (!containsPhrase(readme, phrase)) fail(`README.md: missing «${phrase}»`);
  }
  lines(readme).forEach((line, index) => {
    for (const term of README_FORBIDDEN) {
      if (line.includes(term)) fail(`README.md:${index + 1}: contains «${term}»`);
    }
  });
  for (const name of officialTools) {
    if (!readme.includes(`\`${name}\``)) fail(`README.md: tool ${name} is not named in backticks`);
  }
}

// ---------------------------------------------------------------------------
// 5. Legacy marks

for (const path of ["README.md", "SUBMISSION.md", "docs/PUBLISHING.md"]) {
  const full = join(root, path);
  if (!existsSync(full)) continue; // missing files are reported above or below
  checkLegacyTerms(path, outsideLegacy(path, readFileSync(full, "utf8")), "outside <!-- legacy:start --> ... <!-- legacy:end -->");
}
if (!existsSync(join(root, "docs/PUBLISHING.md"))) fail("docs/PUBLISHING.md: file missing");
const deploy = read("docs/DEPLOY_PLESK.md");
if (deploy !== null && !lines(deploy).slice(0, 10).some((line) => line.includes("Legacy"))) {
  fail("docs/DEPLOY_PLESK.md: the first ten lines must contain the word «Legacy»");
}

// ---------------------------------------------------------------------------
// 6. No «ß»

const sharpSFiles = new Set(["README.md", "SUBMISSION.md"]);
for (const dir of ["skills", "docs", "rules"]) {
  for (const path of filesBelow(dir)) if (TEXT_EXTENSIONS.test(path)) sharpSFiles.add(path);
}
for (const path of sharpSFiles) {
  const full = join(root, path);
  if (existsSync(full) && statSync(full).isFile()) checkNoSharpS(path, readFileSync(full, "utf8"));
}

// ---------------------------------------------------------------------------
// 8. LICENSE

const license = read("LICENSE");
if (license !== null && !license.startsWith("MIT License")) fail("LICENSE: must start with «MIT License»");

// ---------------------------------------------------------------------------

const where = resolve(root) === resolve(fileURLToPath(new URL("..", import.meta.url))) ? "the repository" : root;
if (errors.length) {
  for (const message of errors) console.error(message);
  console.error(`manifests: ${errors.length} violation(s) in ${where}`);
  process.exit(1);
}
console.log(
  `manifests ok (${skillDirs.length} skills, ${officialTools.length} official tools, endpoint ${OFFICIAL_URL}, version ${VERSION})`,
);
