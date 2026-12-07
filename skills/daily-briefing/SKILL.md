---
name: daily-briefing
description: >
  Build a short MOS daily briefing from health, open invoices, projects, and tickets.
  Use when the user asks for a Tagesübersicht, daily briefing, or "what needs attention in MOS?".
---

# Daily briefing

Use read tools only. Do not create documents during a briefing.

## Steps

1. Call `mos_health` first. If the platform is down, say so and stop calling tenant tools.
2. If a MOS API key is available, call `mos_list_invoices`, `mos_list_projects`, and `mos_list_tickets` with a small `limit` (for example 20).
3. Group the briefing into three short sections: invoices, projects, tickets. Use only rows the tools returned. If a list fails because the path is unknown, say which tool failed and that the route is configured in `src/endpoints.ts`.
4. Do not invent totals. If the payload has no amount, do not sum one.
5. Offer to open a single record (`mos_get_invoice`, `mos_get_project`, `mos_get_ticket`) instead of dumping every field.

Deutsch: Kurze Tagesübersicht nur aus gelesenen Daten. Keine Entwürfe anlegen. Fehlende Pfade als Annahme benennen, nicht raten.
