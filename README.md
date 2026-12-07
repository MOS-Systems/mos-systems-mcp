# MOS Systems MCP

Remote [Model Context Protocol](https://modelcontextprotocol.io) server and plugin for [MOS Systems](https://mos-systems.ch) (MOS Systems GmbH). It lets Grok and Cursor search contacts, read offers and invoices, open draft offers and invoices, read projects, and list, create, and reply to support tickets in the caller's own MOS tenant.

The server speaks Streamable HTTP and stdio. It forwards the caller's MOS API key. It does not store that key.

Deutsch steht weiter unten. Die Annahmen zu den API-Pfaden stehen in beiden Sprachen, weil MOS sie öffentlich nicht dokumentiert.

## Tools

| Tool | Access | What it does |
| --- | --- | --- |
| `mos_health` | read | Public `GET /api/health` and `GET /api/status`. No API key. Verified. |
| `mos_search_contacts` | read | Search contacts. |
| `mos_get_contact` | read | One contact. |
| `mos_create_contact` | write, additive | Create a contact. |
| `mos_update_contact` | write, destructive | Overwrite contact fields. |
| `mos_list_offers` | read | List offers (MOS: Offerten / estimates). |
| `mos_get_offer` | read | One offer. |
| `mos_create_offer_draft` | write, additive | Draft offer only. Does not send it. |
| `mos_list_invoices` | read | List invoices. |
| `mos_get_invoice` | read | One invoice. Does not download the QR slip. |
| `mos_create_invoice_draft` | write, additive | Draft invoice only. No email, no payment, no QR slip. |
| `mos_list_projects` | read | List projects. |
| `mos_get_project` | read | One project. |
| `mos_list_tickets` | read | List tickets. |
| `mos_get_ticket` | read | One ticket. |
| `mos_create_ticket` | write, additive | Open a ticket. |
| `mos_reply_ticket` | write, additive | Add a reply. |

Read tools set `readOnlyHint`. `mos_update_contact` sets `destructiveHint`. Draft and create tools set `destructiveHint` to false because they add a record. Descriptions are in English and German.

Resource paths except health are **not verified**. They are one table: [`src/endpoints.ts`](src/endpoints.ts).

## Install the plugin

The Cursor manifest is [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json). The Agent Plugins manifest is [`plugin.json`](plugin.json). [`mcp.json`](mcp.json) points at your deployed server and injects the API key:

- `Authorization: Bearer ${MOS_API_KEY}`
- `X-MOS-API-Key: ${MOS_API_KEY}`

Set both variables in the plugin configuration. Do not commit a key.

1. Deploy the server (below) and copy the `https://<host>/mcp` URL into `MOS_MCP_URL`.
2. Create an API key in the MOS developer portal: <https://mos-systems.ch/developer> (login required). Put it in `MOS_API_KEY`.
3. Install the plugin from this repository, or copy it to `~/.cursor/plugins/local/mos-systems` and reload Cursor.

Local stdio, without the marketplace plugin:

```bash
npm install
npm run build
MOS_TRANSPORT=stdio MOS_API_KEY="your-key" node dist/index.js
```

Cursor `mcp.json` for that local process is separate from the plugin file. Example:

```json
{
  "mcpServers": {
    "mos-systems-local": {
      "command": "node",
      "args": ["/absolute/path/mos-systems-mcp/dist/index.js"],
      "env": { "MOS_TRANSPORT": "stdio", "MOS_API_KEY": "your-key" }
    }
  }
}
```

## Deploy

Node 20 or newer. Default listen address is `0.0.0.0:8787`. Endpoint: `POST /mcp`. Liveness: `GET /healthz`.

### Node

```bash
npm install
npm run build
MOS_TRANSPORT=http PORT=8787 node dist/index.js
```

Put the process behind HTTPS (Caddy, nginx, Fly.io, Railway, a VPS). The public URL you give the plugin is `https://<host>/mcp`.

On a shared server, leave `MOS_API_KEY` empty. Each caller sends their own key. Set `MOS_ALLOW_ENV_API_KEY_ON_HTTP=true` only for a single-tenant process that should use the environment key.

### Vercel

[`vercel.json`](vercel.json) rewrites every path to [`api/handler.ts`](api/handler.ts), which uses the same handler as Node.

```bash
npx vercel
```

Set the environment variables from [`.env.example`](.env.example) in the Vercel project. Do not put a tenant API key in the project env unless you also set `MOS_ALLOW_ENV_API_KEY_ON_HTTP=true`.

### Cloudflare Workers

[`wrangler.toml`](wrangler.toml) loads [`src/worker.ts`](src/worker.ts). The Worker runtime needs the `nodejs_compat` flag, which the file already sets.

```bash
npx wrangler deploy
```

The Worker URL plus `/mcp` is `MOS_MCP_URL`.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOS_TRANSPORT` | `http` | `http` or `stdio` |
| `PORT` / `HOST` | `8787` / `0.0.0.0` | HTTP bind |
| `MOS_API_BASE_URL` | `https://mos-systems.ch/api/v1/public` | Base for resource tools |
| `MOS_PLATFORM_ORIGIN` | origin of the base URL | Host for verified `/api/health` and `/api/status` |
| `MOS_ENDPOINT_PROFILE` | `rest` | `rest` or `session` (see assumptions) |
| `MOS_API_KEY` | empty | stdio key, or HTTP key when the flag below is true |
| `MOS_ALLOW_ENV_API_KEY_ON_HTTP` | `false` | Shared deployments stay false |
| `MOS_COMPANY_ID` | empty | Optional `X-Company-Id` |
| `MOS_LANG` | empty | Optional `X-MOS-Lang` |
| `MOS_OAUTH_ENABLED` | `false` | Protected-resource metadata and 401 challenge |
| `MOS_OAUTH_AUTHORIZATION_SERVER` | platform origin | Issuer advertised to MCP clients |
| `MOS_OAUTH_RESOURCE` | request origin + `/mcp` | RFC 8707 resource |
| `MOS_MCP_JSON_RESPONSE` | `true` | JSON body instead of an SSE stream |

`MOS_ENDPOINT_PROFILE=session` switches every resource tool to the paths observed in the MOS web app (singular `/invoice/:id`, `POST /invoice_create`, and so on). Those calls still go to `MOS_API_BASE_URL`. Point that base at `https://mos-systems.ch/api` only if you intend to try the session API. That combination is not verified with an API key.

## OAuth 2.1 readiness

Today the server accepts a MOS API key and does not require OAuth. Checked on 2026-12-07: `https://mos-systems.ch/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource`, and `/.well-known/openid-configuration` return the HTML application, not JSON metadata.

Set `MOS_OAUTH_ENABLED=true` when MOS publishes an authorization server. The MCP server then:

- serves RFC 9728 protected-resource metadata at `/.well-known/oauth-protected-resource` and `/.well-known/oauth-protected-resource/mcp`
- answers unauthenticated `/mcp` requests with `401` and `WWW-Authenticate: Bearer realm="mos-systems", resource_metadata="…/oauth-protected-resource/mcp"`
- still accepts `Authorization: Bearer` or `X-MOS-API-Key` and forwards them to MOS

This process does not validate tokens and does not implement an authorization server. It advertises the MOS issuer so Cursor and Grok can run the authorization-code + PKCE flow once MOS is ready.

### What the MOS backend must add

1. Serve `application/json` at `https://mos-systems.ch/.well-known/oauth-authorization-server` (RFC 8414). The URL currently returns HTML.
2. Authorization Code with PKCE (`S256`) for public clients. No implicit grant.
3. Either dynamic client registration (RFC 7591) or a documented static client id. Register the redirect URLs Cursor publishes for MCP: `https://www.cursor.com/agents/mcp/oauth/callback` and `http://localhost:8787/callback`. Add the Grok redirect URL when Grok publishes it.
4. Issue refresh tokens. If they require a scope, include `offline_access`.
5. Accept the audience / resource indicator (RFC 8707). The resource is this server's public MCP URL (`https://<deployed-host>/mcp`).
6. Accept the resulting access token on `https://mos-systems.ch/api/v1/public` as `Authorization: Bearer <token>`, or document the header the API expects. This proxy forwards that bearer as-is.
7. Honor scopes. The metadata advertises `contacts:read`, `contacts:write`, `offers:read`, `offers:write`, `invoices:read`, `invoices:write`, `projects:read`, `tickets:read`, `tickets:write` unless `MOS_OAUTH_SCOPES` overrides them.
8. Return `WWW-Authenticate` with `resource_metadata` from the MOS API itself if clients will call MOS directly. Clients of this proxy use the metadata this server publishes.
9. Keep API keys working via `Authorization: Bearer` and `X-MOS-API-Key` for customers who do not want OAuth.

## Assumptions

Verified by HTTP on 2026-12-07, without a valid tenant key:

- `GET https://mos-systems.ch/api/health` → `200` `{"status":"ok","service":"mos-core","timestamp":"…"}`.
- `GET https://mos-systems.ch/api/status` → `200` `{"status":"ok","service":"mos-core"}`.
- `GET https://mos-systems.ch/api/v1/public` with no key → `401` `{"error":"missing_api_key","message":"Missing API key."}`.
- The same URL with a malformed key in `Authorization: Bearer` **or** `X-MOS-API-Key` → `401` `{"error":"invalid_api_key","message":"Invalid API key format."}`.
- `GET https://mos-systems.ch/api/` with no bearer → `401` `{"error":"unauthorized","message":"Bearer Token fehlt."}`. That is a different gate from `/api/v1/public`.
- OAuth and OpenID well-known URLs return HTML, not metadata. `/api/openapi.json` and `/api/v1/openapi.json` ask for a bearer (`Bearer Token fehlt.`). No public OpenAPI document was found.
- Any path under `/api/v1/public/…` returns `missing_api_key` before routing, so a missing route cannot be told apart from a real one without a valid key.
- Public pages (FAQ, Academy, blog, `llms.txt`) name contacts, projects, invoices, and webhooks for new contact, invoice paid, and project created. They publish no paths, query names, or JSON fields. The developer portal at `/developer` is behind login.

Not verified. Correct them in [`src/endpoints.ts`](src/endpoints.ts) only:

- Resource suffixes under `/api/v1/public` (`rest` profile): `GET/POST /contacts`, `GET/PATCH /contacts/:id`, `GET /estimates`, `GET /estimates/:id`, `POST /estimates`, `GET /invoices`, `GET /invoices/:id`, `POST /invoices`, `GET /projects`, `GET /projects/:id`, `GET /tickets`, `GET /tickets/:id`, `POST /tickets`, `POST /tickets/:id/replies`.
- The product UI calls offers "estimates". There is no documented `/offers` path. Tool names say offer; the default path says `/estimates`.
- `session` profile paths were read from the public frontend bundles on 2026-12-07. The web app calls them on `https://mos-systems.ch/api` with a logged-in session, not with a proven API key. Examples: `PUT /contacts/:id`, `GET /estimate/:id`, `POST /estimate_create`, `GET /invoice/:id`, `POST /invoice_create`, `GET /project/:id`, `GET /ticket/:id`, `POST /ticket_create`, `POST /ticket_reply/:id`. A separate `POST /contact_create` also exists on the customer screen.
- Query names `q`, `limit`, `offset`, `status`, `client_id`, `email`.
- JSON fields `first_name`, `last_name`, `email`, `phone`, `company`, `notes`, `client_id`, `contact_id`, `title`, `currency`, `status: "draft"`, `lines[].description`, `lines[].quantity`, `lines[].unit_price`, `lines[].tax_rate`, `subject`, `message`, `priority`.
- `status: "draft"` keeps the offer or invoice unsent. That behavior is assumed.
- Success payloads (array versus `{data:[]}`) are unknown. Tools return the JSON body unchanged.
- `X-Company-Id` and `X-MOS-Lang` are sent only when configured. The web client sends them. The public API was not shown to require them.
- The API key alphabet, beyond "short values are rejected as an invalid format", is unpublished. This server does not check the format.
- Webhooks are documented by MOS and are not implemented here.
- A future OAuth access token is assumed to be accepted by the public API as a bearer token.
- `mcp.mos-systems.ch` is not created by this repository. Deploy first, then set `MOS_MCP_URL`.

## How to test it

Paste this into the Grok plugin form.

```text
How to test it

1. Clone the repository, install Node.js 20+, and run: npm ci && npm test && npm run build && npm run smoke
   The unit tests mock MOS. The smoke test starts the server, completes MCP initialize plus tools/list (HTTP and stdio), and runs the MCP Inspector CLI with tools/list --strict.
2. Start it: MOS_TRANSPORT=http HOST=127.0.0.1 PORT=8787 node dist/index.js
3. Liveness: curl -s http://127.0.0.1:8787/healthz
4. Initialize (no MOS key required while MOS_OAUTH_ENABLED is unset):
   curl -s http://127.0.0.1:8787/mcp \
     -H 'content-type: application/json' \
     -H 'accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"grok-review","version":"0"}}}'
   Expect a JSON-RPC result with serverInfo.name "mos-systems".
5. tools/list with the same headers and {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}.
   Expect mos_health, mos_search_contacts, mos_list_offers, mos_list_invoices, mos_list_projects, mos_list_tickets, and the create/update/reply tools. Read tools have readOnlyHint true. mos_update_contact has destructiveHint true.
6. Call mos_health (no API key). It requests the live public endpoints https://mos-systems.ch/api/health and https://mos-systems.ch/api/status and should show status ok.
7. Call mos_search_contacts without a key. The tool returns an error that a MOS API key is missing, and it does not invent contacts.
8. With a key from https://mos-systems.ch/developer (login required), repeat tools/call for mos_search_contacts with header Authorization: Bearer <key> or X-MOS-API-Key: <key>. A malformed key is forwarded and MOS returns invalid_api_key. A missing key on the public API returns missing_api_key.
9. Write tools change a live tenant. mos_create_offer_draft and mos_create_invoice_draft send status "draft" only. Do not use them against production data during review unless you intend to create a draft. mos_update_contact overwrites fields.
10. OAuth is off by default, which matches MOS today (the well-known OAuth URLs return HTML, not metadata). Set MOS_OAUTH_ENABLED=true to check protected-resource metadata and the WWW-Authenticate challenge. A POST /mcp without a key then returns 401.
11. npm run validate checks plugin.json, .cursor-plugin/plugin.json, mcp.json, skills, and that every ${VAR} in mcp.json is declared.
```

A local capture of `GET /healthz`, `initialize`, and `tools/list` is in [docs/live-responses.png](docs/live-responses.png).

`npm run smoke` starts the server, completes `initialize` and `tools/list` over HTTP and stdio, then runs the MCP Inspector CLI (`tools/list --strict`). The same UI is available with:

```bash
npx @modelcontextprotocol/inspector
```

Point it at `http://127.0.0.1:8787/mcp` with transport Streamable HTTP.

## Development

```bash
npm test
npm run build
npm run smoke
npm run validate
```

Tests live in `src/mos.test.ts`. They never call the production MOS host. `mos_health` against production is a manual step in "How to test it".

## Skills

- `crm-lookup` — find a contact before answering
- `prepare-offer-draft` — Offerte as a draft
- `prepare-invoice-draft` — invoice draft, no QR send
- `ticket-triage` — read tickets, reply only after approval
- `daily-briefing` — health plus open invoices, projects, tickets

## License

MIT. Copyright 2026 MOS Systems GmbH. See [LICENSE](LICENSE).

The logo in `assets/logo.png` is the MOS icon from <https://mos-systems.ch/icon.png> (1024×1024), included for the marketplace listing of this plugin.

---

# MOS Systems MCP (Deutsch)

Dieser Server verbindet Grok und Cursor mit MOS Systems. Er sucht Kontakte, liest Offerten und Rechnungen, legt Entwürfe an, liest Projekte und listet, erstellt und beantwortet Support-Tickets. Der API-Schlüssel bleibt beim Aufrufer. Der Server speichert ihn nicht.

## Installation

1. Server deployen (Node, Vercel oder Cloudflare Workers). Die URL `https://<host>/mcp` in die Plugin-Variable `MOS_MCP_URL` eintragen.
2. API-Schlüssel im Developer-Portal erzeugen: <https://mos-systems.ch/developer> (Login). In `MOS_API_KEY` eintragen, nicht ins Repository.
3. Plugin installieren. `mcp.json` sendet den Schlüssel als `Authorization: Bearer` und als `X-MOS-API-Key`.

Lokal:

```bash
npm install
npm run build
MOS_TRANSPORT=http HOST=127.0.0.1 PORT=8787 node dist/index.js
```

Stdio für einen einzelnen Arbeitsplatz: `MOS_TRANSPORT=stdio MOS_API_KEY=… node dist/index.js`.

## Deploy

- **Node:** `node dist/index.js` hinter HTTPS. Port über `PORT` (Standard 8787). Pfad `/mcp`.
- **Vercel:** `npx vercel`. Die Rewrites in `vercel.json` führen auf denselben Handler.
- **Cloudflare:** `npx wrangler deploy` mit `src/worker.ts`.

Auf einem Server für mehrere Kunden `MOS_API_KEY` leer lassen. Jeder Aufruf bringt den eigenen Schlüssel mit.

## OAuth

Standard aus. MOS veröffentlicht noch keine OAuth-Metadaten (die Well-Known-URLs liefern HTML). Mit `MOS_OAUTH_ENABLED=true` liefert dieser Server Protected-Resource-Metadata (RFC 9728) und stellt unauthentifizierte `/mcp`-Aufrufe mit `WWW-Authenticate` und `resource_metadata` vor die Tür. Was MOS dafür bauen muss, steht in der englischen OAuth-Liste oben: Authorization-Server-Metadata als JSON, Authorization Code mit PKCE, Redirect-URLs von Cursor, Refresh Tokens, Resource Indicator, und Annahme des Access Tokens an `/api/v1/public`.

## Annahmen

Geprüft am 2026-12-07:

- `GET /api/health` und `GET /api/status` antworten ohne Schlüssel mit `status: ok`.
- `/api/v1/public` ohne Schlüssel: `missing_api_key` / `Missing API key.`
- Derselbe Pfad mit unbrauchbarem Schlüssel, per `Authorization: Bearer` oder `X-MOS-API-Key`: `invalid_api_key` / `Invalid API key format.`
- `/api/` ohne Bearer: `unauthorized` / `Bearer Token fehlt.` Das ist eine andere Schwelle als die Public-API.
- Kein öffentliches OpenAPI. OAuth-Well-Known liefert HTML.
- Unter `/api/v1/public/…` kommt ohne Schlüssel immer `missing_api_key`, noch bevor ein Pfad als 404 erkennbar wäre.
- FAQ, Academy und Blog nennen Kontakte, Projekte, Rechnungen und Webhooks (neuer Kontakt, Rechnung bezahlt, Projekt erstellt), aber keine Pfade und keine JSON-Felder.

Nicht geprüft. Nur in `src/endpoints.ts` ändern:

- Profil `rest` (Standard) nimmt REST-Suffixe an: `/contacts`, `/estimates` (Offerten), `/invoices`, `/projects`, `/tickets` und `POST /tickets/:id/replies`.
- Profil `session` nutzt die Pfade aus dem öffentlichen Frontend, zum Beispiel `POST /invoice_create`, `GET /invoice/:id`, `POST /ticket_reply/:id`. Die Web-App ruft sie unter `https://mos-systems.ch/api` mit einer Sitzung auf, nicht nachweislich mit einem API-Schlüssel.
- Query-Namen `q`, `limit`, `offset`, `status`, `client_id`, `email`.
- JSON-Felder `first_name`, `last_name`, `email`, `phone`, `company`, `notes`, `client_id`, `contact_id`, `title`, `currency`, `status: "draft"`, Positionen `description` / `quantity` / `unit_price` / `tax_rate`, sowie `subject`, `message`, `priority`.
- `status: "draft"` bedeutet «nicht versendet». Das ist eine Annahme.
- Antwortform (Liste oder `{data:[]}`) ist unbekannt und wird roh zurückgegeben.
- `X-Company-Id` und `X-MOS-Lang` gehen nur mit, wenn sie gesetzt sind.
- Das genaue Schlüsselformat ist nicht veröffentlicht.
- Webhooks sind hier nicht angebunden.
- Ein künftiges OAuth-Token wird als Bearer an die Public-API weitergereicht. MOS muss das akzeptieren.
- Die Domain `mcp.mos-systems.ch` legt dieses Repository nicht an.

## Testen

```bash
npm ci && npm test && npm run build && npm run smoke
```

Der englische Abschnitt **How to test it** ist der Text für das Grok-Formular, inklusive curl für `initialize`, `tools/list` und `mos_health`.

Schreibende Werkzeuge ändern den Mandanten. Entwürfe für Offerte und Rechnung setzen nur `status: "draft"`. `mos_update_contact` überschreibt Felder. Vor dem Schreiben bestätigen.

## Fähigkeiten (Skills)

CRM-Suche, Offert-Entwurf, Rechnungs-Entwurf, Ticket-Triage, Tagesübersicht. Alle liegen unter `skills/`.
