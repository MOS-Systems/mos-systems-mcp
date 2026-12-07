---
name: crm-lookup
description: >
  Look up a person or company in MOS Systems CRM before answering who a customer is.
  Use when the user asks for a contact, address, phone, email, or says "such im CRM" / "find the customer".
---

# CRM lookup

Search MOS before you answer questions about a customer. Do not invent contacts.

## Steps

1. Call `mos_search_contacts` with the name, company, or email the user gave.
2. If several rows match, show the distinguishing fields (name, company, email, id) and ask which one.
3. Call `mos_get_contact` for the chosen id when the user needs the full record.
4. Quote only fields that came back from the tool. If the tool returns 404 or `missing_api_key`, say so and stop. Do not guess another URL. Paths live in `src/endpoints.ts`.

## Writes

Creating or changing a contact uses `mos_create_contact` or `mos_update_contact`. Repeat the fields you will send and wait for an explicit yes. An update overwrites stored fields.

Deutsch: Erst suchen, dann lesen. Nichts erfinden. Schreiben nur nach ausdrücklichem Ja.
