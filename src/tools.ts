import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as z from "zod/v4";
import type { ServerConfig } from "./config.js";
import { currentCredentials, type CallerCredentials } from "./context.js";
import { MissingApiKeyError, MosClient, MosClientError, type HttpMethod, type MosResponse } from "./mosClient.js";
import { redactSecrets } from "./redact.js";
import { TOOL_TEXT, type ToolName } from "./toolText.js";

export { TOOL_NAMES } from "./toolText.js";

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true } as const;
const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true } as const;

const DEVELOPER_URL = "https://mos-systems.ch/apps/developer";

/** Same text the live server returns when a request carries no key. */
export const MISSING_KEY_TEXT =
  `Kein MOS-API-Key auf diesem Request. Senden Sie Authorization: Bearer mos_live_… oder den Header X-MOS-API-Key. Schlüssel anlegen: ${DEVELOPER_URL} — zuerst einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto setzen. ` +
  `No MOS API key on this request. Send Authorization: Bearer mos_live_… or the X-MOS-API-Key header. Create a key at ${DEVELOPER_URL} after setting a MOS-PIN under Personal settings → Security & account.`;

/** Documented as HTTPS. `z.string().url()` also accepts javascript:, http: and URLs with credentials. */
export function isHttpsWebhookUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.username === "" && parsed.password === "";
  } catch {
    return false;
  }
}

const id = z
  .union([z.string().min(1), z.number().int().positive()])
  .describe("Ressourcen-ID. Im Portal-Beispiel numerisch. / Resource id. Numeric in the portal example.");
const limit = z
  .number()
  .int()
  .min(1)
  .max(100)
  .optional()
  .describe("Seitengrösse 1–100. Weglassen für den MOS-Standard. / Page size 1–100. Omit for the MOS default.");
const offset = z.number().int().min(0).optional().describe("Versatz, 0-basiert. / Offset, 0-based.");

type Args = Record<string, unknown>;

interface ToolSpec {
  name: ToolName;
  method: HttpMethod;
  path: string;
  annotations: typeof READ | typeof WRITE | typeof DESTRUCTIVE;
  input: Record<string, z.ZodType>;
  pathParams?: string[];
  query?: string[];
  body?: (args: Args) => unknown;
}

export const TOOL_SPECS: ToolSpec[] = [
  { name: "mos_get_health", method: "GET", path: "/api/v1/public/health", annotations: READ, input: {} },
  { name: "mos_get_me", method: "GET", path: "/api/v1/public/me", annotations: READ, input: {} },
  { name: "mos_get_openapi", method: "GET", path: "/api/v1/public/openapi.json", annotations: READ, input: {} },
  {
    name: "mos_list_contacts",
    method: "GET",
    path: "/api/v1/public/contacts",
    annotations: READ,
    input: { q: z.string().max(200).optional().describe("Suchtext / Search text."), limit, offset },
    query: ["q", "limit", "offset"],
  },
  {
    name: "mos_get_contact",
    method: "GET",
    path: "/api/v1/public/contacts/{id}",
    annotations: READ,
    input: { id },
    pathParams: ["id"],
  },
  {
    name: "mos_list_invoices",
    method: "GET",
    path: "/api/v1/public/invoices",
    annotations: READ,
    input: {
      status: z
        .union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6)])
        .optional()
        .describe(
          "1 offen/unpaid, 2 bezahlt/paid, 3 teilweise bezahlt/partial, 4 überfällig/overdue, 5 storniert/cancelled, 6 Entwurf/draft.",
        ),
      limit,
      offset,
    },
    query: ["status", "limit", "offset"],
  },
  {
    name: "mos_get_invoice",
    method: "GET",
    path: "/api/v1/public/invoices/{id}",
    annotations: READ,
    input: { id },
    pathParams: ["id"],
  },
  {
    name: "mos_list_projects",
    method: "GET",
    path: "/api/v1/public/projects",
    annotations: READ,
    input: {
      status: z
        .string()
        .min(1)
        .max(64)
        .optional()
        .describe("Beispiel / Example: in_progress. Weitere Werte werden durchgereicht. / Other values are forwarded."),
      limit,
      offset,
    },
    query: ["status", "limit", "offset"],
  },
  {
    name: "mos_get_project",
    method: "GET",
    path: "/api/v1/public/projects/{id}",
    annotations: READ,
    input: { id },
    pathParams: ["id"],
  },
  { name: "mos_list_webhooks", method: "GET", path: "/api/v1/public/webhooks", annotations: READ, input: {} },
  {
    name: "mos_create_webhook",
    method: "POST",
    path: "/api/v1/public/webhooks",
    annotations: WRITE,
    input: {
      url: z
        .string()
        .url()
        .refine(isHttpsWebhookUrl, {
          message: "HTTPS-URL ohne eingebettete Zugangsdaten. / HTTPS URL without embedded credentials.",
        })
        .describe("HTTPS-Ziel-URL / HTTPS target URL."),
      events: z.array(z.string().min(1).max(80)).min(1).max(50).describe("Event-Namen / Event names."),
      secret: z
        .string()
        .min(1)
        .max(256)
        .optional()
        .describe(
          "Optionales HMAC-Geheimnis. Wird nur an MOS weitergegeben, hier nicht gespeichert. / Optional HMAC secret. Forwarded to MOS only, not stored here.",
        ),
    },
    body: (args) => ({
      url: args.url,
      events: args.events,
      ...(args.secret === undefined ? {} : { secret: args.secret }),
    }),
  },
  {
    name: "mos_delete_webhook",
    method: "DELETE",
    path: "/api/v1/public/webhooks/{id}",
    annotations: DESTRUCTIVE,
    input: { id },
    pathParams: ["id"],
  },
  {
    name: "mos_list_webhook_deliveries",
    method: "GET",
    path: "/api/v1/public/webhooks/{id}/deliveries",
    annotations: READ,
    input: { id, limit },
    pathParams: ["id"],
    query: ["limit"],
  },
  {
    name: "mos_chat",
    method: "POST",
    path: "/api/v1/answer/chat",
    annotations: WRITE,
    input: {
      message: z.string().min(1).max(16000).describe("Frage an MOS.Answer / Question for MOS.Answer."),
    },
    body: (args) => ({ message: args.message }),
  },
  { name: "mos_get_answer_billing", method: "GET", path: "/api/v1/answer/billing/status", annotations: READ, input: {} },
];

