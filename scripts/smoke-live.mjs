#!/usr/bin/env node
// Live smoke test with the official MCP SDK client. No credentials, no key from the environment.
//
//   npm run smoke:live
//
// For each endpoint: connect (Streamable HTTP, then SSE if that fails), initialize,
// tools/list, and one tool call without a sign-in. The free profile is limited to
// 10 calls per minute and 100 per day per IP; this run sends a handful of POSTs.
// Not part of CI (npm run smoke stays on the local build).
//
// Exit 0 when the free profile connects, lists tools and calls mos_status, and the
// other endpoints either do the same or answer that a sign-in is required. A tool
// call that only fails because that endpoint requires a sign-in is reported and does
// not fail the run. Exit 1 on a broken connection, a failed tools/list, or a failed
// free-profile tool call. Exit 2 when a server answers 429.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const TIMEOUT_MS = 20_000;
const USER_AGENT = "mos-systems-mcp smoke-live";

/** Current legacy host, then the official server (full and the profile without sign-in). */
const ENDPOINTS = [
  {
    id: "legacy",
    url: "https://mcp.mos-systems.ch/mcp",
    tool: "mos_get_health",
    toolMustSucceed: false,
  },
  {
    id: "official",
    url: "https://mos-systems.ch/mcp",
    tool: "mos_status",
    toolMustSucceed: false,
  },
  {
    id: "official-free",
    url: "https://mos-systems.ch/mcp/free",
    tool: "mos_status",
    toolMustSucceed: true,
  },
];

function transportOptions() {
  return {
    requestInit: { headers: { "user-agent": USER_AGENT } },
    reconnectionOptions: {
      initialReconnectionDelay: 0,
      maxReconnectionDelay: 0,
      reconnectionDelayGrowFactor: 1,
      maxRetries: 0,
    },
  };
}

function errorText(error) {
  const message = error?.cause?.message ?? error?.message ?? String(error);
  return message.replace(/\s+/g, " ").slice(0, 400);
}

function isRateLimit(error) {
  const text = errorText(error);
  return /\b429\b/.test(text) || /rate limit/i.test(text);
}

/** The server answered on Streamable HTTP and refused the session. SSE is not a fallback for that. */
function isAuthFailure(error) {
  const text = errorText(error);
  return /authentication required|-32001|unauthorized|\b401\b|invalid_token/i.test(text);
}

function sseCandidates(url) {
  const parsed = new URL(url);
  const candidates = [url];
  if (parsed.pathname.endsWith("/mcp")) {
    const sse = new URL(url);
    sse.pathname = parsed.pathname.replace(/\/mcp$/, "/sse");
    candidates.push(sse.href);
  }
  return candidates;
}

async function connect(url) {
  const attempts = [{ transport: "streamable-http", target: url }];
  for (const target of sseCandidates(url)) attempts.push({ transport: "sse", target });
  const errors = [];
  for (const attempt of attempts) {
    const client = new Client({ name: "mos-smoke-live", version: "1.0.0" });
    const transport =
      attempt.transport === "sse"
        ? new SSEClientTransport(new URL(attempt.target), { requestInit: transportOptions().requestInit })
        : new StreamableHTTPClientTransport(new URL(attempt.target), transportOptions());
    try {
      await client.connect(transport, { timeout: TIMEOUT_MS });
      return { client, transport: attempt.transport, target: attempt.target };
    } catch (error) {
      errors.push(`${attempt.transport} ${attempt.target}: ${errorText(error)}`);
      await client.close().catch(() => undefined);
      if (isRateLimit(error)) {
        const rate = new Error(errors.join(" | "));
        rate.rateLimit = true;
        throw rate;
      }
      if (attempt.transport === "streamable-http" && isAuthFailure(error)) {
        const auth = new Error(errorText(error));
        auth.authRequired = true;
        throw auth;
      }
    }
  }
  throw new Error(errors.join(" | "));
}

