import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const errors = [];

function readJson(path) {
  return JSON.parse(readFileSync(join(root, path), "utf8"));
}

function fail(message) {
  errors.push(message);
}

const namePattern = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

// Public contact of the company. Every email address in the public manifests and
// submission texts must be this one, never a personal address.
const CONTACT = "support@mos-systems.ch";
const emailPattern = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
for (const path of ["package.json", "plugin.json", ".cursor-plugin/plugin.json", "server.json", "SUBMISSION.md", "README.md"]) {
  const text = readFileSync(join(root, path), "utf8");
  for (const match of text.matchAll(emailPattern)) {
    if (match[0] !== CONTACT) fail(`${path} contains the address ${match[0]}; use ${CONTACT}`);
  }
}

const agent = readJson("plugin.json");
if (agent.$schema !== "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json") {
  fail("plugin.json $schema");
}
if (!namePattern.test(agent.name)) fail(`plugin.json name ${agent.name}`);
if (!agent.description || !agent.author?.name) fail("plugin.json description/author");

const cursor = readJson(".cursor-plugin/plugin.json");
if (!namePattern.test(cursor.name)) fail(`cursor plugin name ${cursor.name}`);
if (cursor.logo !== "assets/logo.png" || !existsSync(join(root, cursor.logo))) {
  fail("cursor plugin logo missing");
}
const variableNames = Object.keys(cursor.variables?.properties ?? {});
for (const required of ["MOS_API_KEY", "MOS_MCP_URL"]) {
  if (!variableNames.includes(required)) fail(`missing variable ${required}`);
}
if (!cursor.variables?.required?.includes("MOS_API_KEY")) fail("MOS_API_KEY must be required");

const mcp = readJson("mcp.json");
if (mcp.$schema !== "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json") fail("mcp.json schema");
const server = mcp.mcpServers?.["mos-systems"];
if (!server || server.type !== "streamable-http" || !server.url) fail("mcp.json server entry");
const headerText = JSON.stringify(server.headers ?? {});
if (!headerText.includes("Bearer ${MOS_API_KEY}")) fail("Authorization header injection missing");
if (!headerText.includes("${MOS_API_KEY}")) fail("API key header injection missing");
if (!("X-MOS-API-Key" in (server.headers ?? {}))) fail("X-MOS-API-Key missing");

const used = new Set();
for (const match of JSON.stringify(mcp).matchAll(/\$\{([A-Z0-9_]+)\}/g)) used.add(match[1]);
for (const name of used) {
  if (!variableNames.includes(name)) fail(`mcp.json uses undeclared variable ${name}`);
}

const skillDirs = readdirSync(join(root, "skills"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
if (skillDirs.length < 3 || skillDirs.length > 40) fail(`expected 3-40 skills, found ${skillDirs.length}`);
for (const dir of skillDirs) {
  const text = readFileSync(join(root, "skills", dir.name, "SKILL.md"), "utf8");
  if (!/^---\r?\n/.test(text)) fail(`${dir.name} missing frontmatter`);
  if (!/^name:/m.test(text) || !/^description:/m.test(text)) fail(`${dir.name} name/description`);
}

const readme = readFileSync(join(root, "README.md"), "utf8");
for (const phrase of ["How to test it", "Assumptions", "Annahmen", "https://mcp.mos-systems.ch/mcp"]) {
  if (!readme.includes(phrase)) fail(`README missing ${phrase}`);
}

const submission = readFileSync(join(root, "SUBMISSION.md"), "utf8");
for (const phrase of [
  "MOS Systems GmbH",
  "mos-systems",
  "support@mos-systems.ch",
  "https://mos-systems.ch",
  "https://mos-systems.ch/icon.png",
  "Grok Bot and Cursor",
  "How to test it",
]) {
  if (!submission.includes(phrase)) fail(`SUBMISSION.md missing ${phrase}`);
}

const liveTools = JSON.parse(readFileSync(join(root, "test", "live-tools-list.json"), "utf8")).tools;
if (liveTools.length !== 15) fail(`expected 15 live tools, found ${liveTools.length}`);
for (const tool of liveTools) {
  if (!readme.includes(`\`${tool.name}\``)) fail(`README does not list ${tool.name}`);
}
const knownTools = new Set([...liveTools.map((tool) => tool.name), "mos_where_is"]);
for (const dir of skillDirs) {
  const text = readFileSync(join(root, "skills", dir.name, "SKILL.md"), "utf8");
  for (const match of text.matchAll(/\bmos_[a-z_]+\b/g)) {
    if (!knownTools.has(match[0])) fail(`${dir.name} names unknown tool ${match[0]}`);
  }
}
const rules = readFileSync(join(root, "rules", "mos-data.mdc"), "utf8");
for (const match of rules.matchAll(/\bmos_[a-z_]+\b/g)) {
  if (!knownTools.has(match[0])) fail(`rules name unknown tool ${match[0]}`);
}

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const serverJson = JSON.parse(readFileSync(join(root, "server.json"), "utf8"));
for (const [name, version] of [
  ["package.json", pkg.version],
  ["plugin.json", JSON.parse(readFileSync(join(root, "plugin.json"), "utf8")).version],
  [".cursor-plugin/plugin.json", JSON.parse(readFileSync(join(root, ".cursor-plugin", "plugin.json"), "utf8")).version],
  ["server.json", serverJson.version],
]) {
  if (version !== "1.0.0") fail(`${name} version ${version}, expected 1.0.0`);
}
if (serverJson.description.length > 100) fail("server.json description longer than 100 characters");
if (pkg.mcpName !== serverJson.name) fail("package.json mcpName differs from server.json name");

const license = readFileSync(join(root, "LICENSE"), "utf8");
if (!license.startsWith("MIT License")) fail("LICENSE");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`manifests ok (${skillDirs.length} skills, variables ${variableNames.join(", ")})`);
