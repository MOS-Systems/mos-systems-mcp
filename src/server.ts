import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerConfig } from "./config.js";
import { MosClient } from "./mosClient.js";
import { SERVER_INSTRUCTIONS } from "./toolText.js";
import { registerTools } from "./tools.js";

export const SERVER_VERSION = "1.0.0";

export function createMcpServer(config: ServerConfig, fetchImpl: typeof fetch = fetch): McpServer {
  const server = new McpServer(
    {
      name: "mos-systems",
      version: SERVER_VERSION,
      title: "MOS Systems",
      websiteUrl: "https://mos-systems.ch",
    },
    { instructions: SERVER_INSTRUCTIONS },
  );
  registerTools(server, config, new MosClient(config, fetchImpl));
  return server;
}
