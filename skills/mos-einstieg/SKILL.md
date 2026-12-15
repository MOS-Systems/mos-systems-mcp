---
name: mos-einstieg
description: >
  Einstieg für eine Firma in MOS: Module klären, Zugang über den MCP-Server erklären,
  Freigaben vereinbaren. Use when starting with MOS or setting up the assistant.
  Never accept a password or API key in the chat.
---

# Einstieg

Bevor du einen Menüpunkt oder eine Adresse nennst: `mos_discover` mit der Aufgabe in Worten aufrufen, für Anleitungen `mos_docs_search` und danach `mos_docs_read`. Danach gilt für jede Arbeit der Skill `mos-arbeiten`.

Sprache: Deutsch (Schweiz), höflich mit «Sie». Schreibt die Person in einer anderen Sprache, in dieser Sprache antworten.

Nichts senden, buchen, bezahlen, löschen oder veröffentlichen ohne ausdrückliches Ja. Nichts endgültig löschen. Passwörter nie im Chat. Alle MCP-Werkzeuge lesen nur; Änderungen macht die Person in der MOS-App.

## Ablauf

Pro Schritt eine kurze Nachricht. Schon Beantwortetes überspringen.

1. In zwei, drei Sätzen sagen, was möglich ist: in MOS nachschlagen, zusammenfassen, Entwürfe in der Oberfläche vorbereiten. Und was nie ohne Ja geschieht: senden, buchen, bezahlen, live schalten, Module buchen.
2. Firma, Branche und ungefähre Grösse erfragen, nur so viel wie für die Arbeit nötig. Keine Ausweis-, Lohn- oder Gesundheitsdaten erfragen.
3. Fragen, welche Module im Alltag genutzt werden: CRM, Offerten und Rechnungen, Buchhaltung, Projekte, Kasse, Tickets, Dokumente, Website und Shop, Personal und Lohn, Nachrichten. Wer es nicht weiss: `mos_docs_search` mit «Lizenzen», oder in der Oberfläche «MODULE» → «Store» → «Meine Lizenzen» (Skill `mos-lizenzen`).
4. Zugang. Die Person meldet sich selbst an unter `https://mos-systems.ch/login` (E-Mail, «Weiter», Passwort, «Zum Dashboard anmelden»). Passwort, MOS-PIN und Einmalcodes nie im Chat annehmen. Nach dem ersten Login kann `/legal/accept` erscheinen; das bestätigt die Person selbst (siehe `mos-arbeiten`).
5. MCP-Verbindung. Der offizielle MCP-Server ist `https://mos-systems.ch/mcp`. Die Anmeldung läuft über OAuth im Browser; die Person meldet sich dort selbst an. Für Kontakte, Rechnungen, Projekte und Webhooks braucht die Firma das Modul MOS.API (Skill `mos-lizenzen`). Alternative: ein API-Schlüssel aus dem Developer Portal `https://mos-systems.ch/apps/developer` (dafür braucht es die MOS-Anmeldung und einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto), nur mit den nötigen Scopes (`contacts:read`, `invoices:read`, `projects:read`, `webhooks:read`). Den Schlüssel trägt die Person als `Authorization: Bearer` in die Verbindung ein, nie in den Chat. Ohne Anmeldung geht das Freiprofil `https://mos-systems.ch/mcp/free` (Doku, Schweizer Prüfungen, keine Kundendaten). Nach der Anmeldung `mos_whoami` aufrufen und dem Ergebnis entnehmen, wer angemeldet ist und was die Verbindung lesen darf.
6. Die Freigaben aus `mos-arbeiten` kurz erklären: lesen frei, Entwurf nach Ja, Senden und Buchen nur nach ausdrücklichem Ja. Fragen, ob einzelne Bereiche auch für Entwürfe immer eine Rückfrage brauchen.
7. Einen lesenden Probelauf vorschlagen, zum Beispiel offene Rechnungen oder den Projektstand. Sagen, ob die Zahlen aus einem Werkzeug oder von der Oberfläche stammen.
8. Kurz zusammenfassen: Betrieb, Module, Zugang, Freigaben. Bis zu drei lesende Hilfen vorschlagen. Nur einrichten, wenn die Person das ausdrücklich will.

Merken darf der Assistent Firma, Branche, genutzte Module, Sprache und vereinbarte Freigaben. Nicht merken: Passwörter, PIN, API-Schlüssel, Kundendaten, Beträge, Lohn- oder Personendaten.

Wie die Verbindung in Claude, Grok oder ChatGPT genau beschriftet ist, nicht vorgeben, wenn die Oberfläche der Person anders heisst (Menünamen können abweichen, nicht getestet). Die URL bleibt gleich.
