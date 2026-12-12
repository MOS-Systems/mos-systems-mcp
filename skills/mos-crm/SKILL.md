---
name: mos-crm
description: >
  Kunden und Kontakte in MOS nachschlagen, anlegen oder archivieren. Use for Kunde,
  Kontakt, CRM, Leads. Calls mos_where_is first, then mos_list_contacts. Never delete a customer.
---

# Kunden und Kontakte

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Zuerst `mos-arbeiten` beachten.

Nichts senden ohne ausdrückliches Ja. Nichts endgültig löschen: Kunden archivieren. Passwörter und API-Schlüssel nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren. HTTP 429: warten.

MOS.CRM ist die Kunden- und Kontaktverwaltung: Firmen, Personen und die Verbindung zu Projekten, Tickets, Rechnungen und Dokumenten.

## Wo es liegt

- Seitenleiste «KUNDEN & VERKAUF» → «Kunden» (`/kunden`). Daneben «Leads» (`/leads`) und «Kundenprozesse» (`/support/prozesse`).
- Oben «+ Kunde erstellen», ein MOS.Answer-Symbol (kostet Guthaben, nur nach Ja) und «Weitere Aktionen» mit «Import Universal» und «Kunden zusammenführen».
- Filter «Kundenliste»: Aktiv, Archiviert, Alle. Suche «Suchen: Name, Nr., Ort».

Der kurze Skill `crm-lookup` beschreibt denselben Leseablauf auf Englisch. Die Schritte stehen hier.

## Nachschlagen (lesen, frei)

1. `mos_list_contacts` mit `q` und einem kleinen `limit`. Welche Felder MOS durchsucht, ist nicht dokumentiert: bei keinem Treffer einen anderen Teil des Namens versuchen.
2. Bei mehreren Treffern Name und Ort zeigen und fragen, welcher gemeint ist.
3. `mos_get_contact` mit der `id`. Nur die gefragten Angaben zeigen.
4. Ohne Werkzeug: «Kunden» öffnen und suchen. Einen ehemaligen Kunden über den Filter «Archiviert» oder «Alle» finden.

## Anlegen oder ändern (Entwurf, nur mit Ja)

Das Plugin kann Kontakte nicht anlegen oder ändern.

1. Zuerst suchen, ob der Kontakt schon existiert, Filter «Alle», damit auch archivierte erscheinen.
2. Die Änderung zeigen: Feld, alter Wert, neuer Wert. Bei neuen Kontakten alle Angaben auflisten.
3. Erst nach Ja in der Oberfläche speichern.
4. Formular «Kunde anlegen» (`/kunden/neu`): drei Schritte Stammdaten, Adressen, Optionen. Es speichert beim Öffnen selbst einen Entwurf («Zwischengespeichert»). Wer nur schauen will, schliesst mit «Abbrechen». «Speichern» erst nach Ja.

«Import Universal» ändert viele Datensätze auf einmal: nur nach Ja, nachdem Datei, Anzahl und mögliche Doppel gezeigt wurden. «Kunden zusammenführen» ebenso, beide Kontakte vorher zeigen.

Archivierte Kunden bleiben unter «Archiviert» auffindbar.
