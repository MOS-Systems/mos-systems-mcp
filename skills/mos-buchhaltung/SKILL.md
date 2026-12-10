---
name: mos-buchhaltung
description: >
  Buchhaltung, MWST, Journal, Kontenplan und Berichte in MOS finden. Use for Buchhaltung,
  MWST, Journal, Bilanz, Kontenplan. Calls mos_where_is first. Booking needs an explicit yes.
  Does not replace an accountant. Nothing is deleted.
---

# Buchhaltung

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Zuerst `mos-arbeiten` beachten. Der Assistent ersetzt weder Buchhaltung noch Treuhand. Zahlen kommen aus MOS und sind von der Person zu prüfen. Keine Steuer- oder Rechtsberatung.

Nichts buchen ohne ausdrückliches Ja. Nichts endgültig löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren. HTTP 429: warten.

Es gibt kein Werkzeug für die Buchhaltung. Offene Debitoren kann `mos_list_invoices` mit Status `1` oder `3` zeigen (Skill `mos-offerten-rechnungen`).

## Wo es liegt

Seitenleiste «FINANZEN»:

| Bereich | Adresse |
| --- | --- |
| «Buchhaltung» | `/finance` |
| «MWST-Abrechnung» | `/finance/mwst-abrechnung` |
| «Kontenplan (CH)» | `/setup/finance/accounts` |
| «Journal» | `/finance/journal` |
| «Banking» | `/finance/banking` |
| «Kontoauszüge» | `/finance/kontoauszug` |
| «Zahlungen» | `/sales/payments` |
| «Berichte» | `/finance/reports` |
| «Export DATEV / Abacus» | `/finance/export` |
| «Belegleser» | `/finance/receipts` |
| «Aktenschrank» | `/finance/aktenschrank` |

«Mahnwesen» steht unter dem Skill `mos-offerten-rechnungen` (`/finance/reminders`). Einkauf (Lieferanten, Bestellungen, Eingangsrechnungen, Aufwendungen) ist im Menü sichtbar; die Adresse vom Bildschirm übernehmen, nicht raten.

Auf `/finance` liegen die Kacheln, unter anderem Kontenplan, Berichte, MWST, Jahresabschluss, Belegleser und Export.

## Lesen

Die Ansicht öffnen und Zahlen mit Konto, Zeitraum und Währung nennen. Nur abschreiben, nicht umrechnen. Ein Bericht an jemanden schicken nur mit ausdrücklichem Ja.

## Buchen und abschliessen

Buchungen («+ Buchen»), Korrekturen, Jahresabschluss, MWST und Belegzuordnung nur nach Ja, nachdem Konto, Gegenkonto, Betrag, Datum und Text gezeigt wurden. Eine MWST-Abrechnung auf «Eingereicht» oder «Gesperrt» setzen nur nach Ja zu genau dieser Abrechnung. Ablauf: Entwurf → Geprüft → Eingereicht → Gesperrt.

Das Journal arbeitet mit Storno statt Löschen. Konten, die nicht mehr gebraucht werden, mit «Deaktivieren» stilllegen, nach Ja.

Erscheint «Dieses Modul ist für diesen Mandanten nicht freigeschaltet» oder HTTP 402 bei der MWST-Methode: melden, nichts im Store aktivieren (Skill `mos-store`). «Kennzahlen konnten nicht geladen werden» folgt oft auf HTTP 429: warten, einmal neu laden.
