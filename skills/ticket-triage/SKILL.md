---
name: ticket-triage
description: >
  Triage MOS support tickets: list, read, summarize, and optionally reply.
  Use when the user asks about tickets, support cases, Helpdesk, or "was ist offen?".
---

# Ticket triage

Read tools are the default. A reply is a write.

## Steps

1. Call `mos_list_tickets`. Pass `status` or `q` only if the user named them. Those query names are assumptions.
2. Summarize id, subject, status, and customer from the returned JSON. Skip fields the payload does not contain.
3. Call `mos_get_ticket` for any ticket the user wants opened.
4. To answer a ticket, draft the reply in the chat first. Call `mos_reply_ticket` only after the user approves the exact text.
5. Opening a new ticket is `mos_create_ticket` and also needs a yes.
6. Do not promise a priority or SLA that the tool response did not return.

Deutsch: Zuerst lesen und zusammenfassen. Antworten und neue Tickets nur nach Freigabe des genauen Textes.
