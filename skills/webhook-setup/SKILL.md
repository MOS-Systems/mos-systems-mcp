---
name: webhook-setup
description: >
  List existing MOS webhooks and explain them. Creating, checking delivery, or deactivating
  a webhook happens in the MOS app (settings), not through this plugin.
  Use when the user asks about MOS webhooks or wants MOS to notify another system.
---

# Webhook setup

All MOS MCP tools only read. The official server can list webhooks with `mos_webhooks_list`. It cannot create, test, check delivery of, or deactivate a webhook. That happens in the MOS app under Settings → «API & Integrationen» → tab «Webhooks» (check; address `/einstellungen?area=integrations&tab=webhooks`), or through the MOS REST API with a key from the developer portal `https://mos-systems.ch/apps/developer` (scope `webhooks:write`). The full safety rules are in `mos-arbeiten`.

`mos_webhooks_list` needs a signed-in connection with the scope `webhooks:read`. It is only in the profile `full` (`https://mos-systems.ch/mcp`).

## Steps

1. Call `mos_webhooks_list` to see the existing subscriptions. Use filters and paging only as the tool schema defines them.
2. Explain what came back: target, events, state, as far as the tool returned them. Do not add fields the tool did not return.
3. If the user wants a new webhook, a change, a delivery check, or to stop one: send them to the MOS app, Settings → «API & Integrationen» → tab «Webhooks» (check). The person does it there, signed in to MOS. For menu details, call `mos_docs_search` with "Webhook" and then `mos_docs_read` with the returned `id`, or `mos_discover` with the task in words.
4. Help to prepare: which HTTPS target URL and which events. Take the event names from the list in the app (check); examples are `contact.created` and `invoice.paid`.
5. Never ask for a webhook secret or API key in the chat, and never repeat one.

## Errors

If a call fails, report the reason the server returned and stop. HTTP 401: the connection is not signed in, or the sign-in or key is invalid; reconnect. HTTP 429: too many requests; wait. If `mos_webhooks_list` is missing from the tool list, the connection does not use the profile `full` or lacks the scope `webhooks:read`.

Deutsch: Über MCP nur auflisten und erklären. Anlegen, Zustellung prüfen und Deaktivieren macht die Person in der MOS-App unter Einstellungen → «API & Integrationen» → Reiter «Webhooks» (prüfen). Ein Geheimnis nie im Chat verlangen oder wiederholen.
