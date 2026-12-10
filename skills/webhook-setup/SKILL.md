---
name: webhook-setup
description: >
  List, create, check, or deactivate MOS webhooks.
  Use when the user wants MOS to notify another system about new contacts, paid invoices, or project changes.
---

# Webhook setup

Listing is a read. Creating and deactivating are writes and need an explicit yes. `mos_delete_webhook` deactivates a subscription; it is not a licence to delete customer records. Call `mos_where_is` with "Webhook" for the developer screen (`/apps/developer`). The full safety rules are in `mos-arbeiten`.

## Steps

1. Call `mos_where_is` with "Webhook", then `mos_list_webhooks` to see existing subscriptions before you add one.
2. To add one, collect an HTTPS target URL and the events. The portal names `contact.created`, `contact.updated`, `contact.deleted`, `invoice.created`, `invoice.updated`, `invoice.paid`, `project.created`, `project.updated`.
3. Show URL and events and wait for a yes. Then call `mos_create_webhook`. An optional `secret` is forwarded to MOS for the `X-MOS-Signature: sha256=<hex>` HMAC. Do not repeat a secret back in the chat.
4. To check delivery, call `mos_list_webhook_deliveries` with the webhook `id` (optional `limit`, up to 100).
5. To stop a webhook, confirm the id and URL with the user, then call `mos_delete_webhook`. MOS deactivates the subscription and deliveries stop.

Scopes: `webhooks:read` for reading, `webhooks:write` for creating and deactivating.

Deutsch: Erst auflisten. Anlegen und Deaktivieren nur nach ausdrücklichem Ja. Ein Geheimnis nie im Chat wiederholen.
