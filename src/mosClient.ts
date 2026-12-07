import type { ServerConfig } from "./config.js";
import type { CallerCredentials } from "./context.js";
import type { EndpointRoute } from "./endpoints.js";
import { redactSecrets } from "./redact.js";
import { isLoopbackHost } from "./config.js";

export interface MosCall {
  route: EndpointRoute;
  /** Absolute URL. When set, `route.path` is ignored and the origin must be platformOrigin. */
  absoluteUrl?: string;
  params?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  credentials?: CallerCredentials;
  /** Health checks are anonymous. Resource calls are not. */
  anonymous?: boolean;
}

export interface MosResponse {
  ok: boolean;
  status: number;
  url: string;
  verified: boolean;
  body: unknown;
  rateLimit: { limit?: string; remaining?: string };
}

export class MosClientError extends Error {
  readonly status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "MosClientError";
    this.status = status;
  }
}

export class MosClient {
  constructor(
    private readonly config: ServerConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async call(input: MosCall, verified = false): Promise<MosResponse> {
    const url = input.absoluteUrl
      ? new URL(input.absoluteUrl)
      : this.buildUrl(input.route.path, input.params ?? {}, input.query ?? {});
    this.assertAllowed(url, Boolean(input.absoluteUrl));

    const headers = new Headers();
    headers.set("accept", "application/json");
    headers.set("user-agent", "mos-systems-mcp/0.1.0");
    if (input.body !== undefined) headers.set("content-type", "application/json");
    if (this.config.companyId) headers.set("x-company-id", this.config.companyId);
    if (this.config.lang) headers.set("x-mos-lang", this.config.lang);

    const apiKey = input.anonymous ? undefined : input.credentials?.apiKey;
    if (!input.anonymous && !apiKey) {
      throw new MosClientError(
        "No MOS API key. Pass Authorization: Bearer <key> or X-MOS-API-Key, or set MOS_API_KEY for stdio.",
        401,
      );
    }
    if (apiKey) this.applyKey(headers, apiKey, input.credentials?.forward ?? "both");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);
    try {
      const response = await this.fetchImpl(url, {
        method: input.route.method,
        headers,
        body: input.body === undefined ? undefined : JSON.stringify(input.body),
        redirect: "manual",
        signal: controller.signal,
      });
      if (response.status >= 300 && response.status < 400) {
        throw new MosClientError(
          `MOS redirected (${response.status}). Redirects are not followed, so the API key stays on the configured host.`,
          response.status,
        );
      }
      const text = await readLimited(response, this.config.maxResponseBytes);
      const body = parseBody(text, response.headers.get("content-type"));
      return {
        ok: response.ok,
        status: response.status,
        url: url.toString(),
        verified,
        body,
        rateLimit: {
          limit: response.headers.get("x-ratelimit-limit") ?? undefined,
          remaining: response.headers.get("x-ratelimit-remaining") ?? undefined,
        },
      };
    } catch (error) {
      if (error instanceof MosClientError) throw error;
      const message = error instanceof Error ? error.message : "MOS request failed";
      const safe = redactSecrets(message, [apiKey]);
      if (error instanceof Error && error.name === "AbortError") {
        throw new MosClientError(`MOS request timed out after ${this.config.requestTimeoutMs}ms.`, 0);
      }
      throw new MosClientError(safe, 0);
    } finally {
      clearTimeout(timer);
    }
  }

  buildUrl(
    template: string,
    params: Record<string, string>,
    query: Record<string, string | number | boolean | undefined>,
  ): URL {
    const path = applyPath(template, params);
    const url = new URL(this.config.apiBaseUrl);
    const prefix = url.pathname.replace(/\/+$/, "");
    url.pathname = `${prefix}${path}`;
    url.search = "";
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === "") continue;
      url.searchParams.set(key, String(value));
    }
    return url;
  }

  private assertAllowed(url: URL, platform: boolean): void {
    if (url.username || url.password) {
      throw new MosClientError("Refusing a MOS URL that contains credentials.");
    }
    const allowed = platform ? this.config.platformOrigin : new URL(this.config.apiBaseUrl).origin;
    if (url.origin !== allowed) {
      throw new MosClientError(`Refusing to call ${url.origin}.`);
    }
    if (url.protocol !== "https:" && !(url.protocol === "http:" && isLoopbackHost(url.hostname))) {
      throw new MosClientError("Refusing a non-https MOS URL.");
    }
  }

  private applyKey(headers: Headers, apiKey: string, forward: CallerCredentials["forward"]): void {
    if (/[\r\n]/.test(apiKey)) throw new MosClientError("API key contains a newline.");
    if (forward === "authorization" || forward === "both") {
      headers.set("authorization", `Bearer ${apiKey}`);
    }
    if (forward === "x-mos-api-key" || forward === "both") {
      headers.set("x-mos-api-key", apiKey);
    }
  }
}

export function applyPath(template: string, params: Record<string, string>): string {
  if (!template.startsWith("/")) {
    throw new MosClientError("Endpoint path must start with /.");
  }
  const path = template.replace(/:([A-Za-z0-9_]+)/g, (_match, key: string) => {
    const value = params[key];
    if (!value?.trim()) throw new MosClientError(`Missing path parameter '${key}'.`);
    assertId(value);
    return encodeURIComponent(value.trim());
  });
  if (path.includes(":")) throw new MosClientError(`Unresolved path template '${template}'.`);
  return path;
}

export function assertId(value: string): void {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 128) throw new MosClientError("Invalid id.");
  if (/[\u0000-\u001f\u007f/\\]/.test(trimmed) || trimmed.includes("..")) {
    throw new MosClientError("Invalid id.");
  }
}

async function readLimited(response: Response, maxBytes: number): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new MosClientError(`MOS response exceeds ${maxBytes} bytes.`, response.status);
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
      throw new MosClientError(`MOS response exceeds ${maxBytes} bytes.`, response.status);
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
  const looksJson =
    (contentType ?? "").includes("json") || trimmed.startsWith("{") || trimmed.startsWith("[");
  if (!looksJson) return trimmed.slice(0, 4000);
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return trimmed.slice(0, 4000);
  }
}
