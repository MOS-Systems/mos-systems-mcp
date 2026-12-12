---
name: mos-offerten-rechnungen
description: >
  Offerten, Rechnungen, QR-Zahlteil, Mahnungen, Lieferscheine und Abos in MOS.
  Use for Offerte, Rechnung, Mahnung, QR-Rechnung, Lieferschein. Calls mos_where_is first.
  Sending, dunning and booking need an explicit yes. Nothing is deleted.
---

# Offerten und Rechnungen

Rufe `mos_where_is` auf, bevor du einen Menüpunkt oder eine Adresse nennst. Zuerst `mos-arbeiten` beachten. Versenden, verbuchen, Zahlung erfassen, mahnen und stornieren: nur mit ausdrücklichem Ja, nachdem Empfänger, Betrag und Text gezeigt wurden.

Nichts endgültig löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht. HTTP 429: warten.

Der Skill `invoice-status` ist der kurze englische Leseablauf für Rechnungen. Die Orte stehen hier.

## Wo es liegt

Seitenleiste «KUNDEN & VERKAUF» → «Belege»:

| Menü | Adresse | Inhalt |
| --- | --- | --- |
| «Offerten» | `/sales/estimates` | Offerten. Status Laufend, Entwurf, Gesendet, Angenommen, Abgelehnt, Abgelaufen |
| «Preisanfragen» | `/sales/devis` | Leistungsverzeichnis ohne Preise. Das sind keine Offerten |
| «Rechnungen» | `/sales/invoices` | Rechnungen, Reiter «Quittungen». Neu: `/sales/invoices/neu` |
| «Lieferscheine» | `/lieferscheine` | Lieferscheine |
| «Aufträge» | `/auftraege` | Aufträge |
| «Verträge & Abos» | `/contracts` | wiederkehrende Rechnungen, Abos unter `/subscriptions` |
| «Mahnwesen» | `/finance/reminders` | unter «FINANZEN». Reiter Mahnwesen, Erinnerungen, Automatisierung |

## Rechnungen lesen

1. `mos_list_invoices`. Status: `1` offen, `2` bezahlt, `3` teilweise bezahlt, `4` überfällig, `5` storniert, `6` Entwurf. Offene Posten sind `1`, `3` und `4`. `limit` und `offset`. `meta.total` ist die Gesamtzahl.
2. Nummer, Kunde, Betrag, Währung, `status_label` nur aus der Antwort.
3. `mos_get_invoice` mit der `id` für die Positionen.
4. Summen nur aus gelieferten Werten, je Währung getrennt. Ist `meta.total` grösser als die Liste, das sagen oder weiterblättern.
5. «Überfällig» nur für Rechnungen mit Status `4`.

Ohne Werkzeug: «Rechnungen» öffnen. Kennzahlen nur abschreiben.

## Offerten

Es gibt kein Werkzeug für Offerten. Lesen unter «Offerten». Preisanfragen nicht als Offerte behandeln.

## Entwurf (nur mit Ja, nichts versenden)

1. Kunde über `mos-crm` klären. Positionen, Mengen, Preise, MwSt-Satz, Frist und Sprache erfragen. Nichts davon raten.
2. Den Entwurf zuerst im Chat zeigen. Nach Ja in MOS als Entwurf anlegen («+ Neue Offerte» oder «+ Neue Rechnung»). Nicht versenden.
3. Wer das Formular nur ansieht, verlässt es ohne Speichern.

## QR-Rechnung

Es gibt keinen Menüpunkt «QR-Rechnung». Der QR-Zahlteil hängt an der normalen Rechnung und erscheint nur, wenn ein Bankkonto hinterlegt ist. Fehlt es, sagt das Formular das. Ein Konto über «Konten verwalten» anlegen ist Bestätigen: nur nach Ja, IBAN nur aus der Angabe der Person. QR-Referenzen nie selbst erzeugen.

## Mahnung, Abo, Gutschrift

Mahnungen lesen ist frei. Auslösen oder die Automatisierung ändern nur mit Ja, mit Mahnstufe und allfälligen Verzugszinsen.

Ein Abo unter «Verträge & Abos» löst künftige Rechnungen aus: nur mit Ja zu Kunde, Betrag, Intervall und Start.

Einen Menüpunkt «Gutschrift» gab es in der geprüften Oberfläche nicht (unbestätigt). Keinen Weg behaupten. «Quittungen» ist ein Reiter bei den Rechnungen.

Rechnungen und Offerten werden nicht gelöscht. Zurücknehmen geht über Storno, nur nach Ja.

MOS.Answer kann aus einem Satz einen Rechnungsentwurf vorschlagen. Das kostet Guthaben: nur mit Ja, siehe `mos-answer`.
