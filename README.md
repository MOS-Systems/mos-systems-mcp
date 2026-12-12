# MOS Systems MCP

**Your Swiss business software, now in your AI assistant.**

MOS Systems brings CRM, quotes, invoices, projects and support together on one platform. This plugin lets Grok and Cursor work with your MOS data: look up customers, check invoices and their payment status, follow project progress, manage webhooks, and ask MOS.Answer questions about your business. Changes such as creating or deactivating a webhook happen only with your approval, and questions to MOS.Answer use your MOS.Answer credit. You connect with your own MOS API key, so every user only sees their own company's data.

- MCP endpoint: `https://mcp.mos-systems.ch/mcp` (Streamable HTTP)
- Repository: <https://github.com/MOS-Systems/mos-systems-mcp>
- Website: <https://mos-systems.ch>
- License: MIT

A guide for Claude, Grok and ChatGPT is in [MOS mit KI nutzen](#mos-mit-ki-nutzen). `mos_chat` spends MOS.Answer credit. Do not delete records. Do not paste the API key into the chat.

## Auf Deutsch

**Ihre Schweizer Business-Software, direkt im KI-Assistenten.**

MOS Systems vereint CRM, Offerten, Rechnungen, Projekte und Support auf einer Plattform. Mit diesem Plugin arbeiten Grok und Cursor direkt mit Ihren MOS-Daten: Kunden nachschlagen, Rechnungen und ihren Zahlungsstand prüfen, den Projektstand verfolgen, Webhooks verwalten und MOS.Answer Fragen zu Ihrem Geschäft stellen. Änderungen wie das Anlegen oder Deaktivieren eines Webhooks geschehen nur mit Ihrer Freigabe, und Fragen an MOS.Answer verbrauchen Ihr MOS.Answer-Guthaben. Die Verbindung läuft über Ihren eigenen MOS-API-Schlüssel, so sieht jeder nur die Daten seiner eigenen Firma.

Die Anleitung für Claude, Grok und ChatGPT steht unter [MOS mit KI nutzen](#mos-mit-ki-nutzen).

## MOS mit KI nutzen

MOS lässt sich von Claude, Grok, ChatGPT und anderen Assistenten bedienen. Der Server sagt dem Assistenten, welches Modul wo liegt, welches Werkzeug passt und was eine Freigabe braucht. Die Firma bleibt Ihre: der Assistent sieht nur, was Ihr API-Schlüssel darf.

### Was der Server anbietet

- **Werkzeuge.** Die bisherigen 15 Lese- und Schreibwerkzeuge (Kontakte, Rechnungen, Projekte, Webhooks, MOS.Answer) plus `mos_where_is`. Die 15 sind unverändert und entsprechen dem Stand von `https://mcp.mos-systems.ch`, solange diese Fassung noch nicht ausgeliefert ist.
- **Ressource `mos://map`.** Die Karte: Modul, Menü, Adresse, Werkzeug oder API, Freigabe, und ob das Modul gebucht ist. Mit Schlüssel holt der Server `GET /api/v1/public/ai/map`. Ist der Endpunkt noch nicht da (HTTP 404 oder nicht erreichbar), gilt die mitgelieferte Karte, und das steht im Ergebnis. Die Karte enthält keine Kundendaten.
- **Prompts.** `offerte_vorbereiten`, `offene_rechnungen`, `ticket_ueberblick`, `kunde_nachschlagen`, `modul_finden`. Jeder Prompt nennt die Freigabestufe.
- **Skills.** Unter [`skills/`](skills) liegen die Modul-Anleitungen (`mos-crm`, `mos-offerten-rechnungen`, `mos-buchhaltung` und die weiteren) und die kurzen Abläufe (CRM-Suche, Rechnungsstatus, Projektstand, Webhooks, MOS.Answer, Tagesübersicht). Das Format ist `SKILL.md` mit `name` und `description`, für Claude-Skills und für Grok-Plugins.

`mos_where_is` nimmt eine Aufgabe oder einen Begriff, zum Beispiel «Offerte», «Mahnung» oder «Kasse», und antwortet mit Modul, Menüweg, Adresse, passendem Werkzeug oder API und dem Buchungsstand.

### Einrichten

Der Endpunkt ist überall derselbe: `https://mcp.mos-systems.ch/mcp` (Streamable HTTP). Den Schlüssel legen Sie in MOS an: zuerst einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto, danach im [Entwicklerbereich](https://mos-systems.ch/apps/developer). Nur die Rechte, die Sie brauchen, zum Beispiel `read`, `contacts:read`, `invoices:read`, `projects:read`. Dafür ist das Modul MOS.API nötig. Den Schlüssel tragen Sie in die Verbindung ein, nie in den Chat.

Die Menüs der Assistenten ändern sich. Stand der Hilfeseiten: Dezember 2026.

- **Claude** (claude.ai, Desktop, Claude Code): Anpassen → Connectors → Hinzufügen → Eigenen Connector. URL `https://mcp.mos-systems.ch/mcp`. Anmeldung: API-Schlüssel, gesendet als `Authorization: Bearer`. Die Skills aus `skills/` können Sie als Claude-Skills ablegen (jeder Ordner enthält eine `SKILL.md`).
- **Grok:** Auf grok.com unter Connectors → New Connector → Custom dieselbe URL eintragen und den Schlüssel hinterlegen. In Cursor und als Grok-Plugin liegt die Vorlage in [`mcp.json`](mcp.json): `MOS_MCP_URL` auf den Endpunkt setzen, `MOS_API_KEY` auf Ihren Schlüssel. Die Skills unter `skills/` lädt das Plugin mit.
- **ChatGPT** (Web; je nach Workspace, oft Business, Enterprise oder Edu): Plugins → Plus → Add custom MCP server. URL `https://mcp.mos-systems.ch/mcp`, Authentifizierung mit dem Schlüssel. Schreibende Aktionen lässt ChatGPT zusätzlich bestätigen.

Lokal prüfen, ohne etwas auszuliefern: `npm ci && npm run build`, dann den [MCP Inspector](https://github.com/modelcontextprotocol/inspector) auf `http://127.0.0.1:8787/mcp` richten (`MOS_TRANSPORT=http node dist/index.js`). `tools/list` zeigt 16 Werkzeuge, `resources/list` die Ressource `mos://map`, `prompts/list` die fünf Prompts. `mos_where_is` mit `{"aufgabe":"Offerte"}` nennt `/sales/estimates`. Ohne laufende Live-Karte steht im Text, dass die gebündelte Karte gilt.

### Sicherheitsregeln

- Lesen ist frei. Einen Entwurf anlegen nur mit Ihrem Ja, und dabei wird nichts versendet.
- Senden, buchen, bezahlen, mahnen, veröffentlichen, Lohn, MWST, ein Modul aktivieren, einen Webhook anlegen oder deaktivieren und `mos_chat` nur mit ausdrücklichem Ja zum gezeigten Inhalt.
- **`mos_chat` ist kostenpflichtig.** Jede Frage verbraucht MOS.Answer-Guthaben. Der Assistent soll vorher fragen. Das Guthaben zeigt `mos_get_answer_billing`.
- Nichts endgültig löschen. Kunden werden archiviert, Belege storniert, Konten deaktiviert. `mos_delete_webhook` deaktiviert nur ein Webhook-Abo.
- HTTP 402 heisst: das Modul ist nicht gebucht, oder MOS.Answer hat kein Guthaben. Nicht selbst aktivieren.
- Beträge, Namen und Nummern nur aus MOS übernehmen. Den API-Schlüssel nie in den Chat schreiben.

## Tools

The server exposes 16 tools. The first 15 match `https://mcp.mos-systems.ch/mcp` (names, descriptions, input schemas, and annotations). The snapshot of those 15 is [`test/live-tools-list.json`](test/live-tools-list.json). `mos_where_is` is added in this tree. `npm run compare` checks that the original 15 are unchanged.

| Tool | Access | MOS endpoint | Scope |
| --- | --- | --- | --- |
| `mos_get_health` | read | `GET /api/v1/public/health` | – |
| `mos_get_me` | read | `GET /api/v1/public/me` | read |
| `mos_get_openapi` | read | `GET /api/v1/public/openapi.json` | – |
| `mos_list_contacts` | read | `GET /api/v1/public/contacts` | contacts:read |
| `mos_get_contact` | read | `GET /api/v1/public/contacts/{id}` | contacts:read |
| `mos_list_invoices` | read | `GET /api/v1/public/invoices` | invoices:read |
| `mos_get_invoice` | read | `GET /api/v1/public/invoices/{id}` | invoices:read |
| `mos_list_projects` | read | `GET /api/v1/public/projects` | projects:read |
| `mos_get_project` | read | `GET /api/v1/public/projects/{id}` | projects:read |
| `mos_list_webhooks` | read | `GET /api/v1/public/webhooks` | webhooks:read |
| `mos_create_webhook` | write | `POST /api/v1/public/webhooks` | webhooks:write |
| `mos_delete_webhook` | write, destructive | `DELETE /api/v1/public/webhooks/{id}` | webhooks:write |
| `mos_list_webhook_deliveries` | read | `GET /api/v1/public/webhooks/{id}/deliveries` | webhooks:read |
| `mos_chat` | write, metered | `POST /api/v1/answer/chat` | answer:chat |
| `mos_get_answer_billing` | read | `GET /api/v1/answer/billing/status` | billing:read |
| `mos_where_is` | read | `GET /api/v1/public/ai/map`, bundled map if that is missing | key for the live map |

Read tools set `readOnlyHint: true`. `mos_create_webhook` and `mos_chat` are writes (`readOnlyHint: false`). `mos_delete_webhook` sets `destructiveHint: true`; MOS deactivates the subscription. `mos_chat` is paid: it spends MOS.Answer credit. Tool descriptions are in German and English.

The server also registers the resource `mos://map` and the prompts `offerte_vorbereiten`, `offene_rechnungen`, `ticket_ueberblick`, `kunde_nachschlagen` and `modul_finden`. See [MOS mit KI nutzen](#mos-mit-ki-nutzen).

List endpoints return `{ data, meta: { total, limit, offset } }`. Invoice status filter: `1` unpaid, `2` paid, `3` partial, `4` overdue, `5` cancelled, `6` draft (same values as the MOS REST API). The public API allows about 100 requests per minute (test keys 60 per minute).

## Connect

Every tool call needs a MOS API key from the developer portal: <https://mos-systems.ch/apps/developer> (login required; set a MOS-PIN first under Personal settings → Security & account). Keys look like `mos_live_…`. Give the key only the scopes you need.

**Requirement:** the MOS company account needs the **MOS.API** module. Without it the key cannot read tenant data. Without a key only `initialize` and `tools/list` work.

Send it on each request as either header:

- `Authorization: Bearer mos_live_…`
- `X-MOS-API-Key: mos_live_…`

The server forwards the header to MOS and does not store it. `initialize` and `tools/list` work without a key.

### Plugin

The Cursor / Grok manifest is [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json). The Agent Plugins manifest is [`plugin.json`](plugin.json). [`mcp.json`](mcp.json) points at `${MOS_MCP_URL}` and sends the key from `${MOS_API_KEY}`. Set `MOS_MCP_URL` to `https://mcp.mos-systems.ch/mcp` and `MOS_API_KEY` to your key. Do not commit a key.

The plugin ships the skills under [`skills/`](skills): the short workflows (CRM lookup, invoice status, project status, webhook setup, MOS.Answer, daily briefing) and the module guides (`mos-crm`, `mos-offerten-rechnungen`, `mos-buchhaltung`, and the others listed above). [`rules/mos-data.mdc`](rules/mos-data.mdc) asks the assistant to confirm writes and paid MOS.Answer calls, to use `mos_where_is` for menu paths, and never to delete records.

### Local stdio

```bash
npm ci
npm run build
MOS_TRANSPORT=stdio MOS_API_KEY="mos_live_…" node dist/index.js
```

## Run your own server

Node 20 or newer. Endpoint `POST /mcp`, liveness `GET /health`.

```bash
npm ci
npm run build
MOS_TRANSPORT=http PORT=8787 node dist/index.js
```

`mcp.mos-systems.ch` runs on Plesk with Phusion Passenger. See [`docs/DEPLOY_PLESK.md`](docs/DEPLOY_PLESK.md). Vercel ([`vercel.json`](vercel.json)) and Cloudflare Workers ([`wrangler.toml`](wrangler.toml)) use the same request handler.

| Variable | Default | Meaning |
| --- | --- | --- |
| `MOS_TRANSPORT` | `http` | `http` or `stdio` |
| `PORT` / `HOST` | `8787` / `0.0.0.0` | HTTP bind. Passenger sets `PORT`. |
| `MOS_API_ORIGIN` | `https://mos-systems.ch` | MOS origin. Tools call `/api/v1/public/…` and `/api/v1/answer/…` below it. |
| `MOS_FETCH_TIMEOUT_MS` | `25000` | Timeout per MOS request |
| `MOS_MAX_RESPONSE_BYTES` | `5000000` | Largest MOS answer accepted (the OpenAPI document can be large) |
| `MOS_API_KEY` | empty | Key for stdio. On HTTP only with the next flag. |
| `MOS_ALLOW_ENV_API_KEY_ON_HTTP` | `false` | Keep `false` on a shared server |
| `MOS_MCP_JSON_RESPONSE` | `true` | JSON body instead of an SSE stream |

Errors come back as tool results with `isError: true` and a German and English text, for example `HTTP 401: Der MOS-API-Key fehlt oder ist ungültig. … MOS sagte / MOS said: invalid_api_key: Invalid API key format.` Redirects from MOS are not followed, ids are URL-encoded, and the key is removed from any text the server returns.

## Assumptions

Checked on 2026-12-08 against the live server, without a valid key:

- `initialize`, `tools/list`, `GET /health`, CORS headers, the missing-key text, and the HTTP 401 text for an invalid key match this code. `npm run compare:live` checks `initialize` and `tools/list`.
- With a valid key nothing was tested. The success format (the MOS JSON body as text) and the texts for HTTP 402, 403, 404, and 429 follow the server instructions, not a recorded live answer.
- Paths, scopes, and fields come from the tool descriptions, which quote the MOS developer portal.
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
     -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"grok-review","version":"0"}}}'
   Expect serverInfo.name "mos-systems", version "1.0.0".
4. tools/list with the same headers and {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}.
   On the hosted server today: 15 tools. This repository lists those 15 unchanged, plus mos_where_is (read-only). Read tools have readOnlyHint true. mos_create_webhook and mos_chat are writes. mos_delete_webhook has destructiveHint true. mos_chat is paid (MOS.Answer credit).
5. tools/call mos_get_me without a key: the result has isError true and explains how to create a key. No data is returned.
6. With a MOS API key (header Authorization: Bearer <key>), call mos_get_me, mos_list_contacts {"limit":5}, mos_list_invoices {"status":1}, and mos_list_projects. Use a key with read scopes only for review.
7. Do not call mos_create_webhook, mos_delete_webhook, or mos_chat against production data unless you intend to; mos_chat spends MOS.Answer credits.
8. From source: npm ci && npm test && npm run build && npm run smoke && npm run validate. npm run compare checks the original 15 tools against test/live-tools-list.json. npm run compare:live checks those 15 and serverInfo against the hosted server. Instructions, resources and prompts differ until this build is deployed.
9. Local check with MCP Inspector, against this build (not the hosted server yet): npm run build && MOS_TRANSPORT=http node dist/index.js, then point the Inspector at http://127.0.0.1:8787/mcp. Expect resources/list to include mos://map, prompts/list to include the five prompts, and tools/call mos_where_is {"aufgabe":"Mahnung"} to return /finance/reminders. If GET /api/v1/public/ai/map is missing, the text says the bundled map was used.
```

## Deutsch

### Verbinden

Jeder Werkzeug-Aufruf braucht einen MOS-API-Schlüssel aus dem Entwicklerportal: <https://mos-systems.ch/apps/developer> (Login nötig, vorher einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto setzen). Der Schlüssel beginnt mit `mos_live_…`. Geben Sie ihm nur die Scopes, die Sie brauchen.

Er geht bei jeder Anfrage als `Authorization: Bearer …` oder `X-MOS-API-Key: …` mit. Der Server reicht ihn an MOS weiter und speichert ihn nicht. `initialize` und `tools/list` gehen ohne Schlüssel.

### Werkzeuge

16 Werkzeuge. Die ersten 15 entsprechen `https://mcp.mos-systems.ch/mcp`: Health, Schlüssel-Identität, OpenAPI, Kontakte, Rechnungen und Projekte (je Liste und Einzelansicht), Webhooks (auflisten, anlegen, deaktivieren, Zustellungen) sowie MOS.Answer (Chat und Guthaben). Dazu `mos_where_is` für die Karte. Lesende Werkzeuge sind als `readOnlyHint` markiert. `mos_create_webhook` und `mos_chat` schreiben, `mos_delete_webhook` ist destruktiv. `mos_chat` ist kostenpflichtig und verbraucht MOS.Answer-Guthaben. Ressource `mos://map` und die fünf Prompts stehen unter [MOS mit KI nutzen](#mos-mit-ki-nutzen).

Rechnungsstatus: `1` offen, `2` bezahlt, `3` teilweise bezahlt, `4` überfällig, `5` storniert, `6` Entwurf. Listen liefern `{ data, meta: { total, limit, offset } }`.

### Annahmen

Am 08.12.2026 ohne gültigen Schlüssel gegen den Live-Server geprüft: `initialize`, `tools/list`, `/health`, CORS, die Meldung ohne Schlüssel und die HTTP-401-Meldung stimmen mit diesem Code überein. Mit gültigem Schlüssel ist nichts getestet. Die Texte für HTTP 402, 403, 404 und 429 und das Erfolgsformat folgen den Server-Anweisungen, nicht einer aufgezeichneten Antwort. OAuth gibt es nicht, angemeldet wird mit dem API-Schlüssel.

### Testen

```bash
npm ci && npm test && npm run build && npm run smoke && npm run validate
npm run compare:live
```

Der englische Abschnitt **How to test it** ist der Text für das Grok-Formular.
