---
name: mos-answer
description: >
  Ask MOS.Answer, the assistant built into MOS, a question about the user's own business data.
  Use when the user explicitly wants MOS.Answer, or asks something the other MOS tools cannot answer.
---

# MOS.Answer

`mos_chat` spends MOS.Answer credits. Treat every call as a paid action. Where the MOS.Answer symbol sits in a list is `mos_where_is` with "MOS.Answer". There is no fixed app path.

## Steps

1. Prefer the read tools (contacts, invoices, projects) and `mos_where_is` when they can answer the question.
2. If MOS.Answer is needed, call `mos_get_answer_billing` to check the credit, and tell the user that the question will use credit.
3. Send the question with `mos_chat` only after the user agrees. Pass the user's question in `message`.
4. Show the `answer` from the response. If `meta.cost_credits` is present, mention the cost.

## Errors

HTTP 402 means no credit or no plan. HTTP 403 means the key lacks `answer:chat` (or `billing:read` for the balance).

Deutsch: MOS.Answer kostet Guthaben. Erst Guthaben prüfen und Zustimmung holen, dann fragen.
