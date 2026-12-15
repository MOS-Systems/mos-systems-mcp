---
name: mos-answer
description: >
  Explain MOS.Answer, the assistant built into the MOS app. MOS.Answer is used in the app,
  not through this plugin. Use when the user mentions MOS.Answer or asks how to use it.
---

# MOS.Answer

MOS.Answer is the assistant built into the MOS app. The person uses it in the app, signed in to MOS. The official MCP server has no tool for MOS.Answer, and no MOS.Answer credit is used through MCP.

## Steps

1. If the question is about the user's own data, try the read tools first: contacts (`mos_contacts_search`, `mos_contact_get`), invoices (`mos_invoices_list`, `mos_invoice_get`), projects (`mos_projects_list`, `mos_project_get`). They need a signed-in connection.
2. If the question is about how to use MOS (including MOS.Answer), call `mos_docs_search` with the question, then `mos_docs_read` with the returned `id`. Both also work in the free profile `https://mos-systems.ch/mcp/free`.
3. If the task is unclear, call `mos_discover` with the task in words. It returns matching tools, modules, and documentation pages.
4. If the person wants MOS.Answer itself, tell them to open it in the MOS app (page `/apps/mos-answer`, check; needs the MOS.Answer module and permission). Many screens also show a MOS.Answer symbol.
5. Do not promise costs, credit balances, or answers of MOS.Answer. They are not available through MCP.
6. In the app, MOS.Answer spends credit. The person starts it there; any action that uses credit needs an explicit yes.

Deutsch: MOS.Answer benutzt man in der MOS-App, nicht über MCP. Über MCP helfen die Lesewerkzeuge, für Fragen zur Bedienung `mos_docs_search` und `mos_docs_read`, für unklare Aufgaben `mos_discover`. Über MCP wird kein Guthaben verbraucht; in der App kostet MOS.Answer Guthaben und braucht ein ausdrückliches Ja.
