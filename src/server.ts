import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerConfig } from "./config.js";
import { MosClient } from "./mosClient.js";
import { registerTools } from "./tools.js";

export const SERVER_VERSION = "0.1.0";

export function createMcpServer(config: ServerConfig, fetchImpl: typeof fetch = fetch): McpServer {
  const server = new McpServer(
    {
      name: "mos-systems",
      version: SERVER_VERSION,
      title: "MOS Systems",
      websiteUrl: "https://mos-systems.ch",
    },
    {
      instructions: [
        "MOS Systems MCP proxies the caller's MOS tenant.",
        "Read tools do not write. Write tools change live tenant data and must be confirmed by the user.",
        "mos_create_offer_draft and mos_create_invoice_draft send status=draft only. They do not send documents or issue a Swiss QR slip.",
        "Every resource path except mos_health is an unverified assumption recorded in src/endpoints.ts.",
        "If MOS returns 404, correct the endpoint table. Do not invent alternate paths.",
        "Do not invent customer, invoice, or ticket data when a tool fails.",
      ].join(" "),
    },
  );
  registerTools(server, config, new MosClient(config, fetchImpl));
  return server;
}
