#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ConfigError, loadConfig } from "./config.js";
import { startHttpServer } from "./nodeAdapter.js";
import { createMcpServer } from "./server.js";

async function main(): Promise<void> {
  const config = loadConfig();
  if (config.transport === "stdio") {
    const server = createMcpServer(config);
    const transport = new StdioServerTransport();
    await server.connect(transport);
    return;
  }
  const httpServer = startHttpServer(config);
  const shutdown = () => {
    httpServer.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
  await new Promise<void>((resolve) => {
    httpServer.once("listening", () => {
      const address = httpServer.address();
      const port = typeof address === "object" && address ? address.port : config.port;
      console.error(
        `MOS MCP listening on http://${config.host}:${port}/mcp (profile=${config.endpointProfile}, oauth=${config.oauth.enabled ? "on" : "off"})`,
      );
      resolve();
    });
    httpServer.once("error", (error) => {
      console.error(error instanceof Error ? error.message : "Failed to listen");
      process.exit(1);
    });
  });
}

main().catch((error: unknown) => {
  const message = error instanceof ConfigError || error instanceof Error ? error.message : "Startup failed";
  console.error(message);
  process.exit(1);
});
