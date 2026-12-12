import { spawn } from "node:child_process";
import { once } from "node:events";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const port = Number(process.env.SMOKE_PORT ?? 18787);
const base = `http://127.0.0.1:${port}`;

function childEnv(extra) {
  const env = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (typeof value === "string") env[key] = value;
  }
  return { ...env, ...extra };
}

async function waitForHealth(child) {
  const deadline = Date.now() + 10_000;
  let last = "not up";
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`server exited ${child.exitCode}: ${last}`);
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) return;
      last = `status ${response.status}`;
    } catch (error) {
      last = error instanceof Error ? error.message : "fetch failed";
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`health timeout: ${last}`);
}

async function listTools(transport) {
  const client = new Client({ name: "mos-smoke", version: "1.0.0" });
  await client.connect(transport);
  try {
    const listed = await client.listTools();
    const names = listed.tools.map((tool) => tool.name).sort();
    if (
      !names.includes("mos_get_health") ||
      !names.includes("mos_list_contacts") ||
      !names.includes("mos_where_is") ||
      names.length !== 16
    ) {
      throw new Error(`unexpected tools: ${names.join(", ")}`);
    }
    return names;
  } finally {
    await client.close();
  }
}

async function httpSmoke() {
  const child = spawn(process.execPath, ["dist/index.js"], {
    env: childEnv({
      MOS_TRANSPORT: "http",
      HOST: "127.0.0.1",
      PORT: String(port),
      MOS_API_ORIGIN: "https://mos-systems.ch",
    }),
    stdio: ["ignore", "pipe", "pipe"],
  });
  let logs = "";
  child.stderr.on("data", (chunk) => {
    logs += chunk.toString();
  });
  try {
    await waitForHealth(child);
    const init = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "mos-smoke", version: "1.0.0" },
        },
      }),
    });
    const initBody = await init.json();
    if (initBody.result?.serverInfo?.name !== "mos-systems" || initBody.result?.serverInfo?.version !== "1.0.0") {
      throw new Error(`initialize failed: ${JSON.stringify(initBody)}`);
    }
    const names = await listTools(new StreamableHTTPClientTransport(new URL(`${base}/mcp`)));
    await listGuide();
    console.log(`http initialize ok, ${names.length} tools`);
    await inspectorCli();
  } finally {
    child.kill("SIGTERM");
    await once(child, "exit").catch(() => undefined);
    if (process.env.SMOKE_DEBUG === "1") console.error(logs);
  }
}

async function stdioSmoke() {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["dist/index.js"],
    env: childEnv({ MOS_TRANSPORT: "stdio" }),
    stderr: "pipe",
  });
  const names = await listTools(transport);
  console.log(`stdio initialize ok, ${names.length} tools`);
}

async function listGuide() {
  const client = new Client({ name: "mos-smoke", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(`${base}/mcp`));
  await client.connect(transport);
  try {
    const resources = await client.listResources();
    if (!resources.resources.some((resource) => resource.uri === "mos://map")) {
      throw new Error(`mos://map missing: ${resources.resources.map((resource) => resource.uri).join(", ")}`);
    }
    const prompts = await client.listPrompts();
    const names = prompts.prompts.map((prompt) => prompt.name);
    for (const name of [
      "offerte_vorbereiten",
      "offene_rechnungen",
      "ticket_ueberblick",
      "kunde_nachschlagen",
      "modul_finden",
    ]) {
      if (!names.includes(name)) throw new Error(`prompt missing: ${name}`);
    }
    console.log(`resources ${resources.resources.length}, prompts ${names.length}`);
  } finally {
    await client.close();
  }
}

async function inspectorCli() {
  // Run the inspector's own entry with node. node_modules/.bin/mcp-inspector is a shell script;
  // on Windows only the .cmd wrapper exists, and spawn() cannot start that without a shell.
  const inspector = join(
    dirname(fileURLToPath(import.meta.url)),
    "../node_modules/@modelcontextprotocol/inspector/clients/launcher/build/index.js",
  );
  const child = spawn(
    process.execPath,
    [inspector, "--cli", `${base}/mcp`, "--method", "tools/list", "--strict"],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  let out = "";
  child.stdout.on("data", (chunk) => {
    out += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    out += chunk.toString();
  });
  const [code] = await once(child, "exit");
  if (code !== 0 || !out.includes("mos_get_health")) {
    throw new Error(`inspector CLI failed (${code}): ${out.slice(0, 2000)}`);
  }
  console.log("inspector CLI tools/list ok");
}

await httpSmoke();
await stdioSmoke();
console.log("smoke ok");
