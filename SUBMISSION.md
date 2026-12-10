# Marketplace submission

Values for the Grok form (<https://grok.com/marketplace/submit-a-plugin>) and the Cursor form (<https://cursor.com/marketplace/publish>). The server runs at `https://mcp.mos-systems.ch/mcp`. This repository does not provision DNS or a public host.

## Grok form fields

Field names as on the form (checked 2026-12-08). Text fields have a 600-character limit.

| Field | Value |
| --- | --- |
| First name / Last name | (the submitting person) |
| Work email | martin@musaj.com |
| Organization | MOS Systems GmbH |
| Organization handle | mos-systems |
| MCP server URL or public GitHub repository | https://github.com/MOS-Systems/mos-systems-mcp (or https://mcp.mos-systems.ch/mcp) |
| Logo URL | https://mos-systems.ch/icon.png |
| Website | https://mos-systems.ch |
| What it does | see below |
| Where should it be listed? | Grok Bot and Cursor |
| How to test it | see below |

### What it does (389 characters)

```text
Connect Grok and Cursor to MOS Systems, the Swiss business platform for SMEs. Look up customers, invoices and projects, manage webhooks and ask MOS.Answer in plain language, with your own MOS API key. Hosted in Switzerland; every user only sees their own company's data. Write tools are labelled, and the plugin asks before creating or deactivating a webhook or spending MOS.Answer credit.
```

### How to test it, short form (521 characters)

```text
Server: https://mcp.mos-systems.ch/mcp (Streamable HTTP). No key needed for initialize and tools/list: 1) curl https://mcp.mos-systems.ch/health -> {"ok":true,...}. 2) POST /mcp initialize, then tools/list -> 15 tools; read tools have readOnlyHint. 3) tools/call needs a MOS API key as Authorization: Bearer <key>; without one the tool returns a clear error and no data. Read-only test key on request (contact email of this submission). Source and full steps: https://github.com/MOS-Systems/mos-systems-mcp#how-to-test-it
```

The long version is the README section **How to test it**, repeated at the end of this file.

## Texts

| | EN | DE |
| --- | --- | --- |
| Tagline | Your Swiss business software, now in your AI assistant. | Ihre Schweizer Business-Software, direkt im KI-Assistenten. |
| Short | Connect Grok and Cursor to MOS Systems, the Swiss business platform for SMEs. Look up customers, invoices and projects, manage webhooks and ask MOS.Answer in plain language. | Verbindet Grok und Cursor mit MOS Systems, der Schweizer Business-Plattform für KMU. Kunden, Rechnungen und Projekte per Chat nachschlagen, Webhooks verwalten und MOS.Answer fragen. |
| Long | MOS Systems brings CRM, quotes, invoices, projects and support together on one platform, hosted in Switzerland. This plugin lets Grok and Cursor work with your MOS data: look up customers, check invoices and their payment status, follow project progress, manage webhooks, and ask MOS.Answer questions about your business. Changes such as creating or deactivating a webhook happen only with your approval, and questions to MOS.Answer use your MOS.Answer credit. You connect with your own MOS API key, so every user only sees their own company's data. | MOS Systems vereint CRM, Offerten, Rechnungen, Projekte und Support auf einer Plattform, gehostet in der Schweiz. Mit diesem Plugin arbeiten Grok und Cursor direkt mit Ihren MOS-Daten: Kunden nachschlagen, Rechnungen und ihren Zahlungsstand prüfen, den Projektstand verfolgen, Webhooks verwalten und MOS.Answer Fragen zu Ihrem Geschäft stellen. Änderungen wie das Anlegen oder Deaktivieren eines Webhooks geschehen nur mit Ihrer Freigabe, und Fragen an MOS.Answer verbrauchen Ihr MOS.Answer-Guthaben. Die Verbindung läuft über Ihren eigenen MOS-API-Schlüssel, so sieht jeder nur die Daten seiner eigenen Firma. |

## Other values

| Field | Value |
| --- | --- |
| Logo file in this repo | `assets/logo.png` (same 1024×1024 icon) |
| Public repository | https://github.com/MOS-Systems/mos-systems-mcp |
| MCP server URL | https://mcp.mos-systems.ch/mcp |
| MCP Registry name | `io.github.mos-systems/mos-systems-mcp` (`server.json`) |
| GitHub topics | mcp, mcp-server, grok, cursor, crm, invoicing, webhooks, swiss, sme, mos-systems |
| License | MIT |
| Homepage | https://mos-systems.ch |

## Plugin files the review will open

- `.cursor-plugin/plugin.json` — Cursor / Grok manifest, logo, variables `MOS_MCP_URL` and `MOS_API_KEY`
- `plugin.json` — Agent Plugins manifest
- `mcp.json` — Streamable HTTP, header injection of the API key
- `skills/` — six skills (CRM lookup, invoice status, project status, webhook setup, MOS.Answer, daily briefing)
- `rules/mos-data.mdc` — confirm writes and paid MOS.Answer calls
- `README.md` — tools, connection, assumptions, and the test script below

## Notes for the reviewer

- The 15 tools and their schemas are identical to `tools/list` on `https://mcp.mos-systems.ch/mcp`. `npm run compare:live` checks this.
- Auth is the caller's MOS API key (`Authorization: Bearer` or `X-MOS-API-Key`). There is no OAuth.
- Write tools: `mos_create_webhook`, `mos_delete_webhook` (deactivates a subscription, `destructiveHint`), and `mos_chat` (spends MOS.Answer credits).
- The server does not create, send, or book invoices and does not render a Swiss QR slip.

## How to test it (long form)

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
   Expect 15 tools. Read tools have readOnlyHint true. mos_create_webhook and mos_chat are writes. mos_delete_webhook has destructiveHint true.
5. tools/call mos_get_me without a key: the result has isError true and explains how to create a key. No data is returned.
6. With a MOS API key (header Authorization: Bearer <key>; the test account needs the MOS.API module), call mos_get_me, mos_list_contacts {"limit":5}, mos_list_invoices {"status":1}, and mos_list_projects. Use a key with read scopes only for review.
7. Do not call mos_create_webhook, mos_delete_webhook, or mos_chat against production data unless you intend to; mos_chat spends MOS.Answer credits.
8. From source: npm ci && npm test && npm run build && npm run smoke && npm run validate. npm run compare:live compares the local tools/list and initialize with the live server.
```
