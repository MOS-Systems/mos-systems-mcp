---
name: mos-store
description: >
  Module im MOS Store finden, vergleichen und erklären. Use for Store, Modul finden, Preis,
  Aktivieren. Check menu paths with mos_discover or mos_docs_search first. Activating or fetching a module bills the company and
  needs an explicit yes. Read prices from the screen, never from memory.
---

# MOS Store

Befrage zuerst `mos_discover` oder `mos_docs_search` (danach `mos_docs_read`), um Menüpunkt und Ablauf zu belegen, bevor du einen Menüpunkt oder eine Adresse nennst. Was die Doku nicht hergibt, als «prüfen» kennzeichnen statt zu raten. Zuerst `mos-arbeiten` beachten. Gebuchte Module, Zahlung und Aktivierungsfrist: Skill `mos-lizenzen`. Jede Buchung kostet Geld und braucht ausdrückliches Ja.

«Aktivieren» und «Holen» nicht anklicken ohne Ja. Passwörter und Kartendaten nie im Chat. HTTP 402 an anderer Stelle heisst meist: Modul nicht gebucht. Das Modul zeigen, nicht aktivieren. HTTP 429: zwischen den Seiten 30 bis 45 Sekunden warten.

## Wo es liegt

«MODULE» → «Store» (`/modul/shop`). Kopf: Module lassen sich aktivieren, die Zahlung darf innert 14 Tagen eintreffen, die Gratis-Version ist enthalten. Dazu «Meine Lizenzen» (`/store/licenses`).

Reiter: «Entdecken» (Empfohlen, MOS Basis, Kategorien), «Kategorien», «Entwickler», «Updates», «Suche» (Feld «Module, Funktionen, Entwickler …»).

Das Detail eines Moduls öffnet sich als Fenster, ohne eigene Adresse, schliessen mit «✕». Felder Preis, Version, Reifegrad, Lizenz, Beschreibung. Oben «Aktivieren» und der Umschalter «Jährlich».

## Finden und vergleichen

1. Fragen, was die Person erreichen will.
2. Mit Suche oder Kategorien schauen. Zwischen den Seiten warten.
3. Pro Modul abschreiben: Name, Anbieter, Preis genau wie angezeigt, Reifegrad, Lizenz, was es kann. Hinweise wie «ohne Support-Zusage» oder «für Neukunden nicht erhältlich» mitnennen.
4. Eine kurze Tabelle: Modul, Preis, Reifegrad, wofür. Was das Fenster nicht zeigt, als «nicht angegeben» kennzeichnen. Keine Preise aus dem Gedächtnis, keine Rabatte versprechen.
5. Prüfen, ob es schon gebucht ist («Aktiv», «Öffnen», «Aktiv · Aktivierungsfrist» oder «Meine Lizenzen», dazu `mos_whoami`, mit Anmeldung, dem Ergebnis entnehmen). Was in «MOS Basis» schon enthalten ist, nicht als Kauf vorschlagen.
6. Bewertungen nur zusammenfassen. «Bewertung senden» nur mit ausdrücklichem Ja.

Ohne Zahlungsmethode pausieren kostenpflichtige Module nach der Aktivierungsfrist, die Gratis-Version läuft weiter (Skill `mos-lizenzen`).

## Buchen

«Aktivieren», «Holen» und «Jährlich» nie anklicken, ausser die Person hat zu genau dieser Buchung Ja gesagt: Modul, Preis, monatlich oder jährlich. Ein Ja gilt nur für dieses eine Modul. Die Schaltflächen lösen eine Buchung aus, auch ohne Bezahldialog. Eine kostenlose Testphase nur behaupten, wenn der Store sie ausdrücklich zeigt.

Fragt ein Dialog nach Karte oder Zahlungsart: stehen bleiben und der Person übergeben. Ohne das Recht «Module verwalten» die Schaltflächen nicht umgehen. «Microsoft 365 bestellen» ist dieselbe Stufe.

In der MOS-App auf dem Telefon kann eine Buchung über den App-Store laufen. Das nur als Hinweis sagen. Preise und Kündigung richten sich nach dem, was die App anzeigt. Käufe in der App macht die Person selbst.
