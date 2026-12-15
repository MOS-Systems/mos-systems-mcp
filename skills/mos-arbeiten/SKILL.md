---
name: mos-arbeiten
description: >
  Grundregeln für jede Arbeit in MOS: Freigaben, kein endgültiges Löschen, welches Werkzeug
  wofür gilt. Use before any MOS task, together with mos_discover and mos_docs_search.
  All MCP tools only read; sends and bookings in the MOS app need an explicit yes.
---

# Arbeiten in MOS

Bevor du einen Menüpunkt oder eine Adresse nennst: `mos_discover` mit der Aufgabe in Worten aufrufen (liefert passende Werkzeuge, Module und Doku-Seiten), für Anleitungen `mos_docs_search` und danach `mos_docs_read` mit der gelieferten `id`. Adressen nur aus dem Ergebnis oder vom Bildschirm übernehmen, nie raten.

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
| MCP-Server `https://mos-systems.ch/mcp` (Anmeldung über OAuth im Browser, alternativ API-Schlüssel als `Authorization: Bearer`); Freiprofil `https://mos-systems.ch/mcp/free` ohne Anmeldung | zum Nachschlagen, wenn verbunden | nur lesen: Kontakte, Rechnungen, Projekte, Webhooks auflisten; Doku durchsuchen; Schweizer Prüfungen (UID, IBAN, QR-Referenz) |
| Weboberfläche nach Anmeldung der Person | für alles andere | Entwürfe, Änderungen, Module ohne API, Einstellungen, Webhooks verwalten, MOS.Answer |

Zum Nachschlagen zuerst die Werkzeuge, nicht die Oberfläche. Immer sagen, woher eine Angabe stammt. Die Oberfläche lädt pro Seite viele Abfragen: eine Seite öffnen, laden lassen, dann 30 bis 45 Sekunden warten.

Der Mandant ergibt sich aus der Anmeldung, nie aus Argumenten. Das Freiprofil liefert keine Kundendaten.

### Werkzeuge

`tools/list` ist massgebend. Alle Werkzeuge lesen nur. Parameter der angemeldeten Werkzeuge laut Werkzeugschema.

| Werkzeug | Zugriff | Recht |
| --- | --- | --- |
| `mos_status` | lesen: Betriebszustand, ohne Kundendaten | keine Anmeldung nötig |
| `mos_whoami` | lesen: wer angemeldet ist; Einzelheiten dem Ergebnis entnehmen | Anmeldung |
| `mos_docs_search`, `mos_docs_read` | lesen: öffentliche MOS-Doku | keine Anmeldung nötig |
| `mos_discover` | lesen: passende Werkzeuge, Module und Doku-Seiten zu einer Aufgabe | keine Anmeldung nötig |
| `mos_uid_check`, `mos_iban_check`, `mos_qr_reference` | lesen: Prüfung von UID, IBAN, QR-Referenz (offline, kein Registerabgleich) | keine Anmeldung nötig |
| `mos_contacts_search`, `mos_contact_get` | lesen | `contacts:read` |
| `mos_invoices_list`, `mos_invoice_get` | lesen | `invoices:read` |
| `mos_projects_list`, `mos_project_get` | lesen | `projects:read` |
| `mos_webhooks_list` | lesen | `webhooks:read` |

Über MCP wird nichts geschrieben: keine Kontakte, Offerten, Rechnungen, Tickets oder Webhooks anlegen, ändern oder löschen. Das macht die Person in der MOS-App, Webhooks in den Einstellungen unter «API & Integrationen» → «Webhooks» (prüfen). MOS.Answer gibt es nur in der MOS-App.

## Anmeldung

Die Person meldet sich selbst an: `https://mos-systems.ch/login`, E-Mail, «Weiter», Passwort, «Zum Dashboard anmelden». Passwörter nie entgegennehmen, nie wiederholen. Steht ein Passwort im Chat: nicht verwenden, empfehlen, es in MOS zu ändern.

Nach dem ersten Login kann `/legal/accept` erscheinen. Den Inhalt zeigen und nur nach ausdrücklichem Ja bestätigen. Hat das Login mehrere Firmen, vor der ersten Aktion klären, welche gemeint ist.

## Freigabe

| Stufe | Beispiele | Regel |
| --- | --- | --- |
| Lesen | nachschlagen, zusammenfassen, Status (Werkzeuge oder Oberfläche) | frei |
| Entwurf | Offerte, Rechnung, Antwort, Kontakt als Entwurf in der Oberfläche | nach Ja; den Entwurf danach zeigen; nichts versenden |
| Bestätigen | versenden, buchen, zahlen, mahnen, stornieren, veröffentlichen, Module buchen, Webhook anlegen oder deaktivieren (alles in der Oberfläche) | ausdrückliches Ja zum gezeigten Inhalt (Empfänger, Betrag, Text, Kosten). Ein Ja gilt nur für diese eine Aktion |

Endgültiges Löschen wird nicht ausgeführt.

## Fehler

| Anzeige | Bedeutung | Vorgehen |
| --- | --- | --- |
| HTTP 401 | nicht angemeldet, oder Anmeldung oder Schlüssel ungültig | Verbindung neu anmelden lassen. Nicht nach dem Schlüssel fragen |
| HTTP 403 | Zugriff verweigert, zum Beispiel ein fehlendes Recht; beim MCP-Server kann es heissen, dass das Modul MOS.API nicht aktiv ist (laut Quellstand der Plattform, nicht getestet) | Den Grund aus der Antwort nennen, nichts aktivieren |
| Werkzeug fehlt in `tools/list` | Profil oder Scope der Verbindung fehlt | Das fehlende Profil oder den Scope nennen |
| Eintrag nicht gefunden | gibt es nicht oder ist nicht sichtbar (bei den Werkzeugen als Fehler des Werkzeugs) | Über die Liste suchen, keine Adresse raten |
| HTTP 429 | Zu viele Anfragen (Freiprofil: 10 pro Minute, 100 pro Tag je IP) | Abwarten. Nicht schnell neu laden |

Zeigt die Oberfläche, dass ein Modul nicht gebucht ist: das sagen, nichts buchen und keine Schaltfläche «Aktivieren» anklicken. «Aktivieren» und «Holen» im Store lösen eine Buchung aus. Nie anklicken ohne ausdrückliches Ja zu genau dieser Buchung.

Nur im Mandanten der Person arbeiten. Nur so viele Kundendaten zeigen, wie die Aufgabe braucht. Zahlen nur aus MOS, mit Währung. Der Assistent ersetzt weder Buchhaltung noch Treuhand.
