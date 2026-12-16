# Veröffentlichen: MCP-Verzeichnis, GitHub und Marketplaces

Diese Anleitung führt Schritt für Schritt zu den Einträgen im MCP-Verzeichnis, bei GitHub, bei Grok und bei Cursor. Nichts davon geschieht automatisch. Jeder Schritt wird von Hand ausgelöst; diese Datei beschreibt nur.

Stand der Vorgaben (15.12.2026): Repository `https://github.com/MOS-Systems/mos-systems-mcp`, offizieller Server `https://mos-systems.ch/mcp` (Streamable HTTP, betrieben von der MOS-Plattform), Freiprofil ohne Anmeldung `https://mos-systems.ch/mcp/free`, Version der Manifeste `2.0.0`, Lizenz MIT (Datei `LICENSE`, Copyright MOS Systems GmbH).

## 1. GitHub-Organisation und Repository

1. Organisation `MOS-Systems` auf GitHub (Name ohne Gross-/Kleinschreibung eindeutig, hier `mos-systems`).
2. Repository `mos-systems-mcp` in diese Organisation legen (oder dorthin übertragen: Settings, Danger Zone, Transfer ownership).
3. Das Repository muss öffentlich sein. Sichtbarkeit unter Settings prüfen.
4. Topics setzen (About, Zahnrad): `mcp`, `mcp-server`, `grok`, `cursor`, `crm`, `invoicing`, `swiss`, `sme`, `mos-systems`.
5. Kurzbeschreibung (About) auf Englisch:
   `Connect your AI assistant to MOS Systems, the Swiss business platform for SMEs. Look up contacts, invoices and projects, read the MOS documentation and run Swiss checks (UID, IBAN, QR reference). Read-only.`

## 2. Offiziellen Server prüfen

Der Server wird von der MOS-Plattform betrieben; sein Code liegt nicht in diesem Repository. Vor jeder Einreichung ohne Anmeldung prüfen (das Freiprofil ist auf 100 Aufrufe je Tag und IP begrenzt):

```bash
curl -s https://mos-systems.ch/mcp/free
curl -s https://mos-systems.ch/mcp/free \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"check","version":"0"}}}'
curl -s https://mos-systems.ch/.well-known/oauth-protected-resource
```

Die Doku dieses Repositorys muss zum offiziellen Server passen. `npm run compare` vergleicht die README offline mit den Snapshots `test/official-profiles.json` und `test/official-free-tools.json`. `npm run compare:live` holt ohne Zugangsdaten die Metadaten der sechs Profile sowie `initialize` und `tools/list` von `https://mos-systems.ch/mcp/free` und vergleicht sie mit den Snapshots; `node scripts/compare-live.mjs --live --update` schreibt die Snapshots neu. Ändert sich der offizielle Server, zuerst die Snapshots, dann README, Skills und Manifeste nachführen. `npm run smoke:live` prüft zusätzlich den offiziellen MCP-SDK-Client gegen die Live-Endpunkte (siehe [`SMOKE.md`](SMOKE.md)); das Skript läuft nicht in CI, weil das Freiprofil je IP begrenzt ist.

<!-- legacy:start -->
### Legacy: Eigenbau-Server

Frühere Fassungen dieser Anleitung beschrieben das Bereitstellen des Eigenbau-Servers aus `src/` unter `https://mcp.mos-systems.ch/mcp`. Dieser Server ist kein offizieller Weg mehr, wird in keinem Manifest und in keiner Einreichung genannt und bekommt keine neuen Funktionen. Betrieb und Schalter, nur für den Legacy-Server: [`DEPLOY_PLESK.md`](DEPLOY_PLESK.md). Entschieden am 15.12.2026: Der Legacy-Server läuft für eine Übergangsfrist bis zum 15.03.2027 weiter und wird danach abgeschaltet. Der Veraltet-Hinweis (Variante A, `Sunset` 15.03.2027) ist am 16.12.2026 zur Auslieferung freigegeben. Ein Merge nach `main` schaltet ihn nicht live; das tut nur jemand mit Zugang zum Plesk-Panel, wie in `DEPLOY_PLESK.md` beschrieben.
<!-- legacy:end -->

