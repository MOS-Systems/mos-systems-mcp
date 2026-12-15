---
name: mos-personal-lohn
description: >
  Personal, Arbeitszeit und Lohn in MOS. Use for Mitarbeiter, Lohn, Ferien, Spesen, Zeiterfassung.
  Check menu paths with mos_discover or mos_docs_search first. There is no payroll tool. Payroll runs and payouts need an explicit yes.
  Read only what was asked. Never delete personnel records.
---

# Personal und Lohn

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst. Was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Es gibt kein Werkzeug für Personal oder Lohn (Doku nachschlagen geht über `mos_docs_search`).

Lohnlauf, Auszahlung, Genehmigung und Meldungen nur mit ausdrücklichem Ja. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren. HTTP 429: warten.

Personal- und Lohndaten sind besonders schützenswert.

- Sieht das Konto einen Bereich nicht, nicht nach einem anderen Weg suchen.
- Nur die Angaben zeigen, nach denen gefragt wurde. Löhne, AHV-Nummern, Bankverbindungen und Gesundheitsangaben nie unnötig wiederholen.
- Nichts davon in E-Mails, Tickets oder Nachrichten ausserhalb des Personalbereichs kopieren.
- Nichts davon merken.
- Bei Lohnfragen mit rechtlicher oder steuerlicher Tragweite auf Treuhand oder Fachstelle verweisen. MOS ist nicht Swissdec-zertifiziert; Meldungen laufen über das Portal der jeweiligen Kasse.

## Wo es liegt

Seitenleiste «PERSONAL»:

| Menü | Adresse | Inhalt |
| --- | --- | --- |
| «Mitarbeiter» | `/personal/staff` | Stammdaten, Pensen |
| «Zeiterfassung» | `/personal/zeiterfassung` | Arbeitszeit, Reiter «Projektzeiten» (siehe `mos-projekte`) |
| «Ferien» | `/personal/vacations` | Ferien und Absenzen |
| «QR-Zugänge» | `/personal/qr-zugang` | Zugänge für Mitarbeitende |
| «Lohn» | `/personal/payroll` | Lohnmodule nach Firmensitz. Schweiz: `/personal/payroll-ch`. Entsendungen: `/personal/postings` |
| «MOS.jobs» | `/personal/jobs` | Stellen |
| «Spesen» | `/personal/spesen` | Spesen |

Lohn und HR-Stammdaten sind eigene Module. Fehlen sie, kommt HTTP 402.

## Lesen und ändern

Mitarbeitende, Pensen, Eintritt, Austritt, Ferien und Absenzen nur lesen, wenn die Aufgabe es verlangt.

Stammdaten oder Pensen ändern, Ferien oder Spesen genehmigen, QR-Zugänge vergeben oder sperren, eine Stelle veröffentlichen, einen Lohnlauf auslösen, Lohnabrechnungen versenden oder eine Auszahlung anstossen: nur nach ausdrücklichem Ja zu den gezeigten Angaben.

Bei einem Austritt nur das Austrittsdatum eintragen oder den Zugang sperren, beides nach Ja. Personaldaten nicht löschen.

Einen Import von Mitarbeitenden nicht versprechen; in der geprüften Oberfläche war keiner sichtbar (unbestätigt, falls die Oberfläche ihn später zeigt: nur nach Ja).
