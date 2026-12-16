---
name: mos-crm
description: >
  Kunden und Kontakte in MOS nachschlagen (lesend über MCP); anlegen oder archivieren in der MOS-App, nur mit Ja. Use for Kunde,
  Kontakt, CRM, Leads. Checks mos_discover or mos_docs_search first, then mos_contacts_search. Never delete a customer.
---

# Kunden und Kontakte

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst; was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten.

Nichts senden ohne ausdrückliches Ja. Nichts endgültig löschen: Kunden archivieren. Passwörter und API-Schlüssel nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren. HTTP 429: warten.

MOS.CRM ist die Kunden- und Kontaktverwaltung: Firmen, Personen und die Verbindung zu Projekten, Tickets, Rechnungen und Dokumenten.

## Wo es liegt

- Seitenleiste «KUNDEN & VERKAUF» → «Kunden» (`/kunden`). Daneben «Leads» (`/leads`) und «Kundenprozesse» (`/support/prozesse`).
- Oben «+ Kunde erstellen», ein MOS.Answer-Symbol (kostet Guthaben, nur nach Ja) und «Weitere Aktionen» mit «Import Universal» und «Kunden zusammenführen».
- Filter «Kundenliste»: Aktiv, Archiviert, Alle. Suche «Suchen: Name, Nr., Ort».

Der kurze Skill `crm-lookup` beschreibt denselben Leseablauf auf Englisch. Die Schritte stehen hier.

## Nachschlagen (lesen, frei)

1. `mos_contacts_search` mit dem Suchtext und einer kleinen Trefferzahl (Filter und Blättern laut Werkzeugschema). Welche Felder MOS durchsucht, ist nicht dokumentiert: bei keinem Treffer einen anderen Teil des Namens versuchen.
2. Bei mehreren Treffern Name und Ort zeigen und fragen, welcher gemeint ist.
3. `mos_contact_get` mit der ID aus dem Treffer (laut Werkzeugschema). Nur die gefragten Angaben zeigen.
4. Ohne Werkzeug: «Kunden» öffnen und suchen. Einen ehemaligen Kunden über den Filter «Archiviert» oder «Alle» finden.

## Anlegen oder ändern (Entwurf, nur mit Ja)

Das Plugin kann Kontakte nicht anlegen oder ändern.

1. Zuerst suchen, ob der Kontakt schon existiert, Filter «Alle», damit auch archivierte erscheinen.
2. Die Änderung zeigen: Feld, alter Wert, neuer Wert. Bei neuen Kontakten alle Angaben auflisten.
3. Erst nach Ja in der Oberfläche speichern.
4. Formular «Kunde anlegen» (`/kunden/neu`): drei Schritte Stammdaten, Adressen, Optionen. Es speichert beim Öffnen selbst einen Entwurf («Zwischengespeichert»). Wer nur schauen will, schliesst mit «Abbrechen». «Speichern» erst nach Ja.

«Import Universal» ändert viele Datensätze auf einmal: nur nach Ja, nachdem Datei, Anzahl und mögliche Doppel gezeigt wurden. «Kunden zusammenführen» ebenso, beide Kontakte vorher zeigen.

Archivierte Kunden bleiben unter «Archiviert» auffindbar.
