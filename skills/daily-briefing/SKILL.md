---
name: daily-briefing
description: >
  Build a short MOS daily briefing from open invoices and running projects.
  Use when the user asks for a Tagesübersicht, daily briefing, or "what needs attention in MOS?".
---

# Daily briefing

All MOS MCP tools only read. Where a list sits in the menu comes from `mos_discover` or `mos_docs_search` and `mos_docs_read`, and from the skills `mos-offerten-rechnungen` and `mos-projekte`. Do not guess a URL.

The briefing needs a signed-in connection: profile `full` (`https://mos-systems.ch/mcp`), or one connection each to the profiles `finanzen`, `projekte` and `crm` for the matching parts. `mos_discover` is only in `full`, `free` and `docs`. The free profile has no customer data.

## Steps

1. Call `mos_whoami` first and take from the result who is signed in and what the connection may read. Call `mos_discover` (profile `full`) or `mos_docs_search` (profiles `full` and `crm`) when the person also wants the screen.
2. Call `mos_invoices_list` (scope `invoices:read`) for the open items: open, partially paid, and overdue. Filter and page as the tool schema defines it, with a small result.
3. Call `mos_projects_list` (scope `projects:read`) for the projects in progress, again with filters and paging as the tool schema defines them.
4. If a contact matters for an item, look it up with `mos_contacts_search` (scope `contacts:read`) instead of guessing names.
5. Write two short sections: invoices that need attention, projects in progress. Use only rows the tools returned. Use counts only if the tool returned them.
6. If a list fails or its tool is missing from the tool list, say the reason the server returned, or which sign-in, profile or scope is missing, and skip that section.
7. Offer to open a single record (`mos_invoice_get`, `mos_project_get`, `mos_contact_get`) instead of dumping every field.

Deutsch: Kurze Tagesübersicht nur aus gelesenen Daten. Fehlende Anmeldung oder Scopes benennen, nicht raten.