## 3. npm-Paket (optional)

Das Verzeichnis braucht kein npm-Paket, solange `server.json` einen Eintrag unter `remotes` hat. Das Paket dieses Repositorys enthielte den Legacy-Server aus `src/` für den lokalen stdio-Betrieb, nicht den offiziellen Server. Für den Eintrag des offiziellen Servers ist es nicht nötig; vor einer Veröffentlichung ausdrücklich entscheiden, ob ein Legacy-Paket gewollt ist. Ohne diesen Entscheid erhält `server.json` keinen Eintrag unter `packages`. `package.json` enthält `mcpName`; der Wert muss genau dem `name` in `server.json` entsprechen: `ch.mos-systems/mcp`.

## 4. Offizielles MCP-Verzeichnis (registry.modelcontextprotocol.io)

Datei: `server.json` (Schema `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json`). Name: `ch.mos-systems/mcp`, Version `2.0.0`. Die Beschreibung ist höchstens 100 Zeichen lang (aktuell 97). Zwei Fernverbindungen: `https://mos-systems.ch/mcp` (Anmeldung mit OAuth) und `https://mos-systems.ch/mcp/free` (ohne Anmeldung). Es gibt keinen `Authorization`-Header im Eintrag; die Anmeldung läuft über OAuth, den API-Key beschreibt die README.

`server.json` (`name`) und `package.json` (`mcpName`) heissen beide `ch.mos-systems/mcp`. Das ist die Reverse-DNS-Form von `mos-systems.ch`: der Namensraum `ch.mos-systems`, der Servername `mcp`. Die Registry verlangt für einen Nachweis über die Domain genau diese Form (in der Doku `com.example.*/*`).

Der Nachweis ist ein DNS-TXT-Eintrag auf dem Apex, nicht unter einem Selektor. Quelle: <https://modelcontextprotocol.io/registry/authentication> (abgerufen am 16.12.2026). Ein Eintrag unter `_mcp-auth.mos-systems.ch` oder `_mcp-registry.mos-systems.ch` wird nicht gelesen. Ein zweiter, veralteter `v=MCPv1`-Eintrag auf dem Apex wird zuerst geprüft und lässt die Anmeldung scheitern; der alte Eintrag muss dann weg.

| Feld | Wert |
| --- | --- |
| Name / Host | `@` (Apex `mos-systems.ch.`, nicht ein Selektor) |
| Typ | `TXT` |
| Wert | `v=MCPv1; k=ed25519; p=<öffentlicher Ed25519-Schlüssel, Base64 der 32 Byte>` |

Form, wie die Doku sie ausgibt: `mos-systems.ch. IN TXT "v=MCPv1; k=ed25519; p=<Base64>"`. Der Wert `p` ist der öffentliche Schlüssel zum privaten Schlüssel, der ausserhalb des Repositorys liegt und nie eingecheckt wird. Diese Änderung setzt keinen DNS-Eintrag und erzeugt keinen neuen Schlüssel. Am 16.12.2026 lieferte `dig +short TXT mos-systems.ch` bereits einen Eintrag dieser Form und keinen Eintrag auf den beiden Selektoren:

```text
v=MCPv1; k=ed25519; p=yvCQLUqUm5RbYOy8DYgo0Xqc3Oy5f9dLAn+UTo0JN4E=
```

Das ist der Eintrag, den die Registry liest. Ihn nicht durch einen zweiten ersetzen, solange der dazu passende private Schlüssel derjenige ist, mit dem veröffentlicht wird.

```bash
mcp-publisher validate server.json
MCP_PRIVATE_KEY="$(openssl pkey -in <SCHLUESSEL.pem> -noout -text | sed -n '/priv:/,/pub:/p' | sed '1d;$d' | tr -d ' :\n')" mcp-publisher login dns --domain mos-systems.ch
mcp-publisher publish server.json
```

