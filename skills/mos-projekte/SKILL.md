---
name: mos-projekte
description: >
  Projekte, Aufgaben, Rapporte und Projektzeiten in MOS. Use for Projekt, Aufgabe, Rapport,
  Projektstand, Stunden. Calls mos_where_is, then mos_list_projects. Do not delete projects.
---

# Projekte

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Zuerst `mos-arbeiten` beachten.

Nichts abschliessen oder fakturieren ohne ausdrückliches Ja. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht. HTTP 429: warten.

Der Skill `project-status` ist der kurze englische Leseablauf. Die Orte stehen hier.

## Wo es liegt

Seitenleiste «PROJEKTE & RAPPORTE»: «Projekte» (`/projects`), «Aufgaben» (`/tasks`), «Rapporte» (`/rapport`).

Status eines Projekts: Nicht gestartet, In Arbeit, Pausiert, Abgeschlossen, Abgebrochen. In der Liste kann «Nicht gestartet» als Rohwert `backlog` stehen; der Person «Nicht gestartet» sagen. Dazu die Filter «Laufend» und «Überfällig».

Rapporte: Status Entwurf, Eingereicht, Genehmigt, Abgelehnt, Fakturiert.

Projektzeiten stehen nicht in der Projektliste, sondern unter «PERSONAL» → «Zeiterfassung» (`/personal/zeiterfassung`), Reiter «Projektzeiten». Siehe `mos-personal-lohn`.

## Lesen

1. `mos_list_projects`. Belegt ist der Statuswert `in_progress` für «In Arbeit». Andere Werte nicht raten; ohne Filter lesen und den Status aus den Daten nehmen.
2. `mos_get_project` mit der `id` für die Aufgaben-Zusammenfassung.
3. Nur zeigen, was die Antwort enthält: Projekt, Kunde, Status, Fortschritt, Aufgaben, Fristen.
4. Ohne Werkzeug: «Projekte» öffnen und «Details» wählen.

## Eintragen

Das Plugin ändert Projekte nicht. Eine neue Aufgabe oder einen Statuswechsel zuerst als Vorschlag zeigen. Nach Ja in der Oberfläche eintragen. Abschliessen, einen Rapport einreichen oder Zeiten in eine Rechnung übernehmen: nur mit ausdrücklichem Ja.

Ein Projekt, das nicht weitergeht, nach Ja auf «Pausiert» oder «Abgebrochen» setzen, nicht löschen.

Zeiten nur mit den Angaben der Person erfassen, nie schätzen. «Mit MOS.Answer» anlegen kostet Guthaben und braucht Ja (Skill `mos-answer`).
