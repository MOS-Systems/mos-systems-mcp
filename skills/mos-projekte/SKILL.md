---
name: mos-projekte
description: >
  Projekte, Aufgaben, Rapporte und Projektzeiten in MOS. Use for Projekt, Aufgabe, Rapport,
  Projektstand, Stunden. Check menu paths with mos_discover or mos_docs_search, then mos_projects_list (login needed). Do not delete projects.
---

# Projekte

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst. Was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten.

Nichts abschliessen oder fakturieren ohne ausdrückliches Ja. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht. HTTP 429: warten.

Der Skill `project-status` ist der kurze englische Leseablauf. Die Orte stehen hier.

## Wo es liegt

Seitenleiste «PROJEKTE & RAPPORTE»: «Projekte» (`/projects`), «Aufgaben» (`/tasks`), «Rapporte» (`/rapport`).

Status eines Projekts: Nicht gestartet, In Arbeit, Pausiert, Abgeschlossen, Abgebrochen. In der Projektliste der Oberfläche kann «Nicht gestartet» als Rohwert `backlog` stehen; der Person «Nicht gestartet» sagen. Dazu die Filter «Laufend» und «Überfällig».

Rapporte: Status Entwurf, Eingereicht, Genehmigt, Abgelehnt, Fakturiert.

Projektzeiten stehen nicht in der Projektliste, sondern unter «PERSONAL» → «Zeiterfassung» (`/personal/zeiterfassung`), Reiter «Projektzeiten». Siehe `mos-personal-lohn`.

## Lesen

1. `mos_projects_list` (Anmeldung mit Scope `projects:read` nötig; Filter und Blättern laut Werkzeugschema). Statuswerte laut MOS-REST-API (OpenAPI der Public-API v1, nicht über eine angemeldete Verbindung getestet): `not_started`, `in_progress`, `on_hold`, `finished`, `cancelled`. Den Status aus den Daten nehmen, nicht raten.
2. `mos_project_get` mit der Kennung des Projekts aus der Liste für die Aufgaben-Zusammenfassung.
3. Nur zeigen, was die Antwort enthält: Projekt, Kunde, Status, Fortschritt, Aufgaben, Fristen.
4. Ohne Anmeldung am Server: «Projekte» in der MOS-App öffnen und «Details» wählen.

## Eintragen

Der MCP-Server ändert Projekte nicht (alle Werkzeuge lesen nur). Eine neue Aufgabe oder einen Statuswechsel zuerst als Vorschlag zeigen. Nach Ja in der Oberfläche eintragen. Abschliessen, einen Rapport einreichen oder Zeiten in eine Rechnung übernehmen: nur mit ausdrücklichem Ja.

Ein Projekt, das nicht weitergeht, nach Ja auf «Pausiert» oder «Abgebrochen» setzen, nicht löschen.

Zeiten nur mit den Angaben der Person erfassen, nie schätzen. «Mit MOS.Answer» anlegen kostet Guthaben und braucht Ja (Skill `mos-answer`).