Das Anmelde-Token der Registry gilt nur 5 Minuten. Eine Version lässt sich nur einmal veröffentlichen.

Prüfen:

```bash
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers?search=ch.mos-systems/mcp"
```

## 5. Aufnahme in die GitHub-MCP-Liste

GitHub pflegt die Liste unter <https://github.com/mcp> von Hand. Anfragen laufen über die Diskussion <https://github.com/github/github-mcp-server/discussions/1257>. Erst veröffentlichen, wenn Schritt 4 abgeschlossen ist. Text zum Einfügen:

```text
Request: add MOS Systems to the GitHub MCP registry

Name: ch.mos-systems/mcp
Repository: https://github.com/MOS-Systems/mos-systems-mcp
Remote (Streamable HTTP): https://mos-systems.ch/mcp
No sign-in (free profile): https://mos-systems.ch/mcp/free
Website: https://mos-systems.ch
License: MIT

MOS Systems is a Swiss business platform for SMEs (CRM, quotes, invoices, projects, support). Its official MCP server lets MCP clients look up a company's own contacts, invoices and projects, list webhooks, read the public MOS documentation and run Swiss checks (UID, IBAN, QR reference). All 15 tools are read-only. Sign-in is OAuth 2 with PKCE and dynamic client registration, or the customer's own MOS API key sent as Authorization: Bearer. A free profile without an account offers the documentation tools and the Swiss checks.
```

Nur wenn Schritt 4 abgeschlossen und der Eintrag im Verzeichnis tatsächlich sichtbar ist, diesen Satz anhängen:

```text
The server is listed in the official MCP Registry.
```

## 6. Grok-Marketplace

Formular: <https://grok.com/marketplace/submit-a-plugin>. Die Felder der Seite (Stand 08.12.2026, am 15.12.2026 ohne Anmeldung erneut abgerufen): Vorname, Nachname, Arbeits-E-Mail, Organisation, Organisations-Handle, «MCP server URL or public GitHub repository», Logo-URL, Website (optional), «What it does» (max. 600 Zeichen), Ziel (Grok, Grok Bot, Cursor), «How to test it» (max. 600 Zeichen), Bestätigung «tested locally and in the app», Publisher Terms. Die ausgefüllte Vorlage steht in `SUBMISSION.md`. Beide Textfelder haben höchstens 600 Zeichen. Die Bestätigung und die Publisher Terms bestätigt eine Person von Hand. Stand 15.12.2026 wurde kein Client gegen den offiziellen Server getestet; die Bestätigung «tested locally and in the app» erst setzen, wenn dieser Test erfolgt ist.

## 7. Cursor-Marketplace

Formular: <https://cursor.com/marketplace/publish>. Dieselben Werte wie bei Grok, dazu das Repository `https://github.com/MOS-Systems/mos-systems-mcp`. Das Plugin-Manifest liegt unter `.cursor-plugin/plugin.json` und hat keine Einstellungen; die Serververbindung kommt aus `mcp.json` mit der festen URL `https://mos-systems.ch/mcp` ohne Kopfzeile (Anmeldung über OAuth). Freiprofil und Key-Variante werden von Hand eingetragen (README, Abschnitt Cursor). Die Herstellerdoku unter `cursor.com/docs` leitet heute auf `docs.grok.com/build/…` weiter und nennt das Produkt «Grok Build» (nicht getestet).

## Formularwerte (Kurzfassung)

| Feld | Wert |
| --- | --- |
| Organisation | MOS Systems GmbH |
| Handle | mos-systems |
| Arbeits-E-Mail | support@mos-systems.ch |
| Website | https://mos-systems.ch |
| Logo | https://mos-systems.ch/icon.png |
| MCP-Server | https://mos-systems.ch/mcp |
| MCP-Server ohne Anmeldung | https://mos-systems.ch/mcp/free |
| Repository | https://github.com/MOS-Systems/mos-systems-mcp |
| Ziel | Grok Bot and Cursor |
| Version | 2.0.0 |
| Lizenz | MIT |
