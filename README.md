# MOS Systems MCP

**Your Swiss business software, now in your AI assistant.**

MOS Systems brings CRM, quotes, invoices, projects and support together on one platform. This MCP server lets AI assistants such as Grok, Cursor and Claude Code work with your MOS data: look up customers, check invoices and their payment status, follow project progress, manage webhooks, and ask MOS.Answer questions about your business. Customers, invoices and projects are read-only here. Creating or deactivating a webhook happens only with your approval, and questions to MOS.Answer use your MOS.Answer credit. You connect with your own MOS API key, so every user only sees their own company's data.

- MCP endpoint: `https://mcp.mos-systems.ch/mcp` (Streamable HTTP)
- Health: `https://mcp.mos-systems.ch/health`
- Repository: <https://github.com/MOS-Systems/mos-systems-mcp>
- Website: <https://mos-systems.ch>
- Contact: support@mos-systems.ch
- License: MIT

Do not paste the API key into the chat. Do not delete records. `mos_chat` spends MOS.Answer credit.

## Auf Deutsch

**Ihre Schweizer Business-Software, direkt im KI-Assistenten.**

MOS Systems vereint CRM, Offerten, Rechnungen, Projekte und Support auf einer Plattform. Mit diesem MCP-Server arbeiten KI-Assistenten wie Grok, Cursor und Claude Code mit Ihren MOS-Daten: Kunden nachschlagen, Rechnungen und ihren Zahlungsstand prüfen, den Projektstand verfolgen, Webhooks verwalten und MOS.Answer Fragen zu Ihrem Geschäft stellen. Kunden, Rechnungen und Projekte werden hier nur gelesen. Einen Webhook anlegen oder deaktivieren geschieht nur mit Ihrer Freigabe, und Fragen an MOS.Answer verbrauchen Ihr MOS.Answer-Guthaben. Die Verbindung läuft über Ihren eigenen MOS-API-Schlüssel, so sieht jeder nur die Daten seiner eigenen Firma.

