# Marketplace submission

Use these values on the Grok form (<https://grok.com/marketplace/submit-a-plugin>) and the Cursor form (<https://cursor.com/marketplace/publish>). Do not invent a live MCP host. Deploy this repository first, then paste the resulting `https://<host>/mcp` URL. This repository does not provision DNS or a public host.

## Form values

| Field | Value |
| --- | --- |
| Organization | MOS Systems GmbH |
| Handle | mos-systems |
| Email | martin@musaj.com |
| Website | https://mos-systems.ch |
| Logo | https://mos-systems.ch/icon.png |
| Logo file in this repo | `assets/logo.png` (same 1024×1024 icon) |
| Targets | Grok Bot and Cursor |
| One-line description | Swiss business software for Grok and Cursor: MOS Systems CRM, offers, QR-invoices, projects, and tickets via your API key. |
| German one-line (if the form has a locale) | MOS Systems für Grok und Cursor: CRM, Offerten, QR-Rechnungen, Projekte und Tickets mit eigenem API-Schlüssel. |
| MCP server URL | `https://<deployed-host>/mcp` after you deploy. Placeholder only — not live. |
| Public repository | The git URL of this project once it is pushed. This environment could not create the remote (see the build report). |
| License | MIT |
| Homepage | https://mos-systems.ch |

## Plugin files the review will open

- `.cursor-plugin/plugin.json` — Cursor / Grok Build manifest, logo, variables `MOS_MCP_URL` and `MOS_API_KEY`
- `plugin.json` — Agent Plugins manifest
- `mcp.json` — Streamable HTTP, header injection of the API key
- `skills/` — five skills
- `README.md` — install, deploy, assumptions, and the test script below

## How to test it

Copy the fenced block from the README section **How to test it** into the Grok form. It is repeated here so the form can be filled without scrolling the README.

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

## Notes for the reviewer

- Auth today is the caller's MOS API key. OAuth 2.1 metadata is implemented behind `MOS_OAUTH_ENABLED` because MOS does not publish an authorization server yet. The README lists what the MOS backend must add.
- No endpoint paths for contacts, offers, invoices, projects, or tickets are published. They live in `src/endpoints.ts` and are labeled unverified. `mos_health` is the exception.
- The server does not send invoices, record payments, or render a Swiss QR slip. Draft tools send `status: "draft"`.
