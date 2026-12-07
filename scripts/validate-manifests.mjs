import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const errors = [];

function readJson(path) {
  return JSON.parse(readFileSync(join(root, path), "utf8"));
}

function fail(message) {
  errors.push(message);
}

const namePattern = /^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/;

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
if (skillDirs.length < 3 || skillDirs.length > 8) fail(`expected 3-5 skills, found ${skillDirs.length}`);
for (const dir of skillDirs) {
  const text = readFileSync(join(root, "skills", dir.name, "SKILL.md"), "utf8");
  if (!text.startsWith("---\n")) fail(`${dir.name} missing frontmatter`);
  if (!/^name:/m.test(text) || !/^description:/m.test(text)) fail(`${dir.name} name/description`);
}

const readme = readFileSync(join(root, "README.md"), "utf8");
for (const phrase of ["How to test it", "Assumptions", "Annahmen", "MOS_OAUTH_ENABLED"]) {
  if (!readme.includes(phrase)) fail(`README missing ${phrase}`);
}

const submission = readFileSync(join(root, "SUBMISSION.md"), "utf8");
for (const phrase of [
  "MOS Systems GmbH",
  "mos-systems",
  "martin@musaj.com",
  "https://mos-systems.ch",
  "https://mos-systems.ch/icon.png",
  "Grok Bot and Cursor",
  "How to test it",
]) {
  if (!submission.includes(phrase)) fail(`SUBMISSION.md missing ${phrase}`);
}

const license = readFileSync(join(root, "LICENSE"), "utf8");
if (!license.startsWith("MIT License")) fail("LICENSE");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`manifests ok (${skillDirs.length} skills, variables ${variableNames.join(", ")})`);
