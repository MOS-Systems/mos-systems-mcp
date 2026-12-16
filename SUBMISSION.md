# Marketplace submission

Values for the Grok form (<https://grok.com/marketplace/submit-a-plugin>) and the Cursor form (<https://cursor.com/marketplace/publish>). The official MCP server is `https://mos-systems.ch/mcp` (Streamable HTTP). It is operated by the MOS platform; its code is not in this repository. This repository holds the documentation, plugin manifests, skills and a rule. Tool names, titles, profiles, limits and the OAuth discovery documents were checked on 15 December 2026 without credentials; tools/call was not run.

## Grok form fields

Field names as on the form (checked again on 15 December 2026, page fetched without sign-in). Text fields have a 600-character limit.

| Field | Value |
| --- | --- |
| First name / Last name | (the submitting person) |
| Work email | support@mos-systems.ch |
| Organization | MOS Systems GmbH |
| Organization handle | mos-systems |
| MCP server URL or public GitHub repository | https://github.com/MOS-Systems/mos-systems-mcp (or https://mos-systems.ch/mcp) |
| Logo URL | https://mos-systems.ch/icon.png |
| Website | https://mos-systems.ch |
| What it does | see below |
| Where should it be listed? | Grok Bot and Cursor |
| How to test it | see below |

### What it does (533 characters)

```text
Connect Grok and Cursor to MOS Systems, the Swiss business platform for SMEs, via the official MCP server https://mos-systems.ch/mcp. Look up contacts, invoices and projects, list webhooks, read the public MOS documentation and run Swiss checks (UID, IBAN, QR reference). All 15 tools are read-only. Sign in with OAuth 2 (PKCE, dynamic client registration) or a MOS API key; the company (tenant) comes from the sign-in, never from tool arguments. A free profile without an account offers the documentation tools and the Swiss checks.
```

### How to test it, short form (545 characters)

```text
No account needed: https://mos-systems.ch/mcp/free (Streamable HTTP; 10 calls per minute, 100 per day per IP). 1) GET the URL -> JSON metadata. 2) POST initialize, then tools/list (header accept: application/json, text/event-stream) -> 7 read-only tools. 3) Example call (not run by us): mos_uid_check {"uid":"CHE-123.456.788"} or mos_docs_search {"query":"QR"}. Full profile: https://mos-systems.ch/mcp, sign-in with OAuth 2 or a MOS API key (MOS account needed; not tested). Steps: https://github.com/MOS-Systems/mos-systems-mcp#how-to-test-it
```

The long version is the README section **How to test it**, repeated at the end of this file.

## Texts

| | EN | DE |
| --- | --- | --- |
| Tagline | Your Swiss business software, now in your AI assistant. | Ihre Schweizer Business-Software, direkt im KI-Assistenten. |
| Short | Connect your AI assistant to MOS Systems, the Swiss business platform for SMEs. Look up contacts, invoices and projects, read the MOS documentation and run Swiss checks (UID, IBAN, QR reference). Read-only. | Verbindet Ihren KI-Assistenten mit MOS Systems, der Schweizer Business-Plattform für KMU. Kontakte, Rechnungen und Projekte nachschlagen, die MOS-Dokumentation lesen und Schweizer Angaben prüfen (UID, IBAN, QR-Referenz). Nur lesend. |
| Long | MOS Systems brings CRM, quotes, invoices, projects and support together on one platform. With the official MCP server, your AI assistant can look up contacts, check invoices, follow projects, list webhooks, search and read the MOS documentation, and check Swiss UID numbers, IBANs and QR references. All tools only read; changes are made in the MOS app. You sign in with OAuth 2 or your own MOS API key, so every connection only sees the data of the company you signed in with. A free profile without an account offers the documentation and the Swiss checks. | MOS Systems vereint CRM, Offerten, Rechnungen, Projekte und Support auf einer Plattform. Über den offiziellen MCP-Server schlägt Ihr KI-Assistent Kontakte nach, prüft Rechnungen, verfolgt Projekte, listet Webhooks auf, durchsucht und liest die MOS-Dokumentation und prüft Schweizer UID-Nummern, IBAN und QR-Referenzen. Alle Werkzeuge lesen nur; Änderungen macht man in der MOS-App. Die Anmeldung läuft über OAuth 2 oder Ihren eigenen MOS-API-Schlüssel, so sieht jede Verbindung nur die Daten der Firma, mit der man sich angemeldet hat. Ein Freiprofil ohne Konto bietet die Dokumentation und die Schweizer Prüfungen. |

## Other values

| Field | Value |
| --- | --- |
| Logo file in this repo | `assets/logo.png` (same 1024×1024 icon) |
| Public repository | https://github.com/MOS-Systems/mos-systems-mcp |
| MCP server URL | https://mos-systems.ch/mcp |
| MCP server URL without sign-in | https://mos-systems.ch/mcp/free |
| MCP Registry name | `ch.mos-systems/mcp` (`server.json`) |
| Version | 2.0.0 |
| GitHub topics | mcp, mcp-server, grok, cursor, crm, invoicing, swiss, sme, mos-systems |
| License | MIT |
| Homepage | https://mos-systems.ch |

## Tools

All 15 tools only read. Profiles and scopes are listed in the README section «Werkzeuge».

No sign-in (free profile `https://mos-systems.ch/mcp/free`):

- `mos_status`: MOS status (version, protocol, profile, server time; no customer data)
- `mos_docs_search`: search the public MOS documentation
- `mos_docs_read`: read a documentation page as Markdown, page by page
- `mos_discover`: find the right MOS tool, prompt, module or documentation page for a task
- `mos_uid_check`: check a Swiss UID (CHE), offline, no register lookup
- `mos_iban_check`: check an IBAN and detect a QR-IBAN
- `mos_qr_reference`: check a QR or SCOR reference, or create one from a document number

Sign-in required (OAuth 2 or API key, profile `https://mos-systems.ch/mcp` or `/mcp/crm`, `/mcp/finanzen`, `/mcp/projekte`):

- `mos_whoami`: who am I (the signed-in connection)
- `mos_contacts_search`: search contacts (`contacts:read`)
- `mos_contact_get`: show a contact (`contacts:read`)
- `mos_invoices_list`: list invoices (`invoices:read`)
- `mos_invoice_get`: show an invoice (`invoices:read`)
- `mos_projects_list`: list projects (`projects:read`)
- `mos_project_get`: show a project (`projects:read`)
- `mos_webhooks_list`: list webhooks (`webhooks:read`)

Also offered: the resource `mos://api/openapi.json` (OpenAPI 3.1 of the MOS Public API v1) and the prompt `mos_api_integration`.

## Plugin files the review will open

- `.cursor-plugin/plugin.json`: Cursor / Grok Build manifest, logo, skills, rule and `mcp.json`; no settings
- `plugin.json`: Agent Plugins manifest
- `mcp.json`: Streamable HTTP to the fixed URL `https://mos-systems.ch/mcp`, no headers (sign-in with OAuth); the free profile `/mcp/free` and the API key variant are set up by hand as described in the README
- `server.json`: entry for the official MCP Registry (`ch.mos-systems/mcp`); remotes `https://mos-systems.ch/mcp` (OAuth) and `https://mos-systems.ch/mcp/free` (no sign-in); no `Authorization` header
- `skills/`: 20 skills (lookups, daily briefing, module guides with menu paths from the MOS documentation)
- `rules/mos-data.mdc`: use only the read-only MOS tools for facts, never invent records, never ask for a key in the chat
- `README.md`: tools, profiles, sign-in, client setup, assumptions, and the test script below

## Notes for the reviewer

- Tool names, titles and profiles match the profile metadata of the live server as of 15 December 2026 (snapshots in `test/official-profiles.json` and `test/official-free-tools.json`). `npm run compare` checks the README against these snapshots offline.
- The seven tools of the free profile carry `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false` and have an `outputSchema`.
- Sign-in: OAuth 2 with PKCE (`S256`) and dynamic client registration; discovery at `https://mos-systems.ch/.well-known/oauth-protected-resource` and `https://mos-systems.ch/.well-known/oauth-authorization-server`. Alternative: a MOS API key from `https://mos-systems.ch/apps/developer`, sent as `Authorization: Bearer <key>`.
- There are no write tools. Webhooks are managed in the MOS app or through the MOS REST API, not through MCP. The server does not create, send or book invoices.
- The descriptions and parameter schemas of the eight tools that need sign-in were not checked over a signed-in connection; a signed-in client receives them through `tools/list`.
- No client (Claude, Cursor / Grok Build, ChatGPT, Grok) has been clicked through against the server. `npm run smoke:live` runs the official MCP SDK client against the live endpoints without credentials; see `docs/SMOKE.md`. That does not replace a test inside the apps.
- The form confirmation 'tested locally and in the app' has not been ticked: the click paths have not been tested yet.

<!-- legacy:start -->
Earlier versions of this file pointed to the self-hosted server at `https://mcp.mos-systems.ch/mcp` (code under `src/`, API key only, different tool names). That server is legacy and is not part of this submission. The mapping from the old to the official tool names is in the README section «Eigenbau (Legacy)».
<!-- legacy:end -->

## How to test it (long form)

```text
How to test it

1. Server: https://mos-systems.ch/mcp (Streamable HTTP). Without an account use the
   free profile https://mos-systems.ch/mcp/free (10 calls per minute, 100 per day per IP).
2. Metadata, no sign-in: curl -s https://mos-systems.ch/mcp/free
   Expect JSON with profile, protocol versions, limit, tools and all profile URLs.
3. initialize (no key needed):
   curl -s https://mos-systems.ch/mcp/free \
     -H 'content-type: application/json' \
     -H 'accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"review","version":"0"}}}'
   Expect serverInfo.name "mos-systems", version "1.0.0".
4. tools/list with the same headers and {"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}.
   Expect 7 tools: mos_status, mos_docs_search, mos_docs_read, mos_discover,
   mos_uid_check, mos_iban_check, mos_qr_reference, all with readOnlyHint true.
5. tools/call with the same headers (example call, not run by us), for example
   {"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"mos_uid_check","arguments":{"uid":"CHE-123.456.788"}}}
   or mos_docs_search with {"query":"QR"}.
6. OAuth discovery:
   curl -s https://mos-systems.ch/.well-known/oauth-protected-resource
   curl -s https://mos-systems.ch/.well-known/oauth-authorization-server
7. Signed in (MOS account needed; not tested over a signed-in connection): add
   https://mos-systems.ch/mcp as a remote MCP server in the client. A client that
   supports MCP sign-in should start OAuth 2 (PKCE, dynamic client registration); the
   profile metadata lists 15 tools, for example mos_whoami, mos_contacts_search,
   mos_invoices_list and mos_projects_list. Alternative: a MOS API key as
   Authorization: Bearer <key>.
8. From source: npm ci && npm run validate && npm run compare (offline, README against
   the snapshots in test/).
None of these calls changes data.
```
