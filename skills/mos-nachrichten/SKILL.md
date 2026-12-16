---
name: mos-nachrichten
description: >
  Team-Chat und Anrufe in MOS. Use for Nachricht, Team-Chat, Anruf. Checks mos_discover or mos_docs_search first.
  There is no messaging tool. Sending needs an explicit yes to the exact text. Opening a
  conversation can mark it as read.
---

# Nachrichten

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst; was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Es gibt kein Nachrichten-Werkzeug.

Eine Nachricht nur mit ausdrücklichem Ja zu genau diesem Text und dieser Unterhaltung senden. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren. HTTP 429: warten.

## Wo es liegt

«IT & INFRASTRUKTUR» → «Kommunikation» → «Team-Chat & Anrufe» (`/apps/tel/nachrichten`). Seitentitel «Nachrichten».

Reiter: Übersicht, Nachrichten, Anrufe, Support-Raum, Historie. Links die Liste mit Suche, Filtern Alle, Ungelesen, Gruppen, Extern und «+» für eine neue Unterhaltung. Rechts der Verlauf.

Eine leere Liste («Noch keine Unterhaltungen») ist bei neuen Konten normal. Ein Banner zu Mitteilungen nicht ohne Auftrag aktivieren.

## Lesen

Zuerst die Liste lesen, ohne eine Unterhaltung zu öffnen. «Ungelesen» zeigt, was neu ist. Eine Unterhaltung zu öffnen kann sie als gelesen markieren, auch für andere. Nur öffnen, wenn die Aufgabe es verlangt, und das sagen.

Zusammenfassen: wer, wann, worum es geht, was offen ist. Nur so viel, wie die Frage braucht. Keine Personal-, Lohn- oder Zugangsdaten weitertragen. «Extern» sind Personen ausserhalb der Firma: zurückhaltend zitieren.

## Schreiben

Die Antwort zuerst im Chat mit der Person formulieren, nicht ins Eingabefeld von MOS. Sagen, in welche Unterhaltung sie geht und ob externe Personen mitlesen. Keine Zusagen zu Preis, Termin oder Leistung, die die Person nicht gemacht hat.

Senden erst, wenn die Person zu genau diesem Text und dieser Unterhaltung Ja gesagt hat. Ein Ja gilt nur für diese eine Nachricht. Ein Eingabefeld kann mit Enter sofort senden: Text erst eintippen, wenn das Ja da ist.

«Neue Unterhaltung» («+», Name oder E-Mail, «Chat starten») nur nach Ja. Wer nur nachsehen will, schliesst mit «Abbruch». Anhänge nur, wenn die Person die Datei bestätigt hat.

Nachrichten nicht löschen. Wer etwas zurücknehmen will, schreibt nach Ja eine Korrektur.

## Anrufe

Der Reiter «Anrufe» gehört zu einem eigenen Modul. HTTP 402 oder der Hinweis, das Modul sei nicht lizenziert: melden, nichts aktivieren (Skill `mos-store`). Keine Anrufe starten oder annehmen. Anrufliste und Historie nur lesen.