Einrichten und Sicherheitsregeln: [MOS mit KI nutzen](#mos-mit-ki-nutzen). Deutsche Kurzfassung der Technik: [Deutsch](#deutsch).

## Requirements

1. A MOS company account with the **MOS.API** module. Under the MOS terms, tenant data over the API and this server is part of that module. Book it in the MOS Store before you create a key.
2. A MOS API key from the **Developer Portal** of your own MOS account: <https://mos-systems.ch/apps/developer> (login required; set a MOS-PIN first under Personal settings → Security & account). Keys look like `mos_live_…`. Give the key only the scopes you need, for example `read`, `contacts:read`, `invoices:read`, `projects:read`.
3. An MCP client that speaks Streamable HTTP and can send a request header (see [Connect](#connect)).

Without a key only `initialize` and `tools/list` work; every tool call returns an error that explains how to create a key.

## Tools

The hosted server `https://mcp.mos-systems.ch/mcp` serves **15 tools today**. This repository adds `mos_where_is`, the resource `mos://map` and five prompts; they go live with the next deploy. The table lists every tool in [`src/tools.ts`](src/tools.ts) and [`src/map.ts`](src/map.ts).

| Tool | Purpose | Scope | Access | Live today |
| --- | --- | --- | --- | --- |
| `mos_get_health` | Health probe of the public MOS API (`GET /api/v1/public/health`) | none, but a key is required | read | yes |
| `mos_get_me` | Identity of the API key, its scopes and booked modules (`GET /api/v1/public/me`) | `read` | read | yes |
| `mos_get_openapi` | OpenAPI 3.1 document of the public v1 paths (`GET /api/v1/public/openapi.json`) | none, but a key is required | read | yes |
| `mos_list_contacts` | List contacts, optional search `q`, `limit`, `offset` (`GET /api/v1/public/contacts`) | `contacts:read` | read | yes |
| `mos_get_contact` | One contact (`GET /api/v1/public/contacts/{id}`) | `contacts:read` | read | yes |
| `mos_list_invoices` | List invoices, optional `status`, `limit`, `offset` (`GET /api/v1/public/invoices`) | `invoices:read` | read | yes ¹ |
| `mos_get_invoice` | One invoice with line items (`GET /api/v1/public/invoices/{id}`) | `invoices:read` | read | yes |
| `mos_list_projects` | List projects, optional `status`, `limit`, `offset` (`GET /api/v1/public/projects`) | `projects:read` | read | yes |
| `mos_get_project` | One project with a task summary (`GET /api/v1/public/projects/{id}`) | `projects:read` | read | yes |
| `mos_list_webhooks` | Webhook subscriptions of the company (`GET /api/v1/public/webhooks`) | `webhooks:read` | read | yes |
| `mos_create_webhook` | Create a webhook subscription (`POST /api/v1/public/webhooks`) | `webhooks:write` | **write** | yes |
| `mos_delete_webhook` | Deactivate a webhook subscription (`DELETE /api/v1/public/webhooks/{id}`) | `webhooks:write` | **write, destructive** | yes |
| `mos_list_webhook_deliveries` | Delivery log of a webhook (`GET /api/v1/public/webhooks/{id}/deliveries`) | `webhooks:read` | read | yes |
| `mos_chat` | Ask MOS.Answer (`POST /api/v1/answer/chat`); spends credit | `answer:chat` | **write, paid** | yes |
| `mos_get_answer_billing` | MOS.Answer credit status (`GET /api/v1/answer/billing/status`) | `billing:read` | read | yes |
| `mos_where_is` | Where a task lives in MOS: module, menu, URL, tool, approval level (bundled map, no MOS call) | none, no key needed | read | **next deploy** |

¹ Invoice status filter: `1` unpaid, `2` paid, `3` partial, `4` overdue, `5` cancelled, `6` draft (same values as the MOS REST API). The hosted server still labels `4` as cancelled and accepts only `1`–`4`; this is fixed in this repository and goes live with the next deploy ([`test/pending-deploy.json`](test/pending-deploy.json)).

Read tools set `readOnlyHint: true`. `mos_create_webhook` and `mos_chat` are writes (`readOnlyHint: false`). `mos_delete_webhook` sets `destructiveHint: true`; MOS deactivates the subscription. Tool descriptions are in German and English.

List endpoints return `{ data, meta: { total, limit, offset } }`. The public API allows about 100 requests per minute (test keys 60 per minute).

`mos_where_is` knows where things are, not whether a module is booked; it answers «Gebucht: unbekannt». `mos_get_me` shows the booked modules. The live map endpoint `GET /api/v1/public/ai/map` does not exist in MOS yet; the switch `MOS_LIVE_MAP` stays off until it does.

## Connect

Every client uses the same endpoint, `https://mcp.mos-systems.ch/mcp` (Streamable HTTP, stateless), and sends the key on every request as one of these headers:

- `Authorization: Bearer mos_live_…`
- `X-MOS-API-Key: mos_live_…`

The server forwards the header to MOS and does not store it. There is no OAuth: clients that can only connect with OAuth, or without any authentication, cannot use the tools. Whether the web connectors of claude.ai, ChatGPT or grok.com can send a custom header has not been tested; they are not covered here.

### Grok and Cursor plugin

The plugin manifests are [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json) (Cursor / Grok) and [`plugin.json`](plugin.json) (Agent Plugins). [`mcp.json`](mcp.json) points at `${MOS_MCP_URL}` and sends the key from `${MOS_API_KEY}` in both headers. Set `MOS_MCP_URL` to `https://mcp.mos-systems.ch/mcp` and `MOS_API_KEY` to your key. Do not commit a key.

The plugin ships the skills under [`skills/`](skills) (20 `SKILL.md` files: module guides such as `mos-crm`, `mos-offerten-rechnungen`, `mos-buchhaltung`, and short workflows for CRM lookup, invoice status, project status, webhook setup, MOS.Answer and a daily briefing). [`rules/mos-data.mdc`](rules/mos-data.mdc) asks the assistant to confirm writes and paid MOS.Answer calls, to use `mos_where_is` for menu paths, and never to delete records.

### Cursor without the plugin

Add the server to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (user) and keep the key in an environment variable:

```json
{
  "mcpServers": {
    "mos-systems": {
      "url": "https://mcp.mos-systems.ch/mcp",
      "headers": { "Authorization": "Bearer ${env:MOS_API_KEY}" }
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http mos-systems https://mcp.mos-systems.ch/mcp \
  --header "Authorization: Bearer $MOS_API_KEY"
```

The folders under `skills/` can be used as Claude skills (each contains a `SKILL.md` with `name` and `description`).

### Other MCP clients

Any client with Streamable HTTP and custom request headers works: URL `https://mcp.mos-systems.ch/mcp`, header `Authorization: Bearer <key>` or `X-MOS-API-Key: <key>`. For a client that only speaks stdio, run the server locally:

```bash
npm ci
npm run build
MOS_TRANSPORT=stdio MOS_API_KEY="mos_live_…" node dist/index.js
```

## MOS mit KI nutzen

Der Server sagt dem Assistenten, welches Modul wo liegt, welches Werkzeug passt und was eine Freigabe braucht. Der Assistent sieht nur, was Ihr API-Schlüssel darf.

### Was der Server anbietet

- **Werkzeuge.** Heute 15 Lese- und Schreibwerkzeuge (Kontakte, Rechnungen, Projekte, Webhooks, MOS.Answer), Tabelle unter [Tools](#tools). Mit der nächsten Auslieferung kommt `mos_where_is` dazu.
- **Ressource `mos://map`** (nächste Auslieferung). Die mitgelieferte Karte: Modul, Menü, Adresse, Werkzeug oder API und Freigabe. Ob ein Modul gebucht ist, zeigt `mos_get_me`. Die Karte enthält keine Kundendaten.
- **Prompts** (nächste Auslieferung). `offerte_vorbereiten`, `offene_rechnungen`, `ticket_ueberblick`, `kunde_nachschlagen`, `modul_finden`. Jeder Prompt nennt die Freigabestufe.
- **Skills.** Unter [`skills/`](skills) liegen 20 Anleitungen im Format `SKILL.md` (`name`, `description`), für Claude-Skills und für Grok-Plugins.

`mos_where_is` nimmt eine Aufgabe oder einen Begriff, zum Beispiel «Offerte», «Mahnung» oder «Kasse», und antwortet mit Modul, Menüweg, Adresse und passendem Werkzeug oder API.

### Einrichten

Voraussetzung ist das Modul **MOS.API**: Mandantendaten über die API und diesen Server gehören nach den MOS-Bedingungen zu diesem Modul. Den Schlüssel legen Sie im Developer Portal Ihres eigenen MOS-Kontos an: zuerst einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto, danach unter <https://mos-systems.ch/apps/developer>. Nur die Rechte, die Sie brauchen, zum Beispiel `read`, `contacts:read`, `invoices:read`, `projects:read`.

Der Schlüssel geht als Kopfzeile `Authorization: Bearer …` oder `X-MOS-API-Key: …` mit, eingetragen in der Verbindung des Assistenten, **nie in den Chat**. Anleitungen für das Grok- und Cursor-Plugin, Cursor und Claude Code stehen unter [Connect](#connect). Eine Anmeldung per OAuth gibt es nicht; Web-Connectors, die nur OAuth oder gar keine Anmeldung kennen, können die Werkzeuge deshalb nicht nutzen.

### Sicherheitsregeln

- Lesen ist frei. Einen Entwurf anlegen nur mit Ihrem Ja, und dabei wird nichts versendet.
- Senden, buchen, bezahlen, mahnen, veröffentlichen, Lohn, MWST, ein Modul aktivieren, einen Webhook anlegen oder deaktivieren und `mos_chat` nur mit ausdrücklichem Ja zum gezeigten Inhalt.
- **`mos_chat` ist kostenpflichtig.** Jede Frage verbraucht MOS.Answer-Guthaben. Der Assistent soll vorher fragen. Das Guthaben zeigt `mos_get_answer_billing`.
- Nichts endgültig löschen. Kunden werden archiviert, Belege storniert, Konten deaktiviert. `mos_delete_webhook` deaktiviert nur ein Webhook-Abo.
- HTTP 402 heisst: das Modul ist nicht gebucht, oder MOS.Answer hat kein Guthaben. Nicht selbst aktivieren.
- Beträge, Namen und Nummern nur aus MOS übernehmen. Den API-Schlüssel nie in den Chat schreiben.

## Run your own server

Node 20 or newer. Endpoint `POST /mcp`, liveness `GET /health`, a short info page on `GET /`.

```bash
npm ci
npm run build
MOS_TRANSPORT=http PORT=8787 node dist/index.js
```

`mcp.mos-systems.ch` runs on Plesk with Phusion Passenger behind Cloudflare. See [`docs/DEPLOY_PLESK.md`](docs/DEPLOY_PLESK.md). [`vercel.json`](vercel.json) and [`wrangler.toml`](wrangler.toml) use the same request handler; they are not used for the hosted server and are not tested in CI.

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOS_TRANSPORT` | `http` | `http` or `stdio` |
| `PORT` / `HOST` | `8787` / `0.0.0.0` | HTTP bind. Passenger sets `PORT`. |
| `MOS_API_ORIGIN` | `https://mos-systems.ch` | MOS origin. Tools call `/api/v1/public/…` and `/api/v1/answer/…` below it. |
| `MOS_FETCH_TIMEOUT_MS` | `25000` | Timeout per MOS request |
| `MOS_MAX_RESPONSE_BYTES` | `5000000` | Largest MOS answer accepted (the OpenAPI document can be large) |
| `MOS_MAX_REQUEST_BYTES` | `1000000` | Largest request body on `POST /mcp`; larger bodies get HTTP 413 |
| `MOS_API_KEY` | empty | Key for stdio. On HTTP only with the next flag. |
| `MOS_ALLOW_ENV_API_KEY_ON_HTTP` | `false` | Keep `false` on a shared server |
| `MOS_MCP_JSON_RESPONSE` | `true` | JSON body instead of an SSE stream |
| `MOS_LIVE_MAP` | `false` | Ask MOS for `GET /api/v1/public/ai/map`; keep off until MOS serves it |

Errors come back as tool results with `isError: true` and a German and English text, for example `HTTP 401: Der MOS-API-Key fehlt oder ist ungültig. … MOS sagte / MOS said: invalid_api_key: Invalid API key format.` Redirects from MOS are not followed, ids are URL-encoded (`.` and `..` are refused), and the key is removed from any text the server returns.

## Assumptions

What is checked, and how:

- **Against the hosted server, without a key** (2026-12-08 and 2026-12-12): `initialize`, `tools/list` (15 tools), `GET /health`, the CORS headers, the missing-key text and the HTTP 401 text for an invalid key match this code. `npm run compare:live` checks `initialize` and `tools/list`.
- **Against the MOS source code** (2026-12-12): method, path and scope of all 15 live tools exist in MOS as listed in the table above, including the invoice status values.
- **Not checked with a valid key.** The success format (the MOS JSON body as text) and the texts for HTTP 402, 403, 404 and 429 follow the MOS API, not a recorded live answer.
- **Not available in MOS:** `GET /api/v1/public/ai/map` (live map for `mos_where_is`). The server does not call it unless `MOS_LIVE_MAP=true`.
- OAuth is not offered. Authentication is the caller's API key.

## How to test it

```text
How to test it

1. Server: https://mcp.mos-systems.ch/mcp (Streamable HTTP, stateless, JSON responses).
2. Liveness: curl -s https://mcp.mos-systems.ch/health
   Expect {"ok":true,"service":"mos-systems","version":"1.0.0","transport":"streamable-http","mcp":"/mcp"}.
3. initialize (no key needed):
   curl -s https://mcp.mos-systems.ch/mcp \
     -H 'content-type: application/json' \
     -H 'accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"review","version":"0"}}}'
   Expect serverInfo.name "mos-systems", version "1.0.0".
4. tools/list with the same headers and {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}.
   Expect 15 tools on the hosted server. Read tools have readOnlyHint true. mos_create_webhook and mos_chat are writes. mos_delete_webhook has destructiveHint true. mos_chat is paid (MOS.Answer credit).
5. tools/call mos_get_me without a key: the result has isError true and explains how to create a key. No data is returned.
6. With a MOS API key (header Authorization: Bearer <key>; the company needs the MOS.API module), call mos_get_me, mos_list_contacts {"limit":5}, mos_list_invoices {"status":1}, and mos_list_projects. Use a key with read scopes only for review.
7. Do not call mos_create_webhook, mos_delete_webhook, or mos_chat against production data unless you intend to; mos_chat spends MOS.Answer credits.
8. From source: npm ci && npm test && npm run build && npm run smoke && npm run validate. npm run compare checks the 15 live tools against test/live-tools-list.json; deliberate changes that wait for the next deploy are listed in test/pending-deploy.json. npm run compare:live does the same against the hosted server.
9. Local check with MCP Inspector, against this build: npm run build && MOS_TRANSPORT=http node dist/index.js, then point the Inspector at http://127.0.0.1:8787/mcp. Expect 16 tools, resources/list with mos://map, prompts/list with the five prompts, and tools/call mos_where_is {"aufgabe":"Mahnung"} to return /finance/reminders from the bundled map.
```

## Deutsch

### Verbinden

Jeder Werkzeug-Aufruf braucht einen MOS-API-Schlüssel aus dem Developer Portal des eigenen MOS-Kontos: <https://mos-systems.ch/apps/developer> (Login nötig, vorher einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto setzen). Voraussetzung ist das Modul MOS.API. Der Schlüssel beginnt mit `mos_live_…`. Geben Sie ihm nur die Scopes, die Sie brauchen.

Er geht bei jeder Anfrage als `Authorization: Bearer …` oder `X-MOS-API-Key: …` mit. Der Server reicht ihn an MOS weiter und speichert ihn nicht. `initialize` und `tools/list` gehen ohne Schlüssel. OAuth gibt es nicht.

### Werkzeuge

Heute live: 15 Werkzeuge, nämlich Health, Schlüssel-Identität, OpenAPI, Kontakte, Rechnungen und Projekte (je Liste und Einzelansicht), Webhooks (auflisten, anlegen, deaktivieren, Zustellungen) sowie MOS.Answer (Chat und Guthaben). Mit der nächsten Auslieferung: `mos_where_is`, die Ressource `mos://map` und fünf Prompts. Lesende Werkzeuge sind als `readOnlyHint` markiert. `mos_create_webhook` und `mos_chat` schreiben, `mos_delete_webhook` ist destruktiv. `mos_chat` ist kostenpflichtig und verbraucht MOS.Answer-Guthaben.

Rechnungsstatus: `1` offen, `2` bezahlt, `3` teilweise bezahlt, `4` überfällig, `5` storniert, `6` Entwurf. Der Live-Server beschriftet `4` noch als storniert und kennt nur `1`–`4`; korrigiert mit der nächsten Auslieferung. Listen liefern `{ data, meta: { total, limit, offset } }`.

### Annahmen

Ohne gültigen Schlüssel gegen den Live-Server geprüft (08.12. und 12.12.2026): `initialize`, `tools/list`, `/health`, CORS, die Meldung ohne Schlüssel und die HTTP-401-Meldung stimmen mit diesem Code überein. Methode, Pfad und Scope aller 15 Live-Werkzeuge sind im MOS-Quellcode belegt. Mit gültigem Schlüssel ist nichts getestet; Erfolgsformat und die Texte für HTTP 402, 403, 404 und 429 folgen der MOS-API, nicht einer aufgezeichneten Antwort. Den Kartenendpunkt `GET /api/v1/public/ai/map` gibt es in MOS noch nicht.

### Testen

```bash
npm ci && npm test && npm run build && npm run smoke && npm run validate
npm run compare:live
```

Der englische Abschnitt **How to test it** ist der Text für das Grok-Formular.
