/**
 * Single map of MOS routes.
 *
 * Change a path here and every tool follows. Do not scatter URLs through tool handlers.
 *
 * `verified` is true only for calls this repository made against the live site
 * on 2026-12-07. Every resource route is an assumption. See README.
 *
 * Profiles:
 * - rest (default): a consistent public REST shape under MOS_API_BASE_URL
 *   (default https://mos-systems.ch/api/v1/public). The suffixes are NOT confirmed.
 * - session: paths observed in the public frontend bundles of mos-systems.ch.
 *   The web app calls them on https://mos-systems.ch/api with a logged-in bearer
 *   token. They are NOT confirmed to accept an API key. To try them, set
 *   MOS_ENDPOINT_PROFILE=session and, if you mean the session host, also set
 *   MOS_API_BASE_URL=https://mos-systems.ch/api.
 */

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT";

export interface EndpointRoute {
  method: HttpMethod;
  /** Path template. `:id` is encoded as one path segment. */
  path: string;
}

export interface EndpointEntry {
  id: string;
  tool: string;
  verified: false;
  /** What was actually observed, and what this row assumes. */
  assumption: string;
  rest: EndpointRoute;
  session: EndpointRoute;
}

export const PLATFORM_ROUTES = {
  health: {
    method: "GET" as const,
    path: "/api/health",
    verified: true as const,
    evidence:
      "GET https://mos-systems.ch/api/health returned 200 {status,service,timestamp} on 2026-12-07 without an API key.",
  },
  status: {
    method: "GET" as const,
    path: "/api/status",
    verified: true as const,
    evidence:
      "GET https://mos-systems.ch/api/status returned 200 {status,service:mos-core} on 2026-12-07 without an API key.",
  },
};

export const ENDPOINTS = {
  searchContacts: entry(
    "searchContacts",
    "mos_search_contacts",
    "List/search is assumed at GET /contacts. The web app calls GET /api/contacts.",
    { method: "GET", path: "/contacts" },
    { method: "GET", path: "/contacts" },
  ),
  getContact: entry(
    "getContact",
    "mos_get_contact",
    "Read is assumed at GET /contacts/:id. The web app calls GET /api/contacts/:id.",
    { method: "GET", path: "/contacts/:id" },
    { method: "GET", path: "/contacts/:id" },
  ),
  createContact: entry(
    "createContact",
    "mos_create_contact",
    "Create is assumed at POST /contacts. The contacts UI posts to /api/contacts. A separate POST /api/contact_create also exists in the customer screen. JSON field names are assumed.",
    { method: "POST", path: "/contacts" },
    { method: "POST", path: "/contacts" },
  ),
  updateContact: entry(
    "updateContact",
    "mos_update_contact",
    "Update is assumed as PATCH /contacts/:id. The contacts UI uses PUT /api/contacts/:id. The customer screen also PATCHes /api/contact/:id (singular).",
    { method: "PATCH", path: "/contacts/:id" },
    { method: "PUT", path: "/contacts/:id" },
  ),
  listOffers: entry(
    "listOffers",
    "mos_list_offers",
    "Offers are Offerten. The web app lists GET /api/estimates. Public REST suffix /estimates is assumed. There is no published /offers path.",
    { method: "GET", path: "/estimates" },
    { method: "GET", path: "/estimates" },
  ),
  getOffer: entry(
    "getOffer",
    "mos_get_offer",
    "REST assumes GET /estimates/:id. The web app reads GET /api/estimate/:id (singular).",
    { method: "GET", path: "/estimates/:id" },
    { method: "GET", path: "/estimate/:id" },
  ),
  createOfferDraft: entry(
    "createOfferDraft",
    "mos_create_offer_draft",
    "REST assumes POST /estimates with status=draft. The web app posts /api/estimate_create. Body fields and the draft status value are assumed. This tool does not send the offer.",
    { method: "POST", path: "/estimates" },
    { method: "POST", path: "/estimate_create" },
  ),
  listInvoices: entry(
    "listInvoices",
    "mos_list_invoices",
    "REST assumes GET /invoices. The web app calls GET /api/invoices. QR-bill rendering is done by MOS, not by this server.",
    { method: "GET", path: "/invoices" },
    { method: "GET", path: "/invoices" },
  ),
  getInvoice: entry(
    "getInvoice",
    "mos_get_invoice",
    "REST assumes GET /invoices/:id. The web app reads GET /api/invoice/:id (singular).",
    { method: "GET", path: "/invoices/:id" },
    { method: "GET", path: "/invoice/:id" },
  ),
  createInvoiceDraft: entry(
    "createInvoiceDraft",
    "mos_create_invoice_draft",
    "REST assumes POST /invoices with status=draft. The web app posts /api/invoice_create. Sending, payment, and the Swiss QR slip are not called.",
    { method: "POST", path: "/invoices" },
    { method: "POST", path: "/invoice_create" },
  ),
  listProjects: entry(
    "listProjects",
    "mos_list_projects",
    "REST assumes GET /projects. The web app calls GET /api/projects.",
    { method: "GET", path: "/projects" },
    { method: "GET", path: "/projects" },
  ),
  getProject: entry(
    "getProject",
    "mos_get_project",
    "REST assumes GET /projects/:id. The web app reads GET /api/project/:id (singular).",
    { method: "GET", path: "/projects/:id" },
    { method: "GET", path: "/project/:id" },
  ),
  listTickets: entry(
    "listTickets",
    "mos_list_tickets",
    "REST assumes GET /tickets. The web app calls GET /api/tickets. FAQ documents a ticket module; it does not document this path.",
    { method: "GET", path: "/tickets" },
    { method: "GET", path: "/tickets" },
  ),
  getTicket: entry(
    "getTicket",
    "mos_get_ticket",
    "REST assumes GET /tickets/:id. The web app reads GET /api/ticket/:id (singular).",
    { method: "GET", path: "/tickets/:id" },
    { method: "GET", path: "/ticket/:id" },
  ),
  createTicket: entry(
    "createTicket",
    "mos_create_ticket",
    "REST assumes POST /tickets. The web app posts /api/ticket_create. Field names subject/message/priority are assumed.",
    { method: "POST", path: "/tickets" },
    { method: "POST", path: "/ticket_create" },
  ),
  replyTicket: entry(
    "replyTicket",
    "mos_reply_ticket",
    "REST assumes POST /tickets/:id/replies with {message}. The web app posts /api/ticket_reply/:id. The body field name is assumed.",
    { method: "POST", path: "/tickets/:id/replies" },
    { method: "POST", path: "/ticket_reply/:id" },
  ),
} as const satisfies Record<string, EndpointEntry>;

export type EndpointId = keyof typeof ENDPOINTS;

export function routeFor(id: EndpointId, profile: "rest" | "session"): EndpointRoute {
  return ENDPOINTS[id][profile];
}

function entry(
  id: string,
  tool: string,
  assumption: string,
  rest: EndpointRoute,
  session: EndpointRoute,
): EndpointEntry {
  return { id, tool, verified: false, assumption, rest, session };
}
