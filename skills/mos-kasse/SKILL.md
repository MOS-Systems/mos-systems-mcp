---
name: mos-kasse
description: >
  Die Kasse (MOS.POS) in MOS finden und bedienen. Use for Kasse, POS, Kassenabschluss.
  Checks mos_discover or mos_docs_search first. There is no POS tool. Do not guess the tenant slug. Sales are
  voided, never deleted, and only with an explicit yes.
---

# Kasse

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst; was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Es gibt kein Kassen-Werkzeug.

Nichts verkaufen, stornieren oder abschliessen ohne ausdrückliches Ja. Verkäufe nicht löschen, nur stornieren, und das nur nach Ja. Passwörter und Kassen-PIN nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren (Skill `mos-store`). HTTP 429: warten.

## Ist die Kasse gebucht?

«MOS.POS / Kasse» ist ein eigenes Modul. Ist es nicht gebucht, zeigt «KASSE / POS» nur andere Bereiche, zum Beispiel Restaurant: Wochenmenü (`/restaurant/wochenmenu`), Bestellungen (`/restaurant/bestellungen`), Reservierungen (`/utilities/calendar/reservierungen`). Das sagen und nichts aktivieren. Ob es gebucht ist: nennt das Ergebnis von `mos_whoami` (braucht eine Anmeldung) die Module, dort ablesen; fehlt die Angabe, im Store unter «Meine Lizenzen» nachsehen.

## Kasse öffnen

- Die Kasse hat eine eigene Mitarbeiter-Anmeldung, getrennt vom MOS-Login. `/kasse` öffnet diese Anmeldung (Benutzername, Passwort, oder PIN).
- Die PIN-Anmeldung liegt unter `/kasse/extern`.
- Die Adresse braucht das Mandantenkürzel: `/kasse/<Mandantenkürzel>`. Das Kürzel nicht raten, sondern erfragen oder in MOS ablesen.
- «Keine Benutzer konfiguriert» heisst: noch keine Kassenbenutzer. Die legt nur die Person an, nach ausdrücklichem Ja. Wo die Kassen-Einstellungen in der Seitenleiste liegen, ist unbestätigt.
- Die Person meldet sich selbst an. Keine PIN im Chat abfragen.

## Lesen und bedienen

Umsätze und Kassenstand mit Datum, Kasse und Währung nur abschreiben.

Verkäufe, Rückgaben, Rabatte, Bargeldbewegungen und der Abschluss nur nach Ja zu Artikel, Menge, Betrag und Zahlungsart. An einer Kasse, an der gerade bedient wird, nichts ohne Auftrag anklicken.

Der Aufbau der Oberfläche nach der Anmeldung ist unbestätigt. Bezeichnungen vom Bildschirm übernehmen.
