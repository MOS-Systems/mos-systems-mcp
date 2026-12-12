---
name: crm-lookup
description: >
  Look up a person or company in MOS Systems CRM before answering who a customer is.
  Use when the user asks for a contact, address, phone, email, or says "such im CRM" / "find the customer".
---

# CRM lookup

Search MOS before you answer questions about a customer. Do not invent contacts.

## Steps

1. Call `mos_list_contacts` with `q` set to the name, company, or email the user gave. Use a small `limit` (for example 10).
2. The answer has the form `{ data, meta: { total, limit, offset } }`. If several rows match, show the distinguishing fields (name, company, email, id) and ask which one. Use `offset` for the next page.
3. Call `mos_get_contact` with the chosen `id` when the user needs the full record.
4. Quote only fields that came back from the tool.

## Errors

- HTTP 401: the key is missing or invalid. Point the user to the MOS developer portal and stop.
- HTTP 403: the key lacks the `contacts:read` scope.
- HTTP 404: that id does not exist.

This plugin reads contacts. It does not create, change, or delete them. Do that in MOS itself.

Deutsch: Erst suchen, dann lesen. Nur Felder nennen, die MOS geliefert hat. Kontakte werden über dieses Plugin nicht geändert.
