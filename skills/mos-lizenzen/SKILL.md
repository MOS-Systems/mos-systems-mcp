---
name: mos-lizenzen
description: >
  Gebuchte MOS-Module, Lizenzen und die Aktivierungsfrist nachsehen. Use for Lizenz, Modul gebucht,
  MOS.API, Store-Status. Checks mos_discover, mos_docs_search and mos_whoami. Activating a module bills the company
  and needs an explicit yes. Never type card details into the chat.
---

# Module und Lizenzen

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst; was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Für das Stöbern im Katalog gilt zusätzlich `mos-store`. Jede Buchung kostet Geld und braucht ausdrückliches Ja.

Nichts aktivieren ohne Ja. Nichts löschen. Passwörter und Kartendaten nie im Chat. HTTP 402 heisst in der Regel: nicht gebucht. HTTP 429: warten.

Die Gratis-Version («MOS Basis») ist enthalten. Weitere Module bucht man dazu. Preise stehen auf `https://mos-systems.ch/landingpage/preise` und im Store, nie aus dem Gedächtnis nennen.

## Nachsehen (lesen)

- `mos_whoami` (braucht eine Anmeldung): dem Ergebnis entnehmen, was es zu gebuchten Modulen und Rechten der Verbindung nennt; fehlt die Angabe, im Store nachsehen.
- `mos_discover` und `mos_docs_search` nennen Menüpunkt und Ablauf, nicht den Buchungsstand der Firma. Den Buchungsstand dem Ergebnis von `mos_whoami` oder dem Store entnehmen.
- Oberfläche: «MODULE» → «Store» (`/modul/shop`) → «Meine Lizenzen» (`/store/licenses`). Preis, Status und Quelle nur abschreiben.
- Status «Aktiv» oder «Aktiv · Aktivierungsfrist» (gebucht, Zahlung noch offen). Aktive Module haben «Öffnen».

## Zahlung und Frist

Der Store sagt: Module lassen sich aktivieren, die Zahlung darf innert 14 Tagen eintreffen. Ohne hinterlegte Zahlungsmethode läuft nach der Aktivierungsfrist die Gratis-Version weiter, kostenpflichtige Module pausieren.

«Zahlungsmethode hinterlegen» macht die Person selbst. Keine Kartendaten im Chat.

## Buchen

1. Modul, Preis, monatlich oder jährlich und die Laufzeit so vorlesen, wie MOS sie zeigt.
2. Erst nach ausdrücklichem Ja zu genau dieser Buchung.
3. «Aktivieren» und «Holen» lösen eine Buchung aus. Der Umschalter «Jährlich» ändert die Abrechnung. Nie anklicken ohne Ja. Eine frühere Schaltfläche «Testen» war keine kostenlose Probe.
4. Fehlt das Recht «Module verwalten», das sagen und nicht umgehen.
5. Kündigen oder pausieren ebenso nur mit Ja, mit dem Hinweis, welche Funktionen danach fehlen.

## MOS.API

Für einen API-Schlüssel und als Voraussetzung für Datenabfragen über den MCP-Server braucht es das Modul MOS.API. Im Store kann es als Beta stehen («Vorschau, ohne Support-Zusage»). Ob es für die Firma erhältlich ist, im Store nachsehen, nicht versprechen. Den Preis dort ablesen. Steht es auf «Aktiv · Aktivierungsfrist», ist es gebucht und noch nicht bezahlt; kein Enddatum erfinden, auf die 14-Tage-Frist verweisen.

Den Schlüssel legt die Person unter `https://mos-systems.ch/apps/developer` an, vorher den MOS-PIN unter Persönliche Einstellungen → Sicherheit & Konto. Den Schlüssel nie in den Chat.

MOS.Answer-Guthaben: dafür gibt es kein MCP-Werkzeug; nur in der MOS-App ansehen (Menüpunkt prüfen). Guthaben kaufen nur mit ausdrücklichem Ja.
