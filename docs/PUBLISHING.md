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

Die Doku dieses Repositorys muss zum offiziellen Server passen. `npm run compare` vergleicht die README offline mit den Snapshots `test/official-profiles.json` und `test/official-free-tools.json`. `npm run compare:live` holt ohne Zugangsdaten die Metadaten der sechs Profile sowie `initialize` und `tools/list` von `https://mos-systems.ch/mcp/free` und vergleicht sie mit den Snapshots; `node scripts/compare-live.mjs --live --update` schreibt die Snapshots neu. Ändert sich der offizielle Server, zuerst die Snapshots, dann README, Skills und Manifeste nachführen.

<!-- legacy:start -->
### Legacy: Eigenbau-Server

Frühere Fassungen dieser Anleitung beschrieben das Bereitstellen des Eigenbau-Servers aus `src/` unter `https://mcp.mos-systems.ch/mcp`. Dieser Server ist kein offizieller Weg mehr, wird in keinem Manifest und in keiner Einreichung genannt und bekommt keine neuen Funktionen. Betrieb und Schalter, nur für den Legacy-Server: [`DEPLOY_PLESK.md`](DEPLOY_PLESK.md). Entschieden am 15.12.2026: Der Legacy-Server läuft für eine Übergangsfrist bis zum 15.03.2027 weiter und wird danach abgeschaltet.
<!-- legacy:end -->

## 3. npm-Paket (optional)

Das Verzeichnis braucht kein npm-Paket, solange `server.json` einen Eintrag unter `remotes` hat. Das Paket dieses Repositorys enthielte den Legacy-Server aus `src/` für den lokalen stdio-Betrieb, nicht den offiziellen Server. Für den Eintrag des offiziellen Servers ist es nicht nötig; vor einer Veröffentlichung ausdrücklich entscheiden, ob ein Legacy-Paket gewollt ist. Ohne diesen Entscheid erhält `server.json` keinen Eintrag unter `packages`. `package.json` enthält `mcpName`; der Wert muss genau dem `name` in `server.json` entsprechen: `io.github.mos-systems/mos-systems-mcp`.

## 4. Offizielles MCP-Verzeichnis (registry.modelcontextprotocol.io)

Datei: `server.json` (Schema `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json`). Name: `io.github.mos-systems/mos-systems-mcp`, Version `2.0.0`. Die Beschreibung ist höchstens 100 Zeichen lang (aktuell 97). Die Fernverbindung zeigt auf `https://mos-systems.ch/mcp`. Der Header `Authorization` ist optional (`isRequired: false`) und geheim markiert: Ohne ihn meldet sich der Client mit OAuth an; mit ihm sendet er einen MOS-API-Key als `Bearer`. Das Schema kennt kein eigenes Feld für OAuth.

```bash
brew install mcp-publisher        # oder die Binärdatei von https://github.com/modelcontextprotocol/registry/releases
mcp-publisher login github --token <PERSOENLICHES_ZUGRIFFSTOKEN>
mcp-publisher publish
```

Wichtig (laut Dokumentation des Verzeichnisses, Stand 08.12.2026): Für einen Organisations-Namensraum (`io.github.mos-systems/…`) muss das GitHub-Konto **Owner** der Organisation sein. Der einfache Aufruf `mcp-publisher login github` ohne Token gibt derzeit nur den persönlichen Namensraum frei (bekannte Einschränkung, Issue #1468 im Registry-Repository). Darum entweder:

- ein Personal Access Token verwenden (klassisch mit Scope `read:org`, ein Fine-grained-Token braucht Leserecht auf die Organisationsmitglieder). Das Token nie ins Repository legen und nach dem Veröffentlichen widerrufen.
- oder per GitHub Actions mit OIDC veröffentlichen.
- oder den Namensraum über die Domain nachweisen (nächster Abschnitt).

Prüfen:

```bash
curl -s "https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.mos-systems/mos-systems-mcp"
```

Stand 15.12.2026: Der Server ist im offiziellen MCP-Verzeichnis nicht gelistet (Suche nach `mos-systems` und `io.github.mos-systems` ohne Treffer, direkte Abfrage von `io.github.mos-systems/mos-systems-mcp` mit 404). Die Veröffentlichung nach diesem Schritt steht aus.


### Optional: eigener Namensraum `ch.mos-systems/mcp` über die Domain

Damit der Eintrag unter der Firmendomain statt unter `io.github.…` erscheint, einmal die Domain nachweisen:

```bash
openssl genpkey -algorithm Ed25519 -out mos-registry-key.pem          # Schlüssel sicher aufbewahren, nie einchecken
PUBLIC_KEY="$(openssl pkey -in mos-registry-key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "mos-systems.ch. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""
```

Diesen TXT-Eintrag in Cloudflare am Hauptnamen `mos-systems.ch` anlegen (nicht unter `_mcp-auth.`). Die genauen Befehle stehen in der Dokumentation: <https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/authentication.mdx>. Dann in `server.json` den Namen auf `ch.mos-systems/mcp` ändern (und `mcpName` in `package.json` gleich) und veröffentlichen:

```bash
mcp-publisher login dns --domain mos-systems.ch --private-key "$(openssl pkey -in mos-registry-key.pem -outform DER | tail -c 32 | xxd -p -c 64)"
mcp-publisher publish
```

## 5. Aufnahme in die GitHub-MCP-Liste

GitHub pflegt die Liste unter <https://github.com/mcp> von Hand. Anfragen laufen über die Diskussion <https://github.com/github/github-mcp-server/discussions/1257>. Erst veröffentlichen, wenn Schritt 4 abgeschlossen ist. Text zum Einfügen:

```text
Request: add MOS Systems to the GitHub MCP registry

Name: io.github.mos-systems/mos-systems-mcp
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
