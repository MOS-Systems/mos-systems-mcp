---
name: prepare-invoice-draft
description: >
  Prepare a draft MOS invoice (QR-Rechnung) without sending it or recording payment.
  Use when the user wants a Rechnung, invoice, or QR-bill draft.
---

# Prepare an invoice draft

The Swiss QR slip is produced by MOS after a real invoice exists. This skill only creates a draft. It does not send email, record a payment, or download the PDF.

## Steps

1. Resolve the customer (`mos_search_contacts`) unless the user passed `client_id`.
2. List lines with description, quantity, unit price, and VAT percent when provided. Default currency is CHF.
3. Show the draft and the sentence: "This creates a draft only. MOS will not send it and will not issue the QR slip from this call."
4. After an explicit yes, call `mos_create_invoice_draft`.
5. Then call `mos_get_invoice` with the returned id if the user wants to see what MOS stored.
6. On 404, tell the user the invoice path is an unverified assumption in `src/endpoints.ts`. Do not invent `/api/...` alternatives.

Deutsch: Nur Entwurfs-Rechnung. Kein E-Mail-Versand, keine Zahlung, kein QR-Zahlschein aus diesem Plugin.
