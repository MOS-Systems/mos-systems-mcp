import type { ServerConfig } from "./config.js";
import { isLoopbackHost } from "./config.js";
import type { CallerCredentials } from "./context.js";
import { redactSecrets } from "./redact.js";

export type HttpMethod = "GET" | "POST" | "DELETE";

export interface MosCall {
  method: HttpMethod;
  /** Path template below the MOS origin, for example /api/v1/public/contacts/{id}. */
  path: string;
  params?: Record<string, string | number>;
  query?: Record<string, string | number | undefined>;
  body?: unknown;
  credentials?: CallerCredentials;
}

export interface MosResponse {
  ok: boolean;
  status: number;
  body: unknown;
  retryAfter?: string;
}

/** Thrown before or instead of an HTTP answer from MOS (no key, bad id, timeout, network). */
export class MosClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MosClientError";
  }
}

export class MissingApiKeyError extends MosClientError {
  constructor() {
    super("missing_api_key");
    this.name = "MissingApiKeyError";
  }
}

export class MosClient {
  constructor(
    private readonly config: ServerConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async call(input: MosCall): Promise<MosResponse> {
    const apiKey = input.credentials?.apiKey;
    if (!apiKey) throw new MissingApiKeyError();
    if (/[\r\n]/.test(apiKey)) throw new MosClientError("API key contains a newline.");

    const url = this.buildUrl(input.path, input.params ?? {}, input.query ?? {});
    const headers = new Headers();
    headers.set("accept", "application/json");
    headers.set("user-agent", "mos-systems-mcp/1.0.0");
    if (input.body !== undefined) headers.set("content-type", "application/json");
    const forward = input.credentials?.forward ?? "authorization";
    if (forward === "authorization" || forward === "both") headers.set("authorization", `Bearer ${apiKey}`);
    if (forward === "x-mos-api-key" || forward === "both") headers.set("x-mos-api-key", apiKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        method: input.method,
        headers,
        body: input.body === undefined ? undefined : JSON.stringify(input.body),
        redirect: "manual",
        signal: controller.signal,
      });
      if (response.status >= 300 && response.status < 400) {
        throw new MosClientError(
          `MOS leitete um (HTTP ${response.status}). Umleitungen werden nicht verfolgt, damit der Key auf dem MOS-Host bleibt. / MOS redirected (HTTP ${response.status}). Redirects are not followed, so the key stays on the MOS host.`,
        );
      }
      const text = await readLimited(response, this.config.maxResponseBytes);
      return {
        ok: response.ok,
        status: response.status,
        body: parseBody(text, response.headers.get("content-type")),
        retryAfter: response.headers.get("retry-after") ?? undefined,
      };
    } catch (error) {
      if (error instanceof MosClientError) throw error;
      if (error instanceof Error && error.name === "AbortError") {
        throw new MosClientError(
          `MOS hat nicht innerhalb von ${this.config.requestTimeoutMs} ms geantwortet. / MOS did not answer within ${this.config.requestTimeoutMs} ms.`,
        );
      }
      const message = error instanceof Error ? error.message : "request failed";
      throw new MosClientError(
        `MOS nicht erreichbar / MOS unreachable: ${redactSecrets(message, [apiKey])}`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  buildUrl(
    template: string,
    params: Record<string, string | number>,
    query: Record<string, string | number | undefined>,
  ): URL {
    const url = new URL(applyPath(template, params), `${this.config.apiOrigin}/`);
    if (url.origin !== new URL(this.config.apiOrigin).origin) {
      throw new MosClientError("Refusing a URL outside the MOS origin.");
    }
    if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost(url.hostname))) {
      throw new MosClientError("Refusing a non-https MOS URL.");
    }
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === "") continue;
      url.searchParams.set(key, String(value));
    }
    return url;
  }
}

export function applyPath(template: string, params: Record<string, string | number>): string {
  if (!template.startsWith("/api/v1/")) throw new MosClientError("Endpoint path must start with /api/v1/.");
  const path = template.replace(/\{([A-Za-z0-9_]+)\}/g, (_match, key: string) => {
    const raw = params[key];
    const value = raw === undefined ? "" : String(raw).trim();
    if (!value) throw new MosClientError(`Missing path parameter '${key}'.`);
    if (value.length > 128 || /[\u0000-\u001f\u007f]/.test(value)) throw new MosClientError("Invalid id.");
    // encodeURIComponent leaves "." and ".." as they are, and the URL parser would resolve them
    // (webhooks/../deliveries became /api/v1/public/deliveries).
    if (value === "." || value === "..") throw new MosClientError("Invalid id.");
    return encodeURIComponent(value);
  });
  if (/[{}]/.test(path)) throw new MosClientError(`Unresolved path template '${template}'.`);
  return path;
}

async function readLimited(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new MosClientError(`MOS-Antwort grösser als ${maxBytes} Bytes. / MOS response exceeds ${maxBytes} bytes.`);
  }
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let seen = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    seen += value.byteLength;
    if (seen > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new MosClientError(`MOS-Antwort grösser als ${maxBytes} Bytes. / MOS response exceeds ${maxBytes} bytes.`);
    }
    chunks.push(value);
  }
  const buffer = new Uint8Array(seen);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(buffer);
}

function parseBody(text: string, contentType: string | null): unknown {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const looksJson = (contentType ?? "").includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  if (!looksJson) return trimmed.slice(0, 4000);
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return trimmed.slice(0, 4000);
  }
}
