import { request, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadConfig } from "./config.js";
import { startHttpServer } from "./nodeAdapter.js";

/** The Node HTTP server as Plesk/Passenger runs it, on a random local port. */
let server: Server;
let port = 0;

beforeAll(async () => {
  const config = loadConfig({
    MOS_TRANSPORT: "http",
    HOST: "127.0.0.1",
    PORT: "0",
    MOS_API_ORIGIN: "http://127.0.0.1:9",
    MOS_MAX_REQUEST_BYTES: "4096",
  });
  server = startHttpServer(config);
  await new Promise<void>((resolve) => server.once("listening", () => resolve()));
  port = (server.address() as AddressInfo).port;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

interface Answer {
  status: number;
  headers: IncomingHttpHeaders;
  body: string;
}

/** Sends a POST /mcp. chunks are written one by one; without contentLength the body goes chunked. */
function post(chunks: string[], contentLength?: number): Promise<Answer> {
  return new Promise((resolve, reject) => {
    const headers: Record<string, string | number> = {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    };
    if (contentLength !== undefined) headers["content-length"] = contentLength;
    const req = request({ host: "127.0.0.1", port, path: "/mcp", method: "POST", headers }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (part: string) => {
        body += part;
      });
      res.on("end", () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
    });
    // The server may close the socket before the whole body is written; the answer still counts.
    req.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code !== "ECONNRESET" && error.code !== "EPIPE") reject(error);
    });
    for (const chunk of chunks) req.write(chunk);
    req.end();
  });
}

const initialize = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
});

describe("request body limit (MOS_MAX_REQUEST_BYTES)", () => {
  it("answers a normal request", async () => {
    const answer = await post([initialize], Buffer.byteLength(initialize));
    expect(answer.status).toBe(200);
    expect(JSON.parse(answer.body).result.serverInfo.name).toBe("mos-systems");
  });

  it("rejects a declared Content-Length above the limit with 413 before reading the body", async () => {
    const answer = await post(["{}"], 10_000_000);
    expect(answer.status).toBe(413);
    expect(JSON.parse(answer.body)).toEqual({ error: "payload_too_large", maxBytes: 4096 });
    expect(answer.headers["access-control-allow-origin"]).toBe("*");
  });

  it("stops reading a chunked body as soon as it passes the limit", async () => {
    const chunk = "x".repeat(1024);
    const answer = await post(Array.from({ length: 64 }, () => chunk));
    expect(answer.status).toBe(413);
    expect(JSON.parse(answer.body).error).toBe("payload_too_large");
  });

  it("keeps serving after a rejected request", async () => {
    const answer = await post([initialize], Buffer.byteLength(initialize));
    expect(answer.status).toBe(200);
  });
});
