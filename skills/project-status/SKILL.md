---
name: project-status
description: >
  Report the status of MOS projects and their tasks.
  Use when the user asks about Projekte, Projektstand, what is in progress, or how a project is doing.
---

# Project status

The skill `mos-projekte` is the full guide (tasks, reports, time entries, menu paths). Before you name a menu or URL, call `mos_discover` with the task in words, or `mos_docs_search` with "Projekt" and then `mos_docs_read` with the returned `id`.

Read-only. All MOS MCP tools only read. Do not delete a project. Closing or invoicing it needs an explicit yes and happens in the MOS app, not through this plugin.

Tools: `mos_projects_list` and `mos_project_get`. Both need a signed-in connection with the scope `projects:read`. They are in the profiles `full` (`https://mos-systems.ch/mcp`) and `projekte` (`https://mos-systems.ch/mcp/projekte`). The profile `projekte` has no documentation tools. There, mark menu paths as «(check)» or use the documentation profile `https://mos-systems.ch/mcp/docs` as a second connection.

## Steps

1. Call `mos_projects_list`. Filter by status or customer only as the tool schema allows, and only if the user named one. Use the paging of the tool schema.
2. List name, customer, and status from the returned rows.
3. Call `mos_project_get` for one project when the user needs the details.
4. Do not promise deadlines or progress figures the response did not contain.

Status words, according to the MOS REST API (OpenAPI of the Public API v1), not tested over a signed-in connection: `not_started`, `in_progress`, `on_hold`, `finished`, `cancelled`.

## Errors

If a call fails, report the reason the server returned and stop. HTTP 401: the connection is not signed in, or the sign-in or key is invalid; reconnect. HTTP 429: too many requests; wait. If a tool is missing from the tool list, the connection lacks the profile or the scope `projects:read`. A project that does not exist comes back as an error of the tool.

Deutsch: Nur lesen. Projektstand nur aus den gelieferten Daten, keine erfundenen Termine. Änderungen macht die Person in der MOS-App.
