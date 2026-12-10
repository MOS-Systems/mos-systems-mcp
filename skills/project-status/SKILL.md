---
name: project-status
description: >
  Report the status of MOS projects and their tasks.
  Use when the user asks about Projekte, Projektstand, what is in progress, or how a project is doing.
---

# Project status

The skill `mos-projekte` is the full guide (tasks, reports, time entries, menu paths). Call `mos_where_is` with "Projekt" before you name a menu or URL.

Read-only. Do not delete a project. Closing or invoicing it needs an explicit yes and happens in MOS, not through this plugin.

## Steps

1. Call `mos_where_is` with the project name or "Projekt", then `mos_list_projects`. Pass `status` only if the user named one (the portal shows `in_progress` as an example; other values are forwarded unchanged).
2. List name, customer, and status from the returned rows. Use `limit` and `offset` for paging.
3. Call `mos_get_project` with the `id` for one project. It returns the project with a task summary.
4. Do not promise deadlines or progress figures the response did not contain.

## Errors

HTTP 403 means the key lacks `projects:read`. HTTP 404 means the id was not found.

Deutsch: Nur lesen. Projektstand nur aus den gelieferten Daten, keine erfundenen Termine.
