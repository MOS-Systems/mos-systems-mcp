---
name: crm-lookup
description: >
  Look up a person or company in MOS Systems CRM before answering who a customer is.
  Use when the user asks for a contact, address, phone, email, or says "such im CRM" / "find the customer".
---

# CRM lookup

The skill `mos-crm` is the full guide (menu, address, the new-customer form, archive instead of delete). Follow it. This file keeps the short read sequence.

Search MOS before you answer questions about a customer. Do not invent contacts. Before you name a menu or URL, call `mos_docs_search` with "Kunde" and then `mos_docs_read` with the returned `id`; in the profile `full` also `mos_discover` with the task in words (for example "Kunde suchen").

Tools: `mos_contacts_search` and `mos_contact_get`. Both need a signed-in connection with the scope `contacts:read`. They are in the profiles `full` (`https://mos-systems.ch/mcp`) and `crm` (`https://mos-systems.ch/mcp/crm`), not in the free profile.

## Steps

1. Call `mos_contacts_search` with the name, company, or email the user gave. Use filters and paging as the tool schema defines them, and keep the result small.
2. If several rows match, show the distinguishing fields that came back (for example name, company, email, id) and ask which one. Use the paging of the tool schema for the next page.
3. Call `mos_contact_get` for the chosen contact when the user needs the full record.
4. Quote only fields that came back from the tool.

## Errors

- HTTP 401: the connection is not signed in, or the sign-in or key is invalid. Ask the user to reconnect (OAuth in the browser, or a key from the developer portal `https://mos-systems.ch/apps/developer`) and stop. Never ask for the key in the chat.
- HTTP 429: too many requests. Wait, do not retry in a loop.
- If a tool is missing from the tool list, the connection lacks the profile or the scope `contacts:read`.
- A contact that does not exist comes back as an error of the tool.
- For any other error, report the reason the server returned and stop.

All MOS MCP tools only read. This plugin does not create, change, or delete contacts. Do that in the MOS app.

Deutsch: Erst suchen (`mos_contacts_search`), dann lesen (`mos_contact_get`). Nur Felder nennen, die MOS geliefert hat. Kontakte werden über dieses Plugin nicht geändert, das geschieht in der MOS-App.
