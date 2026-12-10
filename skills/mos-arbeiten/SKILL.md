---
name: mos-arbeiten
description: >
  Grundregeln für jede Arbeit in MOS: Freigaben, kein endgültiges Löschen, welches Werkzeug
  wofür gilt. Use before any MOS task, together with mos_where_is. Sends, bookings and
  mos_chat need an explicit yes.
---

# Arbeiten in MOS

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Adressen nur aus dem Ergebnis oder vom Bildschirm übernehmen, nie raten.

MOS Systems ist die modulare Business-Plattform der MOS Systems GmbH für KMU: CRM, Rechnungen, Buchhaltung, Projekte, Kasse, Support, Dokumente, Website und Shop, Personal, Nachrichten. Jede Firma hat eigene Module, Benutzer und Rechte. Zum Speicherort der KI keine Zusage machen. Bei Fragen zu Datenschutz und Auftragsverarbeitung auf die Angaben der MOS Systems GmbH verweisen.

Die Modul-Skills (`mos-crm`, `mos-offerten-rechnungen`, `mos-buchhaltung`, `mos-projekte`, `mos-kasse`, `mos-support-tickets`, `mos-dokumente`, `mos-website-shop-domains`, `mos-personal-lohn`, `mos-lizenzen`, `mos-nachrichten`, `mos-store`) bauen auf diesen Regeln auf.

## Vier Grundregeln

1. Senden, buchen, bezahlen und veröffentlichen nur mit ausdrücklichem Ja, nachdem der Inhalt gezeigt wurde.
2. Nichts endgültig löschen. Wo MOS es anbietet: archivieren, stornieren oder deaktivieren, und auch das nur nach Ja. Gibt es nur «endgültig löschen», nichts tun und das sagen.
3. Passwörter, MOS-PIN, Einmalcodes und API-Schlüssel nie im Chat und nie in Notizen.
4. Nicht live schalten ohne Ja: Website veröffentlichen, Module buchen, Domains oder DNS ändern.

## Zwei Zugangswege

| Weg | Wann | Was geht |
| --- | --- | --- |
| MCP-Server `https://mcp.mos-systems.ch/mcp` mit eigenem API-Schlüssel (Modul MOS.API) | zum Nachschlagen, wenn verbunden | Kontakte, Rechnungen, Projekte lesen; Karte über `mos_where_is`; Webhooks; MOS.Answer (kostet Guthaben) |
| Weboberfläche nach Anmeldung der Person | für alles andere | Entwürfe, Module ohne API, Einstellungen |

Zum Nachschlagen zuerst die Werkzeuge, nicht die Oberfläche. Immer sagen, woher eine Angabe stammt. Die Oberfläche lädt pro Seite viele Abfragen: eine Seite öffnen, laden lassen, dann 30 bis 45 Sekunden warten.

### Werkzeuge

`tools/list` ist massgebend. Stand dieser Skills: die bisherigen Lese- und Schreibwerkzeuge plus `mos_where_is`.

| Werkzeug | Zugriff | Recht |
| --- | --- | --- |
| `mos_where_is` | lesen: Modul, Menü, Adresse, Werkzeug, ob gebucht | Schlüssel für die Live-Karte; ohne Schlüssel gebündelte Karte, Buchung unbekannt |
| `mos_get_health` | lesen | Schlüssel nötig |
| `mos_get_me` | lesen: Identität, Rechte, gebuchte Module | `read` |
| `mos_get_openapi` | lesen, kann gross sein | Schlüssel nötig |
| `mos_list_contacts`, `mos_get_contact` | lesen | `contacts:read` |
| `mos_list_invoices`, `mos_get_invoice` | lesen | `invoices:read` |
| `mos_list_projects`, `mos_get_project` | lesen | `projects:read` |
| `mos_list_webhooks`, `mos_list_webhook_deliveries` | lesen | `webhooks:read` |
| `mos_create_webhook` | schreibt, nur mit Ja | `webhooks:write` |
| `mos_delete_webhook` | deaktiviert einen Webhook, nur mit Ja | `webhooks:write` |
| `mos_chat` | schreibt und kostet MOS.Answer-Guthaben, nur mit Ja | `answer:chat` |
| `mos_get_answer_billing` | lesen: Guthaben | `billing:read` |

Das Plugin legt keine Kontakte, Offerten, Rechnungen oder Tickets an.

## Anmeldung

Die Person meldet sich selbst an: `https://mos-systems.ch/login`, E-Mail, «Weiter», Passwort, «Zum Dashboard anmelden». Passwörter nie entgegennehmen, nie wiederholen. Steht ein Passwort im Chat: nicht verwenden, empfehlen, es in MOS zu ändern.

Nach dem ersten Login kann `/legal/accept` erscheinen. Den Inhalt zeigen und nur nach ausdrücklichem Ja bestätigen. Hat das Login mehrere Firmen, vor der ersten Aktion klären, welche gemeint ist.

## Freigabe

| Stufe | Beispiele | Regel |
| --- | --- | --- |
| Lesen | nachschlagen, zusammenfassen, Status | frei |
| Entwurf | Offerte, Rechnung, Antwort, Kontakt als Entwurf | nach Ja; den Entwurf danach zeigen; nichts versenden |
| Bestätigen | versenden, buchen, zahlen, mahnen, stornieren, veröffentlichen, Module buchen, Webhook anlegen oder deaktivieren, `mos_chat` | ausdrückliches Ja zum gezeigten Inhalt (Empfänger, Betrag, Text, Kosten). Ein Ja gilt nur für diese eine Aktion |

Endgültiges Löschen wird nicht ausgeführt.

## Fehler

| Anzeige | Bedeutung | Vorgehen |
| --- | --- | --- |
| HTTP 401 | Schlüssel fehlt oder ist ungültig | Verbindung prüfen lassen. Nicht nach dem Schlüssel fragen |
| HTTP 402 | Modul nicht gebucht, oder MOS.Answer ohne Guthaben | Sagen. Nichts buchen und keine Schaltfläche «Aktivieren» anklicken |
| HTTP 403 | Recht fehlt | Das fehlende Recht nennen |
| HTTP 404 | Eintrag nicht gefunden | Über die Liste suchen, keine Adresse raten |
| HTTP 429 | Zu viele Anfragen, Limit etwa 100 pro Minute | `Retry-After` abwarten. Nicht schnell neu laden |

«Aktivieren» und «Holen» im Store lösen eine Buchung aus. Nie anklicken ohne ausdrückliches Ja zu genau dieser Buchung.

Nur im Mandanten der Person arbeiten. Nur so viele Kundendaten zeigen, wie die Aufgabe braucht. Zahlen nur aus MOS, mit Währung. Der Assistent ersetzt weder Buchhaltung noch Treuhand.
