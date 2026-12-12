---
name: daily-briefing
description: >
  Build a short MOS daily briefing from open invoices and running projects.
  Use when the user asks for a Tagesübersicht, daily briefing, or "what needs attention in MOS?".
---

# Daily briefing

Use read tools only. Do not call `mos_chat` and do not change webhooks during a briefing.

## Steps

1. Call `mos_get_me` first. It shows which scopes and modules the key has, so you know which lists you can read.
2. Call `mos_list_invoices` with `status: 1` (open) and `status: 3` (partial), each with a small `limit` (for example 20).
3. Call `mos_list_projects` with `status: "in_progress"` and a small `limit`.
4. Write two short sections: invoices that need attention, projects in progress. Use only rows the tools returned. Use `meta.total` for counts.
5. If a list fails with HTTP 402 or 403, say which module or scope is missing and skip that section.
6. Offer to open a single record (`mos_get_invoice`, `mos_get_project`) instead of dumping every field.

Deutsch: Kurze Tagesübersicht nur aus gelesenen Daten. Fehlende Module oder Scopes benennen, nicht raten.
