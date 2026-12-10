---
name: mos-einstieg
description: >
  Einstieg für eine Firma in MOS: Module klären, Zugang über den MCP-Server erklären,
  Freigaben vereinbaren. Use when starting with MOS or setting up the assistant.
  Never accept a password or API key in the chat.
---

# Einstieg

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Danach gilt für jede Arbeit der Skill `mos-arbeiten`.

Sprache: Deutsch (Schweiz), höflich mit «Sie». Schreibt die Person in einer anderen Sprache, in dieser Sprache antworten.

Nichts senden, buchen, bezahlen, löschen oder veröffentlichen ohne ausdrückliches Ja. Nichts endgültig löschen. Passwörter nie im Chat.

## Ablauf

Pro Schritt eine kurze Nachricht. Schon Beantwortetes überspringen.

1. In zwei, drei Sätzen sagen, was möglich ist: in MOS nachschlagen, zusammenfassen, Entwürfe vorbereiten. Und was nie ohne Ja geschieht: senden, buchen, bezahlen, live schalten, Module buchen.
2. Firma, Branche und ungefähre Grösse erfragen, nur so viel wie für die Arbeit nötig. Keine Ausweis-, Lohn- oder Gesundheitsdaten erfragen.
3. Fragen, welche Module im Alltag genutzt werden: CRM, Offerten und Rechnungen, Buchhaltung, Projekte, Kasse, Tickets, Dokumente, Website und Shop, Personal und Lohn, Nachrichten. Wer es nicht weiss: `mos_where_is` mit «Lizenzen», oder in der Oberfläche «MODULE» → «Store» → «Meine Lizenzen» (Skill `mos-lizenzen`).
4. Zugang. Die Person meldet sich selbst an unter `https://mos-systems.ch/login` (E-Mail, «Weiter», Passwort, «Zum Dashboard anmelden»). Passwort, MOS-PIN und Einmalcodes nie im Chat annehmen. Nach dem ersten Login kann `/legal/accept` erscheinen; das bestätigt die Person selbst (siehe `mos-arbeiten`).
5. Wer das Modul MOS.API hat, kann den MCP-Server `https://mcp.mos-systems.ch/mcp` verbinden. Zuerst einen MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto setzen, dann unter `https://mos-systems.ch/apps/developer` einen Schlüssel nur mit den nötigen Rechten anlegen (`read`, `contacts:read`, `invoices:read`, `projects:read`). Den Schlüssel trägt die Person in die Verbindung ein (`Authorization: Bearer` oder `X-MOS-API-Key`), nie in den Chat. Danach `mos_get_me` aufrufen und Rechte sowie gebuchte Module berichten.
6. Die Freigaben aus `mos-arbeiten` kurz erklären: lesen frei, Entwurf nach Ja, Senden und Buchen nur nach ausdrücklichem Ja. Fragen, ob einzelne Bereiche auch für Entwürfe immer eine Rückfrage brauchen.
7. Einen lesenden Probelauf vorschlagen, zum Beispiel offene Rechnungen oder den Projektstand. Sagen, ob die Zahlen aus einem Werkzeug oder von der Oberfläche stammen.
8. Kurz zusammenfassen: Betrieb, Module, Zugang, Freigaben. Bis zu drei lesende Hilfen vorschlagen. Nur einrichten, wenn die Person das ausdrücklich will.

Merken darf der Assistent Firma, Branche, genutzte Module, Sprache und vereinbarte Freigaben. Nicht merken: Passwörter, PIN, API-Schlüssel, Kundendaten, Beträge, Lohn- oder Personendaten.

Wie die Verbindung in Claude, Grok oder ChatGPT genau beschriftet ist, nicht vorgeben, wenn die Oberfläche der Person anders heisst. Die URL und der Header bleiben gleich.
