import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as z from "zod";
import type { ServerConfig } from "./config.js";
import { currentCredentials, type CallerCredentials } from "./context.js";
import { ENDPOINTS, PLATFORM_ROUTES, routeFor, type EndpointId } from "./endpoints.js";
import { MosClient, MosClientError, type MosResponse } from "./mosClient.js";
import { redactSecrets } from "./redact.js";

const READ = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const ADD = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: true,
} as const;

const OVERWRITE = {
  readOnlyHint: false,
  destructiveHint: true,
  idempotentHint: true,
  openWorldHint: true,
} as const;

const page = {
  q: z.string().min(1).max(200).optional().describe("Search text. Query name `q` is assumed."),
  limit: z.number().int().min(1).max(200).optional().describe("Page size. Query name `limit` is assumed."),
  offset: z.number().int().min(0).optional().describe("Offset. Query name `offset` is assumed."),
};

const lineSchema = z
  .object({
    description: z.string().min(1).max(500),
    quantity: z.number().positive().max(1_000_000).optional(),
    unit_price: z.number().finite(),
    tax_rate: z
      .number()
      .min(0)
      .max(100)
      .optional()
      .describe("VAT percent, for example 8.1. Field name `tax_rate` is assumed."),
  })
  .strict();

export const TOOL_NAMES = [
  "mos_health",
  "mos_search_contacts",
  "mos_get_contact",
  "mos_create_contact",
  "mos_update_contact",
  "mos_list_offers",
  "mos_get_offer",
  "mos_create_offer_draft",
  "mos_list_invoices",
  "mos_get_invoice",
  "mos_create_invoice_draft",
  "mos_list_projects",
  "mos_get_project",
  "mos_list_tickets",
  "mos_get_ticket",
  "mos_create_ticket",
  "mos_reply_ticket",
] as const;

