---
name: invoice-status
description: >
  Check MOS invoices and their payment status (open, paid, partial, overdue, cancelled, draft).
  Use when the user asks about Rechnungen, offene Posten, unpaid invoices, or whether a customer has paid.
---

# Invoice status

The skill `mos-offerten-rechnungen` is the full guide (quotes, dunning, QR slip, where the screens are). Follow it for anything beyond a status check. Call `mos_where_is` with "Rechnung" or "Mahnung" before you name a menu or URL.

Read-only. This plugin does not create, send, or book invoices and does not produce the Swiss QR slip. That happens in MOS, and only after an explicit yes.

## Steps

1. Call `mos_where_is` with the task, then `mos_list_invoices`. Filter with `status` when the user names one: `1` unpaid, `2` paid, `3` partial, `4` overdue, `5` cancelled, `6` draft. Open items are `1`, `3` and `4`. Add `limit` and `offset` for paging.
2. Show number, customer, total, currency, and status from the returned rows. The documented example object has `id`, `number`, `status`, `status_label`, `total`, `currency`.
3. Call `mos_get_invoice` with the `id` for one invoice with its line items.
4. Add up amounts only from returned values and say which currency they are in. Do not mix currencies.

## Errors

HTTP 401 means the key is missing or invalid. HTTP 402 means the module is not booked in MOS. HTTP 403 means the key lacks `invoices:read`.

Deutsch: Nur lesen. Status 1 offen, 2 bezahlt, 3 teilweise bezahlt, 4 überfällig, 5 storniert, 6 Entwurf. Keine Rechnung anlegen, versenden oder verbuchen.