function toolExcerpt(result) {
  const content = Array.isArray(result?.content) ? result.content : [];
  const text = content
    .filter((block) => block?.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .slice(0, 180);
  return text;
}

async function smokeEndpoint(endpoint) {
  const report = {
    id: endpoint.id,
    url: endpoint.url,
    transport: "",
    connect: "fail",
    initialize: "fail",
    server: "",
    protocol: "",
    toolsList: "fail",
    toolCount: 0,
    toolNames: [],
    tool: endpoint.tool,
    toolCall: "not-run",
    toolError: false,
    detail: "",
  };
  let client;
  try {
    const connected = await connect(endpoint.url);
    client = connected.client;
    report.transport = connected.transport;
    report.connect = "ok";
    const version = client.getServerVersion();
    report.initialize = version?.name ? "ok" : "fail";
    report.server = version ? `${version.name} ${version.version ?? ""}`.trim() : "";
    report.protocol = client.getServerCapabilities() ? "capabilities-ok" : "";
    const listed = await client.listTools(undefined, { timeout: TIMEOUT_MS });
    report.toolNames = (listed.tools ?? []).map((tool) => tool.name);
    report.toolCount = report.toolNames.length;
    report.toolsList = report.toolCount > 0 ? "ok" : "fail";
    if (!report.toolNames.includes(endpoint.tool)) {
      report.toolCall = "missing";
      report.detail = `tools/list has no ${endpoint.tool}`;
    } else {
      const result = await client.callTool({ name: endpoint.tool, arguments: {} }, undefined, { timeout: TIMEOUT_MS });
      report.toolError = result.isError === true;
      report.toolCall = report.toolError ? "error" : "ok";
      report.detail = toolExcerpt(result);
    }
  } catch (error) {
    if (isRateLimit(error)) {
      report.detail = errorText(error);
      report.rateLimit = true;
      return report;
    }
    if (error?.authRequired) {
      report.transport = "streamable-http";
      report.connect = "auth-required";
      report.initialize = "auth-required";
      report.toolsList = "not-run";
      report.toolCall = "not-run";
      report.detail = errorText(error);
      return report;
    }
    if (!report.connect || report.connect === "fail") {
      report.detail = errorText(error);
    } else if (report.toolsList !== "ok") {
      report.toolsList = "fail";
      report.detail = errorText(error);
    } else {
      report.toolCall = isAuthFailure(error) ? "auth-required" : "fail";
      report.detail = errorText(error);
    }
  } finally {
    await client?.close().catch(() => undefined);
  }
  return report;
}

function requiredFailure(report) {
  if (report.rateLimit) return "rate-limit";
  const endpoint = ENDPOINTS.find((entry) => entry.id === report.id);
  // A profile that requires a sign-in may reject initialize. That is a completed check.
  if (report.connect === "auth-required") return endpoint?.toolMustSucceed ? "connect" : "";
  if (report.connect !== "ok") return "connect";
  if (report.initialize !== "ok") return "initialize";
  if (report.toolsList !== "ok") return "tools/list";
  if (!endpoint?.toolMustSucceed) return "";
  if (report.toolCall !== "ok") return "tool";
  return "";
}

const reports = [];
for (const endpoint of ENDPOINTS) reports.push(await smokeEndpoint(endpoint));

let rateLimited = false;
let failed = false;
for (const report of reports) {
  const problem = requiredFailure(report);
  if (problem === "rate-limit") rateLimited = true;
  else if (problem) failed = true;
  console.log(`endpoint: ${report.url} (${report.id})`);
  console.log(`  transport: ${report.transport || "-"}`);
  console.log(`  connect: ${report.connect}`);
  console.log(`  initialize: ${report.initialize}${report.server ? ` (${report.server})` : ""}`);
  console.log(`  tools/list: ${report.toolsList}${report.toolsList === "ok" ? ` (${report.toolCount}: ${report.toolNames.join(", ")})` : ""}`);
  console.log(`  tool ${report.tool}: ${report.toolCall}${report.detail ? ` — ${report.detail}` : ""}`);
  if (problem && problem !== "rate-limit") console.log(`  result: failed at ${problem}`);
  else if (problem === "rate-limit") console.log("  result: not completed (HTTP 429)");
  else if (report.connect === "auth-required") console.log("  result: ok (sign-in required before initialize)");
  else if (report.toolCall === "error" || report.toolCall === "auth-required") console.log("  result: ok (tool needs a sign-in)");
  else console.log("  result: ok");
}

if (rateLimited) {
  console.error("smoke-live: a server returned HTTP 429. Try again later. The free profile allows 10 calls per minute and 100 per day per IP.");
  process.exit(2);
}
if (failed) {
  console.error("smoke-live: failed");
  process.exit(1);
}
console.log("smoke-live: ok");
