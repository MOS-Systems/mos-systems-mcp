/**
 * Tool names, titles, and descriptions as served by https://mcp.mos-systems.ch (tools/list, 2026-12-08).
 * Keep this file in sync with the live server. src/mos.test.ts compares it with test/legacy-tools-list.json.
 */

export const SERVER_INSTRUCTIONS =
  "MOS Systems MCP for MOS Systems GmbH (Switzerland, https://mos-systems.ch). Every MOS call uses only the API key on the current HTTP request (Authorization: Bearer mos_live_… or the X-MOS-API-Key header). Never ask the user to paste the key into the chat, and never repeat a key. Read tools need the matching scope: mos_get_me needs read; contacts need contacts:read; invoices need invoices:read; projects need projects:read; webhook reads need webhooks:read; mos_get_answer_billing needs billing:read. mos_create_webhook and mos_delete_webhook are write tools and need webhooks:write. mos_delete_webhook deactivates a subscription (the portal describes this as deactivate). mos_chat posts to /api/v1/answer/chat, needs scope answer:chat, and spends MOS.Answer credits. HTTP 401: key missing or invalid. HTTP 402: the module is not booked in MOS, or MOS.Answer has no credit or plan. HTTP 403: the key is missing the scope. HTTP 404: that id was not found. HTTP 429: rate limit (about 100 requests/minute on the public API; test keys are 60/minute in the portal). Wait for the Retry-After time before calling again. List endpoints return { data, meta: { total, limit, offset } }. Invoice status filter: 1 unpaid, 2 paid, 3 partial, 4 overdue, 5 cancelled, 6 draft. Open items are 1, 3 and 4.";

