---
name: prepare-offer-draft
description: >
  Prepare a MOS offer draft (Offerte / estimate) from a customer and line items.
  Use when the user wants an Offerte, Angebot, quote, or estimate, and not a sent invoice.
---

# Prepare an offer draft

MOS calls offers "Offerten" and the API surface observed in the web app is `estimates`. This skill creates a draft only. It does not email the offer and does not convert it to an invoice.

## Steps

1. Find the customer with `mos_search_contacts` or ask for `client_id` if the user already has it.
2. Collect title, currency (default CHF), and lines: description, quantity, unit price, and VAT percent when the user knows it (Swiss rates in the product include 8.1%, 2.6%, 3.8%).
3. Show the draft in a short table and ask for confirmation.
4. Call `mos_create_offer_draft` only after a yes. The tool sends `status: "draft"`.
5. Read back the id MOS returned. If MOS rejects the body, report the error. Do not retry with invented field names. The assumed JSON fields are listed in the tool description and in `src/endpoints.ts`.

Deutsch: Offerte nur als Entwurf anlegen, Beträge in CHF, MwSt nur wenn genannt, Versand nicht auslösen.