export function registerTools(server: McpServer, config: ServerConfig, client: MosClient): void {
  const creds = (): CallerCredentials | undefined =>
    currentCredentials(
      config.apiKey && (config.transport === "stdio" || config.allowEnvApiKeyOnHttp)
        ? { apiKey: config.apiKey, forward: "both" }
        : undefined,
    );

    const callEndpoint = async (
    id: EndpointId,
    options: {
      params?: Record<string, string>;
      query?: Record<string, string | number | boolean | undefined>;
      body?: unknown;
    },
  ): Promise<CallToolResult> => {
    const entry = ENDPOINTS[id];
    const route = routeFor(id, config.endpointProfile);
    const credentials = creds();
    try {
      const result = await client.call({
        route,
        params: options.params,
        query: options.query,
        body: options.body,
        credentials,
      });
      return toolResult(
        result,
        {
          tool: entry.tool,
          profile: config.endpointProfile,
          verified: entry.verified,
          assumption: entry.assumption,
          method: route.method,
          path: route.path,
        },
        credentials?.apiKey,
      );
    } catch (error) {
      return failure(error, entry.assumption, credentials?.apiKey);
    }
  };

  server.registerTool(
    "mos_health",
    {
      title: "MOS health",
      description:
        "EN: Check the public MOS platform health endpoints. No API key is required. DE: Öffentliche MOS-Health-Endpunkte prüfen. Kein API-Schlüssel nötig. READ-ONLY. Verified paths: GET /api/health and GET /api/status on the platform origin.",
      inputSchema: {},
      annotations: READ,
    },
    async () => {
      try {
        const healthUrl = new URL(PLATFORM_ROUTES.health.path, `${config.platformOrigin}/`).toString();
        const statusUrl = new URL(PLATFORM_ROUTES.status.path, `${config.platformOrigin}/`).toString();
        const [health, status] = await Promise.all([
          client.call(
            { route: { method: "GET", path: PLATFORM_ROUTES.health.path }, absoluteUrl: healthUrl, anonymous: true },
            true,
          ),
          client.call(
            { route: { method: "GET", path: PLATFORM_ROUTES.status.path }, absoluteUrl: statusUrl, anonymous: true },
            true,
          ),
        ]);
        return ok({
          tool: "mos_health",
          verified: true,
          platformOrigin: config.platformOrigin,
          endpointProfile: config.endpointProfile,
          apiBaseUrl: config.apiBaseUrl,
          oauthEnabled: config.oauth.enabled,
          health,
          status,
        });
      } catch (error) {
        return failure(error, PLATFORM_ROUTES.health.evidence);
      }
    },
  );

  server.registerTool(
    "mos_search_contacts",
    {
      title: "Search contacts",
      description:
        "EN: Search contacts in the caller's MOS tenant. DE: Kontakte im MOS-Mandanten des Aufrufers suchen. READ-ONLY. The path is an unverified assumption; see src/endpoints.ts.",
      inputSchema: {
        ...page,
        email: z.string().email().optional().describe("Filter. Query name `email` is assumed."),
      },
      annotations: READ,
    },
    async (args) => callEndpoint("searchContacts", { query: args }),
  );

  server.registerTool(
    "mos_get_contact",
    {
      title: "Get contact",
      description:
        "EN: Fetch one contact by id. DE: Einen Kontakt anhand der Id lesen. READ-ONLY. Path is an unverified assumption.",
      inputSchema: { id: z.string().min(1).max(128) },
      annotations: READ,
    },
    async ({ id }) => callEndpoint("getContact", { params: { id } }),
  );

  server.registerTool(
    "mos_create_contact",
    {
      title: "Create contact",
      description:
        "EN: WRITE. Create a contact in the caller's live MOS tenant. DE: SCHREIBEND. Legt einen Kontakt im produktiven MOS-Mandanten an. Confirm with the user first. Field names are assumed. Not a delete.",
      inputSchema: contactFields(),
      annotations: ADD,
    },
    async (args) => {
      if (!args.first_name && !args.last_name && !args.company && !args.email) {
        return failure(new MosClientError("Provide first_name, last_name, company, or email."), ENDPOINTS.createContact.assumption);
      }
      return callEndpoint("createContact", { body: dropEmpty(args) });
    },
  );

  server.registerTool(
    "mos_update_contact",
    {
      title: "Update contact",
      description:
        "EN: WRITE. Overwrite fields on an existing contact. DE: SCHREIBEND. Überschreibt Felder eines bestehenden Kontakts. destructiveHint=true. Confirm with the user first. PATCH is assumed; the web app uses PUT.",
      inputSchema: { id: z.string().min(1).max(128), ...contactFields() },
      annotations: OVERWRITE,
    },
    async ({ id, ...rest }) => callEndpoint("updateContact", { params: { id }, body: dropEmpty(rest) }),
  );

  server.registerTool(
    "mos_list_offers",
    {
      title: "List offers",
      description:
        "EN: List offers (Offerten / estimates). DE: Offerten auflisten. READ-ONLY. MOS calls these estimates. Path is an unverified assumption.",
      inputSchema: { ...page, status: z.string().max(40).optional(), client_id: z.string().max(128).optional() },
      annotations: READ,
    },
    async (args) => callEndpoint("listOffers", { query: args }),
  );

  server.registerTool(
    "mos_get_offer",
    {
      title: "Get offer",
      description:
        "EN: Fetch one offer (Offerte / estimate). DE: Eine Offerte lesen. READ-ONLY. Path is an unverified assumption.",
      inputSchema: { id: z.string().min(1).max(128) },
      annotations: READ,
    },
    async ({ id }) => callEndpoint("getOffer", { params: { id } }),
  );

  server.registerTool(
    "mos_create_offer_draft",
    {
      title: "Create offer draft",
      description:
        "EN: WRITE. Create a draft offer only. Does not send it and does not convert it to an invoice. DE: SCHREIBEND. Legt nur eine Offert-Entwurf an, versendet sie nicht. status=draft is assumed. Confirm with the user first.",
      inputSchema: draftFields("Offer title. Field name `title` is assumed."),
      annotations: ADD,
    },
    async (args) => callEndpoint("createOfferDraft", { body: draftBody(args) }),
  );

  server.registerTool(
    "mos_list_invoices",
    {
      title: "List invoices",
      description:
        "EN: List invoices, including Swiss QR-bill invoices stored in MOS. DE: Rechnungen auflisten (QR-Rechnung liegt in MOS). READ-ONLY. Path is an unverified assumption.",
      inputSchema: { ...page, status: z.string().max(40).optional(), client_id: z.string().max(128).optional() },
      annotations: READ,
    },
    async (args) => callEndpoint("listInvoices", { query: args }),
  );

  server.registerTool(
    "mos_get_invoice",
    {
      title: "Get invoice",
      description:
        "EN: Fetch one invoice. DE: Eine Rechnung lesen. READ-ONLY. Does not download the PDF or QR slip. Path is an unverified assumption.",
      inputSchema: { id: z.string().min(1).max(128) },
      annotations: READ,
    },
    async ({ id }) => callEndpoint("getInvoice", { params: { id } }),
  );

  server.registerTool(
    "mos_create_invoice_draft",
    {
      title: "Create invoice draft",
      description:
        "EN: WRITE. Create a draft invoice only. Does not send email, record payment, or issue the Swiss QR slip. DE: SCHREIBEND. Legt nur eine Rechnungs-Entwurf an. Kein Versand, keine Zahlung, kein QR-Zahlschein. Confirm with the user first.",
      inputSchema: draftFields("Invoice title. Field name `title` is assumed."),
      annotations: ADD,
    },
    async (args) => callEndpoint("createInvoiceDraft", { body: draftBody(args) }),
  );

  server.registerTool(
    "mos_list_projects",
    {
      title: "List projects",
      description:
        "EN: List projects. DE: Projekte auflisten. READ-ONLY. Path is an unverified assumption.",
      inputSchema: { ...page, status: z.string().max(40).optional(), client_id: z.string().max(128).optional() },
      annotations: READ,
    },
    async (args) => callEndpoint("listProjects", { query: args }),
  );

  server.registerTool(
    "mos_get_project",
    {
      title: "Get project",
      description:
        "EN: Fetch one project. DE: Ein Projekt lesen. READ-ONLY. Path is an unverified assumption.",
      inputSchema: { id: z.string().min(1).max(128) },
      annotations: READ,
    },
    async ({ id }) => callEndpoint("getProject", { params: { id } }),
  );

  server.registerTool(
    "mos_list_tickets",
    {
      title: "List tickets",
      description:
        "EN: List support tickets. DE: Support-Tickets auflisten. READ-ONLY. Path is an unverified assumption. FAQ documents tickets; it does not document the route.",
      inputSchema: { ...page, status: z.string().max(40).optional(), client_id: z.string().max(128).optional() },
      annotations: READ,
    },
    async (args) => callEndpoint("listTickets", { query: args }),
  );

  server.registerTool(
    "mos_get_ticket",
    {
      title: "Get ticket",
      description:
        "EN: Fetch one support ticket. DE: Ein Ticket lesen. READ-ONLY. Path is an unverified assumption.",
      inputSchema: { id: z.string().min(1).max(128) },
      annotations: READ,
    },
    async ({ id }) => callEndpoint("getTicket", { params: { id } }),
  );

  server.registerTool(
    "mos_create_ticket",
    {
      title: "Create ticket",
      description:
        "EN: WRITE. Open a support ticket in the caller's MOS tenant. DE: SCHREIBEND. Eröffnet ein Support-Ticket. Confirm with the user first. Field names are assumed.",
      inputSchema: {
        subject: z.string().min(1).max(200),
        message: z.string().min(1).max(8000),
        client_id: z.string().max(128).optional(),
        contact_id: z.string().max(128).optional(),
        priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
      },
      annotations: ADD,
    },
    async (args) => callEndpoint("createTicket", { body: dropEmpty(args) }),
  );

  server.registerTool(
    "mos_reply_ticket",
    {
      title: "Reply to ticket",
      description:
        "EN: WRITE. Add a reply to an existing ticket. Does not delete the ticket. DE: SCHREIBEND. Antwort zu einem Ticket hinzufügen. Bestätigen Sie vorher mit der Nutzerin oder dem Nutzer. Body field `message` is assumed.",
      inputSchema: {
        id: z.string().min(1).max(128),
        message: z.string().min(1).max(8000),
      },
      annotations: ADD,
    },
    async ({ id, message }) => callEndpoint("replyTicket", { params: { id }, body: { message } }),
  );
}

