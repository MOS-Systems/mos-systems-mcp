---
name: project-status
description: >
  Report the status of MOS projects and their tasks.
  Use when the user asks about Projekte, Projektstand, what is in progress, or how a project is doing.
---

# Project status

Read-only.

## Steps

1. Call `mos_list_projects`. Pass `status` only if the user named one (the portal shows `in_progress` as an example; other values are forwarded unchanged).
2. List name, customer, and status from the returned rows. Use `limit` and `offset` for paging.
3. Call `mos_get_project` with the `id` for one project. It returns the project with a task summary.
4. Do not promise deadlines or progress figures the response did not contain.

## Errors

HTTP 403 means the key lacks `projects:read`. HTTP 404 means the id was not found.

Deutsch: Nur lesen. Projektstand nur aus den gelieferten Daten, keine erfundenen Termine.