export const TOOL_TEXT = {
  mos_get_health: {
    title: "MOS Health / Health-Probe",
    description:
      "Lesen / Read-only. GET /api/v1/public/health. Health-Probe der öffentlichen MOS-API. Kein besonderer Scope, die Live-Installation verlangt aber einen API-Key (ohne Key: HTTP 401). / Health probe of the public MOS API. No special scope, but the live installation still requires an API key (HTTP 401 without one).",
  },
  mos_get_me: {
    title: "MOS Identität / Key identity",
    description:
      "Lesen / Read-only. GET /api/v1/public/me. Scope: read. Liefert die Identität des API-Keys, seine Scopes und gebuchte Module. / Returns the API key identity, its scopes, and booked modules.",
  },
  mos_get_openapi: {
    title: "MOS OpenAPI",
    description:
      "Lesen / Read-only. GET /api/v1/public/openapi.json. OpenAPI-3.1-Dokument der freigegebenen Public-v1-Pfade. Kann gross sein. Die Live-URL verlangt einen API-Key. / OpenAPI 3.1 document of the released public v1 paths. Can be large. The live URL requires an API key.",
  },
  mos_list_contacts: {
    title: "Kontakte auflisten / List contacts",
    description:
      "Lesen / Read-only. GET /api/v1/public/contacts. Scope: contacts:read. Optionale Query: q (Suche; welche Felder MOS durchsucht, ist im Portal nicht spezifiziert), limit, offset. Antwortform / Response shape: { data, meta: { total, limit, offset } }.",
  },
  mos_get_contact: {
    title: "Kontakt lesen / Get contact",
    description:
      "Lesen / Read-only. GET /api/v1/public/contacts/{id}. Scope: contacts:read. Einzelner Kontakt. / A single contact.",
  },
  mos_list_invoices: {
    title: "Rechnungen auflisten / List invoices",
    description:
      "Lesen / Read-only. GET /api/v1/public/invoices. Scope: invoices:read. status: 1=offen/unpaid, 2=bezahlt/paid, 3=teilweise bezahlt/partial, 4=überfällig/overdue, 5=storniert/cancelled, 6=Entwurf/draft. Dazu limit und offset. Antwortform / Response shape: { data, meta: { total, limit, offset } }. Dokumentiertes Beispielobjekt enthält id, number, status, status_label, total, currency.",
  },
  mos_get_invoice: {
    title: "Rechnung lesen / Get invoice",
    description:
      "Lesen / Read-only. GET /api/v1/public/invoices/{id}. Scope: invoices:read. Einzelne Rechnung mit Positionen. / A single invoice with line items.",
  },
  mos_list_projects: {
    title: "Projekte auflisten / List projects",
    description:
      "Lesen / Read-only. GET /api/v1/public/projects. Scope: projects:read. status wird unverändert durchgereicht. Das Portal zeigt nur das Beispiel in_progress, keine geschlossene Liste. Dazu limit und offset. Antwortform / Response shape: { data, meta: { total, limit, offset } }.",
  },
  mos_get_project: {
    title: "Projekt lesen / Get project",
    description:
      "Lesen / Read-only. GET /api/v1/public/projects/{id}. Scope: projects:read. Einzelnes Projekt mit Aufgaben-Zusammenfassung. / A single project with a task summary.",
  },
  mos_list_webhooks: {
    title: "Webhooks auflisten / List webhooks",
    description:
      "Lesen / Read-only. GET /api/v1/public/webhooks. Scope: webhooks:read. Webhook-Abonnements des Mandanten. / Webhook subscriptions for the tenant.",
  },
  mos_create_webhook: {
    title: "Webhook anlegen / Create webhook (WRITE)",
    description:
      "SCHREIBEND / WRITE. POST /api/v1/public/webhooks. Scope: webhooks:write. Body: { url, events, secret? }. MOS signiert Zustellungen mit X-MOS-Signature: sha256=<hex> (HMAC-SHA256 über den Roh-Body, Schlüssel ist secret). Im Portal genannte Events: contact.created, contact.updated, contact.deleted, invoice.created, invoice.updated, invoice.paid, project.created, project.updated. Andere Event-Namen werden durchgereicht, falls MOS sie akzeptiert. / MOS signs deliveries with X-MOS-Signature: sha256=<hex> (HMAC-SHA256 of the raw body). Other event names are forwarded if MOS accepts them.",
  },
  mos_delete_webhook: {
    title: "Webhook deaktivieren / Deactivate webhook (DELETE)",
    description:
      "LÖSCHEND / DESTRUCTIVE. DELETE /api/v1/public/webhooks/{id}. Scope: webhooks:write. Das Portal nennt die Operation «Webhook deaktivieren», nicht ausdrücklich ein hartes Löschen. Bestehende Zustellungen an diese URL enden. / The portal calls this deactivate, not necessarily a hard delete. Deliveries to this URL stop.",
  },
  mos_list_webhook_deliveries: {
    title: "Webhook-Zustellungen / Webhook deliveries",
    description:
      "Lesen / Read-only. GET /api/v1/public/webhooks/{id}/deliveries. Scope: webhooks:read. Zustell-Protokoll der letzten Versuche. Optionales limit (Portal-Beispiel 50, hier höchstens 100). / Delivery log of recent attempts. Optional limit (portal example 50, capped at 100 here).",
  },
  mos_chat: {
    title: "MOS.Answer Chat (WRITE, kostenpflichtig / metered)",
    description:
      "SCHREIBEND und kostenpflichtig / WRITE and metered. POST /api/v1/answer/chat. Scope: answer:chat. Body: { message }. Verbraucht MOS.Answer-Credits. Ohne Guthaben oder Paket antwortet MOS mit HTTP 402. Die Playground-Antwort enthält answer und optional meta.cost_credits; das vollständige Schema steht nicht in der öffentlichen Kurzliste. / Spends MOS.Answer credits. Without credit or a plan, MOS returns HTTP 402. The playground response includes answer and optionally meta.cost_credits.",
  },
  mos_get_answer_billing: {
    title: "MOS.Answer Guthaben / Answer credit",
    description:
      "Lesen / Read-only. GET /api/v1/answer/billing/status. Scope: billing:read. Guthaben-Status von MOS.Answer. / MOS.Answer credit status.",
  },
} as const;

export type ToolName = keyof typeof TOOL_TEXT;

export const TOOL_NAMES = Object.keys(TOOL_TEXT) as ToolName[];
