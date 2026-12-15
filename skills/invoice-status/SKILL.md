---
name: invoice-status
description: >
  Check MOS invoices and their payment status (open, paid, partial, overdue, cancelled, draft).
  Use when the user asks about Rechnungen, offene Posten, unpaid invoices, or whether a customer has paid.
---

# Invoice status

The skill `mos-offerten-rechnungen` is the full guide (quotes, dunning, QR slip, where the screens are). Follow it for anything beyond a status check. Before you name a menu or URL, call `mos_discover` with the task in words, or `mos_docs_search` with "Rechnung" or "Mahnung" and then `mos_docs_read` with the returned `id`.

Read-only. All MOS MCP tools only read. This plugin does not create, send, or book invoices and does not produce the Swiss QR slip. That happens in the MOS app, and only after an explicit yes.

Tools: `mos_invoices_list` and `mos_invoice_get`. Both need a signed-in connection with the scope `invoices:read`. They are in the profiles `full` (`https://mos-systems.ch/mcp`) and `finanzen` (`https://mos-systems.ch/mcp/finanzen`). The profile `finanzen` has no documentation tools. There, mark menu paths as «(check)» or use the documentation profile `https://mos-systems.ch/mcp/docs` as a second connection.

## Steps

1. Call `mos_invoices_list`. Filter by status, customer, or period only as the tool schema allows, and use its paging.
2. Show number, customer, total, currency, and status from the returned rows. Use only fields that came back.
3. Call `mos_invoice_get` for one invoice when the user needs the details.
4. Add up amounts only from returned values and say which currency they are in. Do not mix currencies.

Status values, according to the MOS REST API (OpenAPI of the Public API v1), not tested over a signed-in connection: `1` open (unpaid), `2` paid, `3` partially paid (partial), `4` overdue, `5` cancelled, `6` draft. Open items are `1`, `3` and `4`. If the tool returns a status label, prefer the label.

## Swiss checks without sign-in

These tools are also in the free profile `https://mos-systems.ch/mcp/free` and need no sign-in:

- `mos_qr_reference`: check a reference (`mode` `validate`, `reference`) or build one from a document number (`mode` `create`, `type` `QRR` or `SCOR`, `source`).
- `mos_iban_check`: check an IBAN (`iban`, with or without spaces); it also recognises a QR-IBAN.

They check format and check digits only. They do not tell whether an invoice was paid.

## Errors

If a call fails, report the reason the server returned and stop. HTTP 401: the connection is not signed in, or the sign-in or key is invalid; reconnect. HTTP 429: too many requests; wait. If a tool is missing from the tool list, the connection lacks the profile or the scope `invoices:read`. An invoice that does not exist comes back as an error of the tool.

Deutsch: Nur lesen. Status laut MOS-REST-API (OpenAPI der Public-API v1), nicht über eine angemeldete Verbindung getestet: 1 offen, 2 bezahlt, 3 teilweise bezahlt, 4 überfällig, 5 storniert, 6 Entwurf. Keine Rechnung anlegen, versenden oder verbuchen; das geschieht in der MOS-App.