/** Request key wins. The env key is only used for stdio, or for HTTP when that is explicitly allowed. */
export function callerFor(config: ServerConfig): CallerCredentials | undefined {
  const fromRequest = currentCredentials();
  if (fromRequest?.apiKey) return fromRequest;
  if (config.apiKey && (config.transport === "stdio" || config.allowEnvApiKeyOnHttp)) {
    return { apiKey: config.apiKey, forward: "authorization" };
  }
  return undefined;
}

export function registerTools(server: McpServer, config: ServerConfig, client: MosClient): void {
  for (const spec of TOOL_SPECS) {
    const text = TOOL_TEXT[spec.name];
    server.registerTool(
      spec.name,
      {
        title: text.title,
        description: text.description,
        inputSchema: spec.input,
        annotations: { title: text.title, ...spec.annotations },
      },
      async (args: Args): Promise<CallToolResult> => {
        const credentials = callerFor(config);
        try {
          const response = await client.call({
            method: spec.method,
            path: spec.path,
            params: pick(args, spec.pathParams) as Record<string, string | number>,
            query: pick(args, spec.query) as Record<string, string | number | undefined>,
            body: spec.body?.(args),
            credentials,
          });
          return toResult(response, secretsFrom(credentials, args));
        } catch (error) {
          return failure(error, secretsFrom(credentials, args));
        }
      },
    );
  }
}

function pick(args: Args, keys: string[] | undefined): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys ?? []) if (args[key] !== undefined) out[key] = args[key];
  return out;
}

export function toResult(response: MosResponse, secrets: Array<string | undefined>): CallToolResult {
  if (response.ok) {
    const body = typeof response.body === "string" ? response.body : JSON.stringify(response.body ?? null, null, 2);
    return { content: [{ type: "text", text: redactSecrets(body, secrets) }] };
  }
  return {
    content: [{ type: "text", text: redactSecrets(httpErrorText(response), secrets) }],
    isError: true,
  };
}

/** Error text in the live format: "HTTP <status>: <DE> <EN> MOS sagte / MOS said: <error>: <message>". */
export function httpErrorText(response: MosResponse): string {
  const status = response.status;
  let text: string;
  switch (status) {
    case 401:
      text =
        `HTTP 401: Der MOS-API-Key fehlt oder ist ungültig. Neuen Schlüssel anlegen: ${DEVELOPER_URL} (vorher MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto). ` +
        `HTTP 401: The MOS API key is missing or invalid. Create a new key at ${DEVELOPER_URL} (set a MOS-PIN under Personal settings → Security & account first).`;
      break;
    case 402:
      text =
        "HTTP 402: Das Modul ist in MOS nicht gebucht, oder MOS.Answer hat kein Guthaben oder Paket. " +
        "HTTP 402: The module is not booked in MOS, or MOS.Answer has no credit or plan.";
      break;
    case 403:
      text =
        "HTTP 403: Dem API-Key fehlt der nötige Scope. Scope im Entwicklerportal ergänzen. " +
        "HTTP 403: The API key is missing the required scope. Add it in the developer portal.";
      break;
    case 404:
      text = "HTTP 404: Diese ID wurde nicht gefunden. HTTP 404: That id was not found.";
      break;
    case 429: {
      const wait = response.retryAfter ? ` Retry-After: ${response.retryAfter}.` : "";
      text =
        `HTTP 429: Rate-Limit erreicht. Vor dem nächsten Aufruf die Retry-After-Zeit abwarten. ` +
        `HTTP 429: Rate limit reached. Wait for the Retry-After time before calling again.${wait}`;
      break;
    }
    default:
      text = `HTTP ${status}: MOS hat die Anfrage abgelehnt. HTTP ${status}: MOS rejected the request.`;
  }
  const said = mosSaid(response.body);
  return said ? `${text} MOS sagte / MOS said: ${said}` : text;
}

function mosSaid(body: unknown): string | undefined {
  if (body && typeof body === "object" && !Array.isArray(body)) {
    const record = body as Record<string, unknown>;
    const parts = [record.error, record.message].filter(
      (value): value is string => typeof value === "string" && value.length > 0,
    );
    if (parts.length) return parts.join(": ").slice(0, 500);
  }
  if (typeof body === "string" && body) return body.slice(0, 300);
  return undefined;
}

function secretsFrom(credentials: CallerCredentials | undefined, args: Args): Array<string | undefined> {
  return [credentials?.apiKey, typeof args.secret === "string" ? args.secret : undefined];
}

function failure(error: unknown, secrets: Array<string | undefined>): CallToolResult {
  if (error instanceof MissingApiKeyError) {
    return { content: [{ type: "text", text: MISSING_KEY_TEXT }], isError: true };
  }
  const message = error instanceof MosClientError || error instanceof Error ? error.message : "MOS request failed";
  return { content: [{ type: "text", text: redactSecrets(message, secrets) }], isError: true };
}
