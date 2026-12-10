# Veröffentlichen: MCP-Verzeichnis, GitHub und Marketplaces

Diese Anleitung führt Schritt für Schritt vom fertigen Code zu den Einträgen im MCP-Verzeichnis, bei GitHub, bei Grok und bei Cursor. Nichts davon geschieht automatisch. Jeder Schritt wird von Hand ausgelöst.

Stand der Vorgaben: Repository `https://github.com/MOS-Systems/mos-systems-mcp`, Server `https://mcp.mos-systems.ch/mcp`, Lizenz MIT (Datei `LICENSE`, Copyright MOS Systems GmbH).

## 1. GitHub-Organisation und Repository

1. Organisation `MOS-Systems` auf GitHub (Name ohne Gross-/Kleinschreibung eindeutig, hier `mos-systems`).
2. Repository `mos-systems-mcp` in diese Organisation legen (oder dorthin übertragen: Settings, Danger Zone, Transfer ownership).
3. Das Repository muss öffentlich sein. Sichtbarkeit unter Settings prüfen.
4. Topics setzen (About, Zahnrad): `mcp`, `mcp-server`, `grok`, `cursor`, `crm`, `invoicing`, `webhooks`, `swiss`, `sme`, `mos-systems`.
5. Kurzbeschreibung (About) auf Englisch:
   `Connect Grok and Cursor to MOS Systems, the Swiss business platform for SMEs. Look up customers, invoices and projects, manage webhooks and ask MOS.Answer in plain language.`

## 2. Server bereitstellen

Der Server läuft unter `https://mcp.mos-systems.ch/mcp` (Streamable HTTP). Vor jeder Einreichung prüfen:

```bash
curl -s https://mcp.mos-systems.ch/health
curl -s https://mcp.mos-systems.ch/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"check","version":"0"}}}'
```

Der Code im Repository und der laufende Server müssen dieselben Werkzeuge anbieten. Das prüft `npm run compare:live` (vergleicht `initialize` und `tools/list` des lokalen Builds mit dem Live-Server). Nach jeder Änderung am Server: Plesk-Paket neu bauen (siehe `docs/DEPLOY_PLESK.md`), dann `test/live-tools-list.json` neu speichern.

## 3. npm-Paket (optional)

Das Verzeichnis braucht kein npm-Paket, solange `server.json` einen Eintrag unter `remotes` hat. Ein Paket ist nur für den lokalen stdio-Betrieb nötig. Falls gewünscht:

```bash
npm ci && npm test && npm run build
npm login
npm publish --access public
```

Danach in `server.json` einen Eintrag unter `packages` ergänzen (`registryType: "npm"`, `identifier: "mos-systems-mcp"`, `transport: {"type": "stdio"}`). `package.json` enthält dafür schon `mcpName`. Der Wert muss genau dem `name` in `server.json` entsprechen: `io.github.mos-systems/mos-systems-mcp`.

## 4. Offizielles MCP-Verzeichnis (registry.modelcontextprotocol.io)

Datei: `server.json` (Schema `https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json`). Name: `io.github.mos-systems/mos-systems-mcp`. Die Beschreibung ist höchstens 100 Zeichen lang (aktuell 89). Die Fernverbindung hat den Header `Authorization`, als Pflichtfeld und geheim markiert.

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


### Optional: eigener Namensraum `ch.mos-systems/mcp` über die Domain

Damit der Eintrag unter der Firmendomain statt unter `io.github.…` erscheint, einmal die Domain nachweisen:

```bash
openssl genpkey -algorithm Ed25519 -out mos-registry-key.pem          # Schlüssel sicher aufbewahren, nie einchecken
PUBLIC_KEY="$(openssl pkey -in mos-registry-key.pem -pubout -outform DER | tail -c 32 | base64)"
echo "mos-systems.ch. IN TXT \"v=MCPv1; k=ed25519; p=${PUBLIC_KEY}\""
```

Diesen TXT-Eintrag in Cloudflare am Hauptnamen `mos-systems.ch` anlegen (nicht unter `_mcp-auth.`). Die genauen Befehle stehen in der Dokumentation: <https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/authentication.mdx>. Dann in `server.json` den Namen auf `ch.mos-systems/mcp` ändern und veröffentlichen:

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
Remote (Streamable HTTP): https://mcp.mos-systems.ch/mcp
Website: https://mos-systems.ch
License: MIT

MOS Systems is a Swiss business platform for SMEs (CRM, quotes, invoices, projects, support). The server lets MCP clients read a customer's own contacts, invoices, and projects, manage webhooks, and ask MOS.Answer. Authentication is the customer's own MOS API key, sent as Authorization: Bearer. Read tools set readOnlyHint; the two webhook write tools and the metered MOS.Answer chat are marked as writes. The server is already listed in the official MCP Registry.
```

## 6. Grok-Marketplace

Formular: <https://grok.com/marketplace/submit-a-plugin>. Die Felder der Seite (Stand 08.12.2026): Vorname, Nachname, Arbeits-E-Mail, Organisation, Organisations-Handle, «MCP server URL or public GitHub repository», Logo-URL, Website (optional), «What it does» (max. 600 Zeichen), Ziel (Grok, Grok Bot, Cursor), «How to test it» (max. 600 Zeichen), Bestätigung «tested locally and in the app», Publisher Terms. Die ausgefüllte Vorlage steht in `SUBMISSION.md`. Beide Textfelder haben höchstens 600 Zeichen. Die Bestätigung und die Publisher Terms bestätigt eine Person von Hand.

## 7. Cursor-Marketplace

Formular: <https://cursor.com/marketplace/publish>. Dieselben Werte wie bei Grok, dazu das Repository `https://github.com/MOS-Systems/mos-systems-mcp`. Das Plugin-Manifest liegt unter `.cursor-plugin/plugin.json`.

## Formularwerte (Kurzfassung)

| Feld | Wert |
| --- | --- |
| Organisation | MOS Systems GmbH |
| Handle | mos-systems |
| Website | https://mos-systems.ch |
| Logo | https://mos-systems.ch/icon.png |
| MCP-Server | https://mcp.mos-systems.ch/mcp |
| Repository | https://github.com/MOS-Systems/mos-systems-mcp |
| Lizenz | MIT |