function contactFields() {
  const text = (max: number) => z.string().min(1).max(max).optional();
  return {
    first_name: text(120).describe("Assumed JSON field `first_name`."),
    last_name: text(120).describe("Assumed JSON field `last_name`."),
    email: z.string().email().optional(),
    phone: z.string().min(1).max(40).optional().describe("Assumed JSON field `phone`."),
    company: z.string().min(1).max(200).optional().describe("Assumed JSON field `company`."),
    notes: z.string().min(1).max(4000).optional().describe("Assumed JSON field `notes`."),
  };
}

function draftFields(titleDescription: string) {
  return {
    title: z.string().min(1).max(200).describe(titleDescription),
    client_id: z.string().min(1).max(128).optional().describe("Assumed JSON field `client_id`."),
    contact_id: z.string().min(1).max(128).optional().describe("Assumed JSON field `contact_id`."),
    currency: z.string().regex(/^[A-Z]{3}$/).optional().describe("ISO currency. Default CHF is applied by this server."),
    lines: z.array(lineSchema).min(1).max(100),
  };
}

function draftBody(args: {
  title: string;
  client_id?: string;
  contact_id?: string;
  currency?: string;
  lines: Array<{ description: string; quantity?: number; unit_price: number; tax_rate?: number }>;
}): Record<string, unknown> {
  return dropEmpty({
    status: "draft",
    title: args.title,
    client_id: args.client_id,
    contact_id: args.contact_id,
    currency: args.currency ?? "CHF",
    lines: args.lines.map((line) => ({
      description: line.description,
      quantity: line.quantity ?? 1,
      unit_price: line.unit_price,
      ...(line.tax_rate === undefined ? {} : { tax_rate: line.tax_rate }),
    })),
  });
}

function dropEmpty(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));
}

function ok(payload: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
}

function toolResult(
  result: MosResponse,
  meta: { tool: string; profile: string; verified: boolean; assumption: string; method: string; path: string },
  apiKey?: string,
): CallToolResult {
  const payload = {
    tool: meta.tool,
    verified: meta.verified,
    assumption: meta.assumption,
    request: { method: meta.method, path: meta.path, profile: meta.profile },
    response: result,
  };
  return {
    isError: !result.ok,
    content: [{ type: "text", text: redactSecrets(JSON.stringify(payload, null, 2), [apiKey]) }],
  };
}

function failure(error: unknown, assumption: string, apiKey?: string): CallToolResult {
  const message = error instanceof Error ? error.message : "MOS call failed";
  const status = error instanceof MosClientError ? error.status : 0;
  const text = redactSecrets(
    JSON.stringify({ error: message, status, assumption, verified: false }, null, 2),
    [apiKey],
  );
  return { isError: true, content: [{ type: "text", text }] };
}
