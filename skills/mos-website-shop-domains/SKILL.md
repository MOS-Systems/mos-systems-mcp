---
name: mos-website-shop-domains
description: >
  Websites, Online-Shop, Domains und SSL in MOS. Use for Website, Shop, Domain, DNS, SSL.
  Check menu paths with mos_discover or mos_docs_search first. Publishing and DNS changes need an explicit yes. Nothing is deleted.
---

# Website, Shop und Domains

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst. Was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Es gibt kein Werkzeug für Website, Shop oder Domains (Doku nachschlagen geht über `mos_docs_search`).

Nichts veröffentlichen und keine Domain ändern ohne ausdrückliches Ja. Nichts löschen. Passwörter nie im Chat. HTTP 402: Modul nicht gebucht, nichts aktivieren (Skill `mos-store`). HTTP 429: warten.

MOS.WEB ist der Website-Baukasten (in der Oberfläche «MOS.Builder»). MOS.SHOP ist der Online-Shop. Beides sind eigene Module.

## Wo es liegt

Seitenleiste «IT & INFRASTRUKTUR» → «Web & Sites»:

| Menü | Adresse |
| --- | --- |
| «Websites» | `/apps/websites` |
| «Domains & Hosting» | `/apps/websites?tab=domains` |
| «Google Shopping» | `/setup/shop-settings?tab=google_shopping` |
| «SSL-Zertifikate» | `/apps/certificates` |
| «Buchungs-Sites» | `/apps/buchungs-sites` |
| «Lizenzen» | `/settings/fonts` (Schrift-Lizenzen, nicht die Modul-Lizenzen) |

«Baukasten» liegt auch unter «OFFICE & KI» (`/apps/mos-builder`).

«Websites» hat die Reiter Übersicht, Seiten & Inhalte, Domains & DNS, Betrieb & Hosting, Marketing und die Schaltfläche «+ Neue Website». Kennzahlen wie «Live bei MOS», «Release nötig», «Gebaut, nicht ausgeliefert» so nennen, wie sie dastehen.

«+ Neue Website» fragt Name, Slug und Modus (Website, Shop, Hybrid). Anlegen nur nach Ja. «Kein Zugriff (fehlende Berechtigung)» melden, nicht umgehen.

## Ändern und veröffentlichen

Text oder Artikel zuerst im Chat zeigen: Seite, alter Text, neuer Text, Preis mit Währung. Ob MOS vor dem Veröffentlichen einen Entwurf hält, ist unbestätigt. Die Anzeigen «Release nötig» und «Gebaut, nicht ausgeliefert» deuten auf Zwischenstände. Bis das klar ist, schon das Speichern als Bestätigen behandeln: nur mit Ja.

Veröffentlichen, Preise im Shop ändern und Google Shopping verbinden nur mit ausdrücklichem Ja. Seiten und Artikel nicht löschen. Eine Option zum Ausblenden ist unbestätigt; gibt es sie, nur nach Ja, sonst nichts tun.

## Domains

Unter «Domains & Hosting» und «SSL-Zertifikate» den Status nur lesen. «Registry offline» ist ein Zustand der Registry: so melden, nichts ändern.

Registrieren, verlängern, übertragen, DNS ändern oder Zertifikate ersetzen nur mit ausdrücklichem Ja. Domains nicht kündigen und nicht löschen, ausser die Person hat die Auswirkung gehört und ausdrücklich Ja gesagt.
