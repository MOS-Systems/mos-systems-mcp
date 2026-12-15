import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { ServerConfig } from "./config.js";
import { createFetchHandler, standardHeaders } from "./app.js";

/** The request body is larger than config.maxRequestBytes. */
export class PayloadTooLargeError extends Error {
  constructor() {
    super("payload_too_large");
    this.name = "PayloadTooLargeError";
  }
}

export async function handleNodeRequest(
  config: ServerConfig,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  try {
    const request = await toWebRequest(req, config.maxRequestBytes);
    const response = await createFetchHandler(config)(request);
    await writeResponse(res, response);
  } catch (error) {
    if (error instanceof PayloadTooLargeError && !res.headersSent) {
      // Answer, then discard (not buffer) whatever is still arriving and close the connection.
      // Destroying the socket at once would reset it, and the client might never see the 413.
      req.resume();
      res.statusCode = 413;
      for (const [key, value] of Object.entries(standardHeaders(config))) res.setHeader(key, value);
      res.setHeader("content-type", "application/json");
      res.setHeader("connection", "close");
      res.end(JSON.stringify({ error: "payload_too_large", maxBytes: config.maxRequestBytes }));
      return;
    }
    if (!res.headersSent) {
      res.statusCode = 500;
      for (const [key, value] of Object.entries(standardHeaders(config))) res.setHeader(key, value);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ error: "internal_error" }));
    } else {
      res.end();
    }
  }
}

export function startHttpServer(config: ServerConfig): ReturnType<typeof createServer> {
  const server = createServer((req, res) => {
    void handleNodeRequest(config, req, res);
  });
  server.listen(config.port, config.host);
  return server;
}

async function toWebRequest(req: IncomingMessage, maxBytes: number): Promise<Request> {
  const host = req.headers.host ?? "localhost";
  const url = new URL(req.url ?? "/", `http://${host}`);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }
  const method = req.method ?? "GET";
  if (method === "GET" || method === "HEAD") {
    return new Request(url, { method, headers });
  }
  const body = await readBody(req, maxBytes);
  return new Request(url, { method, headers, body });
}

/**
 * Reads the body up to maxBytes. Stops as soon as the limit is passed, also without
 * Content-Length (chunked), so a large body is never buffered whole. handleNodeRequest
 * then answers 413 and drops the rest of the body unread.
 */
function readBody(req: IncomingMessage, maxBytes: number): Promise<Buffer | undefined> {
  const declared = Number(req.headers["content-length"] ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) return Promise.reject(new PayloadTooLargeError());
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let seen = 0;
    const cleanup = () => {
      req.off("data", onData);
      req.off("end", onEnd);
      req.off("error", onError);
    };
    const onData = (chunk: Buffer | string) => {
      const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
      seen += buffer.byteLength;
      if (seen > maxBytes) {
        cleanup();
        req.pause();
        reject(new PayloadTooLargeError());
        return;
      }
      chunks.push(buffer);
    };
    const onEnd = () => {
      cleanup();
      resolve(chunks.length > 0 ? Buffer.concat(chunks) : undefined);
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };
    req.on("data", onData);
    req.on("end", onEnd);
    req.on("error", onError);
  });
}

async function writeResponse(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  if (!response.body) {
    res.end();
    return;
  }
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) res.write(Buffer.from(value));
  }
  res.end();
}
