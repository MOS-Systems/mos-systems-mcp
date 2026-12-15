---
name: mos-support-tickets
description: >
  Support-Tickets in MOS lesen und Antworten vorbereiten. Use for Ticket, Helpdesk, Support.
  Check menu paths with mos_discover or mos_docs_search first. There is no ticket tool. Sending a reply needs an explicit yes.
  Do not open stored credentials on a ticket.
---

# Support und Tickets

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst. Was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Es gibt kein Ticket-Werkzeug (Doku nachschlagen geht über `mos_docs_search`).

Eine Antwort an die Kundschaft nur mit ausdrücklichem Ja zum gezeigten Text. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht. HTTP 429: warten.

## Wo es liegt

- «SCHNELLZUGRIFF» → «Tickets / Helpdesk» (`/support`), auch unter «HILFE & SUPPORT». Die Zahl daneben sind offene Tickets.
- Reiter «Tickets» und «Support-Postfach». Suche «Betreff suchen...», Filter «Ansicht» (zum Beispiel «Offene Tickets»), «Ticketart», «Kunden».
- Detail: `/support/<Nummer>`. Reiter «Antworten», «Chat», «Interne Notizen», «Abrechnung», «Zeiterfassung», «Aufgaben».
- Oben unter anderem «Mir zuweisen», «Rechnung erstellen», «Verlauf zusammenfassen», «Übersetzen».

SLA und Abteilungen legt die Firma selbst fest. Die Bezeichnungen vom Bildschirm übernehmen.

## Lesen

1. Ansicht «Offene Tickets» öffnen.
2. Pro Ticket Nummer, Kunde, Betreff, Priorität, Status, Zugewiesen, letzte Antwort. Nur was MOS zeigt, nicht nach eigener Dringlichkeit umsortieren, wenn eine SLA-Frist angezeigt wird: die nennen.
3. «Verlauf zusammenfassen» und «Übersetzen» können MOS.Answer-Guthaben kosten. Lieber selbst zusammenfassen oder vorher fragen (Skill `mos-answer`).
4. «Verknüpfte Zugangsdaten» nicht öffnen und nicht wiedergeben.

Öffentliche Antworten (Reiter «Antworten») und interne Notizen auseinanderhalten.

## Antwort

1. Den Text im Chat entwerfen, in der Sprache der Kundschaft, ohne Preis- oder Terminzusagen, die die Person nicht gemacht hat.
2. Sagen, ob es eine öffentliche Antwort oder eine interne Notiz wird.
3. Im Feld «Antwort schreiben» sichert MOS Entwürfe. Strg+Enter sendet sofort: diese Kombination nicht verwenden, solange kein Ja da ist.
4. «Antwort senden» oder «Senden + Gelöst» erst nach ausdrücklichem Ja zum Text und zur Schaltfläche.
5. Status ändern, zuweisen oder aus dem Ticket eine Rechnung erstellen: nur mit Ja. Eine Rechnung folgt `mos-offerten-rechnungen`. Tickets nicht löschen.

«Fernwartung» nie ohne ausdrücklichen Auftrag auslösen.
