# MOS Systems MCP

MOS Systems ist Schweizer Unternehmenssoftware für KMU. Der MCP-Server von MOS Systems gibt einem KI-Assistenten Zugriff auf MOS: Kontakte, Rechnungen und Projekte nachschlagen, die öffentliche MOS-Dokumentation lesen und Schweizer Angaben prüfen (UID, IBAN, QR-Referenz). Alles nur lesend. Das Freiprofil braucht weder Konto noch Anmeldung, man kann den Server also sofort ausprobieren.

- Offizieller Endpunkt: `https://mos-systems.ch/mcp` (Streamable HTTP)
- Ohne Anmeldung: `https://mos-systems.ch/mcp/free` und `https://mos-systems.ch/mcp/docs`
- Website: <https://mos-systems.ch>
- Kontakt: support@mos-systems.ch
- MOS-Doku zum MCP-Server (Anmeldung nötig): <https://mos-systems.ch/hilfe/dokumentation/artikel?id=mos_module%2Fmcp%2Fmodul_mcp.md>
- Lizenz: MIT

Dieses Repository enthält Dokumentation, Plugin-Manifeste (`plugin.json`, `.cursor-plugin/plugin.json`, `mcp.json`), den Eintrag für das MCP-Verzeichnis (`server.json`), Skills ([`skills/`](skills)) und eine Regel ([`rules/mos-data.mdc`](rules/mos-data.mdc)). Der Server selbst wird von der MOS-Plattform betrieben; sein Code liegt nicht hier. Der Code unter `src/` ist der frühere Eigenbau-Server (siehe [Eigenbau (Legacy)](#eigenbau-legacy)).

Stand aller Angaben: 15.12.2026.

## Schnellstart ohne Anmeldung

| Profil | URL | Werkzeuge | Limit |
| --- | --- | --- | --- |
| free | `https://mos-systems.ch/mcp/free` | 7: Status, Doku, Werkzeugsuche, UID, IBAN, QR-Referenz | 10 pro Minute, 100 pro Tag, je IP |
| docs | `https://mos-systems.ch/mcp/docs` | 3: Doku durchsuchen, Doku lesen, Werkzeugsuche | 30 pro Minute, 300 pro Tag, je IP |

Beide Profile liefern keine Kundendaten.

Die beiden Client-Beispiele folgen der Herstellerdokumentation und sind nicht getestet.

Claude Code (nicht getestet):

```bash
claude mcp add --transport http mos-systems-free https://mos-systems.ch/mcp/free
```

Cursor (nicht getestet; Datei `.cursor/mcp.json` im Projekt oder `~/.cursor/mcp.json`):

```json
{
  "mcpServers": {
    "mos-systems-free": {
      "url": "https://mos-systems.ch/mcp/free"
    }
  }
}
```

Weitere Clients unter [Verbinden](#verbinden).

## Anmeldung

Für Kontakte, Rechnungen, Projekte und Webhooks braucht es eine Anmeldung. Der Server kennt zwei Wege: OAuth 2 (Standard) und API-Key.

Beide Wege setzen ein Konto bei MOS Systems voraus; Autorisierungsserver ist `https://mos-systems.ch`. Die Verbindung sieht nur die Daten des Mandanten aus der Anmeldung und nie mehr, als der angemeldete Benutzer selbst darf. Voraussetzung für Datenabfragen ist laut MOS Systems das Modul MOS.API im eigenen MOS-Konto (für OAuth wie für den API-Key; nicht geprüft).

### OAuth 2

OAuth 2 mit Autorisierungscode, PKCE (`S256`, Pflicht) und dynamischer Client-Registrierung. Ein Client, der die MCP-Anmeldung beherrscht, braucht nur die URL `https://mos-systems.ch/mcp`; die Anmeldung läuft im Browser.

| Zweck | URL |
| --- | --- |
| Discovery, geschützte Ressource | `https://mos-systems.ch/.well-known/oauth-protected-resource` |
| Discovery, Autorisierungsserver | `https://mos-systems.ch/.well-known/oauth-authorization-server` |
| Autorisierung | `https://mos-systems.ch/oauth/authorize` |
| Token | `https://mos-systems.ch/api/oauth/token` |
| Dynamische Client-Registrierung | `https://mos-systems.ch/api/oauth/register` |
| Widerruf | `https://mos-systems.ch/api/oauth/revoke` |

Die Ressource `https://mos-systems.ch/mcp` nennt als Autorisierungsserver `https://mos-systems.ch` und nimmt das Token nur in der Kopfzeile an (`bearer_methods_supported: header`). Grant-Typen: `authorization_code` und `refresh_token`. Client-Authentifizierung am Token-Endpunkt: `none`, `client_secret_post` oder `client_secret_basic`.

| Scope | Bedeutung |
| --- | --- |
| `contacts:read` | Kontakte lesen (`mos_contacts_search`, `mos_contact_get`) |
| `invoices:read` | Rechnungen lesen (`mos_invoices_list`, `mos_invoice_get`) |
| `projects:read` | Projekte lesen (`mos_projects_list`, `mos_project_get`) |
| `webhooks:read` | Webhooks lesen (`mos_webhooks_list`) |
| `offline_access` | Refresh-Token, damit die Verbindung nach Ablauf des Zugriffstokens bestehen bleibt |

### API-Key

Alternative für Clients ohne OAuth:

1. Im Developer Portal <https://mos-systems.ch/apps/developer> einen Schlüssel erzeugen. Dafür braucht es die MOS-Anmeldung und die MOS-PIN.
2. Der Client sendet den Schlüssel bei jeder Anfrage als Kopfzeile:

```text
Authorization: Bearer <dein-API-Schluessel>
```

**Sicherheitsregel:** Den Schlüssel nie in den Chat schreiben und nie ins Repository einchecken. In Konfigurationsdateien nur über eine Umgebungsvariable (zum Beispiel `MOS_API_KEY`) einsetzen.

## Profile

| Profil | Titel | URL | Anmeldung | Limit | Werkzeuge | Scopes |
| --- | --- | --- | --- | --- | --- | --- |
| `full` | Alle Werkzeuge | `https://mos-systems.ch/mcp` | OAuth 2 oder API-Key | keines angegeben | 15 | `contacts:read`, `invoices:read`, `projects:read`, `webhooks:read` |
| `free` | Kostenlos ohne Anmeldung | `https://mos-systems.ch/mcp/free` | keine | 10 pro Minute, 100 pro Tag, je IP | 7 | keine |
| `docs` | Dokumentation | `https://mos-systems.ch/mcp/docs` | keine | 30 pro Minute, 300 pro Tag, je IP | 3 | keine |
| `crm` | Kunden und Kontakte | `https://mos-systems.ch/mcp/crm` | OAuth 2 oder API-Key | keines angegeben | 5 | `contacts:read` |
| `finanzen` | Rechnungen und Zahlungsprüfungen | `https://mos-systems.ch/mcp/finanzen` | OAuth 2 oder API-Key | keines angegeben | 6 | `invoices:read` |
| `projekte` | Projekte | `https://mos-systems.ch/mcp/projekte` | OAuth 2 oder API-Key | keines angegeben | 3 | `projects:read` |

Ein `GET` auf jede Profil-URL liefert ohne Anmeldung JSON-Metadaten: Profil, Protokollversionen, Anmeldung, Limit, Werkzeuge und alle Profil-URLs. Protokollversionen: `2025-11-25`, `2025-06-18`, `2025-03-26`, `2024-11-05`.

## Werkzeuge

Alle 15 Werkzeuge lesen nur. «Profile» nennt die Profile, die das Werkzeug führen.

<!-- werkzeuge:start -->
| Werkzeug | Titel | Profile | Scope | Zugriff |
| --- | --- | --- | --- | --- |
| `mos_status` | MOS-Status | full, free | – | nur lesend |
| `mos_whoami` | Wer bin ich? | full, crm, finanzen, projekte | Anmeldung | nur lesend |
| `mos_docs_search` | MOS-Doku durchsuchen | full, free, docs, crm | – | nur lesend |
| `mos_docs_read` | MOS-Doku lesen | full, free, docs, crm | – | nur lesend |
| `mos_discover` | Passendes MOS-Werkzeug finden | full, free, docs | – | nur lesend |
| `mos_uid_check` | UID prüfen (CHE) | full, free, finanzen | – | nur lesend |
| `mos_iban_check` | IBAN prüfen | full, free, finanzen | – | nur lesend |
| `mos_qr_reference` | QR-Referenz prüfen oder bilden | full, free, finanzen | – | nur lesend |
| `mos_contacts_search` | Kontakte suchen | full, crm | `contacts:read` | nur lesend |
| `mos_contact_get` | Kontakt anzeigen | full, crm | `contacts:read` | nur lesend |
| `mos_invoices_list` | Rechnungen auflisten | full, finanzen | `invoices:read` | nur lesend |
| `mos_invoice_get` | Rechnung anzeigen | full, finanzen | `invoices:read` | nur lesend |
| `mos_projects_list` | Projekte auflisten | full, projekte | `projects:read` | nur lesend |
| `mos_project_get` | Projekt anzeigen | full, projekte | `projects:read` | nur lesend |
| `mos_webhooks_list` | Webhooks auflisten | full | `webhooks:read` | nur lesend |
<!-- werkzeuge:end -->

Die sieben Werkzeuge des Freiprofils tragen `readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false` und haben ein `outputSchema`. Ihre Parameter stehen unten.

Die acht Werkzeuge mit Anmeldung (`mos_whoami` und die sieben Datenwerkzeuge) sind hier nur mit Name, Titel, Profil und Scope aufgeführt. Ein angemeldeter Client erhält ihre Beschreibungen und Parameter-Schemas über `tools/list`.

### Parameter der Werkzeuge ohne Anmeldung

#### mos_status

Keine Parameter. Liefert den Betriebszustand: Version, Protokoll, Profil, Serverzeit, ohne Kundendaten.

#### mos_docs_search

Volltextsuche in der öffentlichen MOS-Dokumentation. Liefert Titel, Ausschnitt und ID für `mos_docs_read`.

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `query` | Text, 2 bis 200 Zeichen | ja | keiner | Suchbegriffe, zum Beispiel «QR-Rechnung Referenz» |
| `limit` | Ganzzahl, 1 bis 20 | nein | 5 | Anzahl Treffer |
| `offset` | Ganzzahl, 0 bis 200 | nein | 0 | Startposition für das Blättern |

#### mos_docs_read

Liefert eine Doku-Seite als Markdown, seitenweise.

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `id` | Text, 1 bis 300 Zeichen | ja | keiner | Doku-ID aus `mos_docs_search` |
| `offset` | Ganzzahl, ab 0 | nein | 0 | Zeichenposition; der Wert `next_offset` der vorigen Seite |
| `max_chars` | Ganzzahl, 500 bis 20000 | nein | 8000 | Höchstens so viele Zeichen je Seite |

#### mos_discover

Nimmt eine Aufgabe in Worten und liefert passende Werkzeuge (mit Verfügbarkeit in dieser Verbindung), Prompts, Module und Doku-Seiten. Lokal, ohne KI-Anbieter.

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `task` | Text, 3 bis 500 Zeichen | ja | keiner | Aufgabe, zum Beispiel «Welche Rechnungen sind überfällig?» |
| `limit` | Ganzzahl, 1 bis 10 | nein | 5 | Höchstens so viele Doku-Treffer |

#### mos_uid_check

Prüft eine Schweizer Unternehmens-Identifikationsnummer: Format, Prüfziffer (MOD 11, eCH-0097) und den MWST- oder HR-Zusatz. Offline, kein Registerabgleich.

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `uid` | Text, 1 bis 40 Zeichen | ja | keiner | UID, zum Beispiel `CHE-123.456.788 MWST` |

#### mos_iban_check

Prüft Länderlänge und Prüfsumme (MOD 97) einer IBAN und erkennt eine QR-IBAN (IID 30000 bis 31999).

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `iban` | Text, 1 bis 64 Zeichen | ja | keiner | IBAN, mit oder ohne Leerzeichen |

#### mos_qr_reference

Prüft eine QR-Referenz (27 Ziffern, MOD 10 rekursiv) oder eine SCOR-Referenz (ISO 11649) oder bildet sie aus einer Belegnummer. Kein Feld ist im Schema als Pflicht markiert.

| Name | Typ | Pflicht | Standard | Bedeutung |
| --- | --- | --- | --- | --- |
| `mode` | `validate` oder `create` | nein | `validate` | Prüfen oder bilden |
| `reference` | Text, 1 bis 64 Zeichen | nein | keiner | Zu prüfende Referenz (bei `validate`) |
| `type` | `QRR` oder `SCOR` | nein | keiner | Referenztyp (bei `create`) |
| `source` | Text, 1 bis 120 Zeichen | nein | keiner | Belegnummer, aus der die Referenz gebildet wird (bei `create`) |

### Ressource und Prompt

| Art | Name | Inhalt |
| --- | --- | --- |
| Ressource | `mos://api/openapi.json` | OpenAPI 3.1 der MOS Public-API v1 |
| Prompt | `mos_api_integration` | Argumente `goal`, `language`, `lang` (alle optional) |

Ressource und Prompt sind nicht live abgerufen (siehe [Annahmen](#annahmen)); in welchen Profilen sie verfügbar sind, ist nicht geprüft.

### Host-Vorgaben

Der Host (der Client, nicht das Modell) kann Vorgaben setzen, als Kopfzeile oder über `params._meta["ch.mos-systems/overrides"]`. Vorrang: Kopfzeile vor `_meta` vor Werkzeug-Argument.

| Kopfzeile | Schlüssel in `_meta` | Wirkung |
| --- | --- | --- |
| `X-MOS-Lang` | `lang` | Sprache der Beschriftungen und Prompts: `de`, `en`, `fr`, `it`, `sq` |
| `X-MOS-Redact` | `redact` | Maskiert die Felder `email`, `phone`, `address`, `vat_number`, `iban`, `notes` |
| `X-MOS-Max-Results` | `max_results` | Deckel 1 bis 100 für `limit` jedes Listenwerkzeugs |

## Verbinden

Kein Client wurde gegen diesen Server getestet. Die Anleitungen folgen der Herstellerdokumentation vom 15.12.2026; Menünamen können abweichen, nicht getestet.

Das Freiprofil ist je IP begrenzt. claude.ai und Claude Desktop verbinden eigene Connectors laut Herstellerdoku von den Servern des Anbieters aus, nicht vom eigenen Rechner. Wie sich das Limit je IP dort und bei anderen Clients auswirkt, die vom Anbieter aus verbinden, ist nicht geprüft; für regelmässige Nutzung die Anmeldung auf `https://mos-systems.ch/mcp` verwenden.

### Claude

**claude.ai und Claude Desktop (eigener Connector).** Entfernte Server trägt man nicht in `claude_desktop_config.json` ein. Diese Datei gilt für lokale Server. Claude, auch die Desktop-App, verbindet entfernte Connectors von den Servern von Anthropic aus, nicht vom eigenen Rechner. Weg laut Hilfeseite (abgerufen am 16.12.2026): Connectors-Seite (`claude.ai/customize/connectors`), «+ Add», «Add custom connector», die URL eintragen, «Continue», den vorgeschlagenen Namen prüfen, die Anmeldung wählen, «Add». Für den offiziellen Server «OAuth» und «Automatic registration (DCR)» (der Server bietet dynamische Client-Registrierung; «Claude's OAuth client (CIMD)» nur, wenn MOS das ausdrücklich unterstützt, das ist hier nicht belegt). Für das Freiprofil «No sign-in». «API key» mit «Send as: Authorization: Bearer» nennt die Hilfeseite ebenfalls. Im Free-Tarif ist höchstens ein eigener Connector möglich. Der Klickweg ist nicht getestet. Quelle: <https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp>

```text
Name:            MOS Systems
URL:             https://mos-systems.ch/mcp
Sign-in method:  OAuth
OAuth client:    Automatic registration (DCR)
```

```text
Name:            MOS Systems (ohne Anmeldung)
URL:             https://mos-systems.ch/mcp/free
Sign-in method:  No sign-in
```

**Claude Code.** Quelle: <https://code.claude.com/docs/en/mcp> (nicht getestet).

OAuth (danach in Claude Code `/mcp` ausführen und im Browser anmelden):

```bash
claude mcp add --transport http mos-systems https://mos-systems.ch/mcp
```

Freiprofil ohne Anmeldung:

```bash
claude mcp add --transport http mos-systems-free https://mos-systems.ch/mcp/free
```

API-Key aus der Umgebungsvariable `MOS_API_KEY`:

```bash
claude mcp add --transport http mos-systems https://mos-systems.ch/mcp \
  --header "Authorization: Bearer $MOS_API_KEY"
```

Das Beispiel ist für bash oder zsh; in Windows PowerShell `$env:MOS_API_KEY` statt `$MOS_API_KEY` schreiben (siehe [Testen](#testen)). Die Shell setzt den Wert beim Hinzufügen ein. Diese Variante deshalb nicht mit `--scope project` verwenden, sonst steht der Schlüssel in der `.mcp.json` des Projekts. Für eine geteilte `.mcp.json` die Variable als Platzhalter eintragen (ein entfernter Server braucht dort `"type": "http"`):

```json
{
  "mcpServers": {
    "mos-systems": {
      "type": "http",
      "url": "https://mos-systems.ch/mcp",
      "headers": { "Authorization": "Bearer ${MOS_API_KEY}" }
    }
  }
}
```

Die Ordner unter [`skills/`](skills) lassen sich als Claude-Skills verwenden (je eine `SKILL.md` mit `name` und `description`).

### Cursor

Die Herstellerdoku unter `https://cursor.com/docs/mcp` ist am 16.12.2026 dieselbe Seite wie <https://docs.grok.com/build/agents-window/mcp> (Stand der Seite 09.12.2026) und nennt das Produkt «Grok Build». Dateinamen und Pfade heissen weiterhin `.cursor/…`. Ein entfernter Server steht dort mit `url` (Streamable HTTP oder SSE), ohne Feld `type`. OAuth läuft mit PKCE und dynamischer Registrierung, sobald der Server die Metadaten veröffentlicht; ein statischer Client ist für MOS nicht nötig. Quellen: <https://docs.grok.com/build/agents-window/mcp> und <https://docs.grok.com/build/agents-window/reference/plugins.md> (Klickweg nicht getestet).

OAuth, Datei `.cursor/mcp.json` (Projekt) oder `~/.cursor/mcp.json` (alle Projekte). Laut Herstellerdoku meldet sich der Client mit PKCE und dynamischer Registrierung an:

```json
{
  "mcpServers": {
    "mos-systems": {
      "url": "https://mos-systems.ch/mcp"
    }
  }
}
```

API-Key aus der Umgebungsvariable `MOS_API_KEY`:

```json
{
  "mcpServers": {
    "mos-systems": {
      "url": "https://mos-systems.ch/mcp",
      "headers": { "Authorization": "Bearer ${env:MOS_API_KEY}" }
    }
  }
}
```

**Plugin dieses Repositorys.** [`.cursor-plugin/plugin.json`](.cursor-plugin/plugin.json) bringt die Skills unter [`skills/`](skills), die Regel [`rules/mos-data.mdc`](rules/mos-data.mdc) und die Serververbindung aus [`mcp.json`](mcp.json). `mcp.json` nennt fest `https://mos-systems.ch/mcp` und sendet keine Kopfzeile; die Anmeldung übernimmt der Host über OAuth (laut Herstellerdoku, nicht getestet). Für das Freiprofil ohne Anmeldung (`https://mos-systems.ch/mcp/free`) oder für die Variante mit API-Key den Server von Hand eintragen, wie in den Beispielen oben. Das Plugin hat keine Einstellungen.

### ChatGPT

Laut Hilfeseite von OpenAI heissen eigene MCP-Server dort heute «Plugins». Weg: `chatgpt.com/plugins`, «+», «Add custom MCP server», Name, unter «Connection» die «Server URL», dann die Anmeldung wählen. Verfügbar laut Hilfeseite für Business und Enterprise/Edu, nur im Web. Eine feste Kopfzeile mit API-Key nennt die Hilfeseite nicht als Anmeldeart; für ChatGPT also:

| Anmeldung in ChatGPT | Server-URL |
| --- | --- |
| «OAuth» | `https://mos-systems.ch/mcp` |
| «No authentication» | `https://mos-systems.ch/mcp/free` |

Den «Entwicklermodus» braucht es laut Hilfeseite nicht mehr; andere Seiten von OpenAI beschreiben ihn noch. Menünamen können abweichen, nicht getestet. Quelle: <https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-apps-in-chatgpt>

### Grok

**grok.com.** Laut Herstellerdoku (Seite Stand 10.10.2026, abgerufen am 16.12.2026): `grok.com/connectors`, «New Connector», «Custom», MCP-Server-URL eintragen (`https://mos-systems.ch/mcp` oder `https://mos-systems.ch/mcp/free`). Die Seite beschreibt kein JSON für diesen Dialog und keine Einzelheiten zur Anmeldung. Der Server muss öffentlich erreichbar sein. Menünamen können abweichen, nicht getestet. Quelle: <https://docs.grok.com/grok/connectors.md>

**xAI-API.** Die Responses-API kennt ein Werkzeug vom Typ `mcp`. Pflichtfelder laut Doku (Seite Stand 09.12.2026, abgerufen am 16.12.2026): `server_url` und `server_label`. Transporte: Streaming HTTP und SSE. Optional `headers` und `authorization`. Ein Eintrag für das Freiprofil, gebildet aus den dokumentierten Feldern (nicht getestet). Quelle: <https://docs.grok.com/developers/tools/remote-mcp.md>

```json
{
  "type": "mcp",
  "server_url": "https://mos-systems.ch/mcp/free",
  "server_label": "mos-systems"
}
```

**Grok Build.** Siehe [Cursor](#cursor).

## Sicherheit und Datenschutz

- Alle Werkzeuge lesen nur. Über diesen Server wird nichts angelegt, geändert, gesendet oder gelöscht.
- Der Mandant ergibt sich aus der Anmeldung, nie aus Argumenten. So steht es auch in den `instructions` des Servers.
- Die Rechte einer Verbindung sind nie grösser als die des angemeldeten Benutzers und die gewährten Scopes.
- Das Freiprofil und das Doku-Profil liefern keine Kundendaten.
- Der Host kann Felder maskieren lassen (`X-MOS-Redact`, siehe [Host-Vorgaben](#host-vorgaben)), etwa wenn der KI-Anbieter keine Personendaten sehen soll.
- API-Keys nie in den Chat, nie ins Repository. Ein OAuth-Token lässt sich am Widerrufs-Endpunkt `https://mos-systems.ch/api/oauth/revoke` widerrufen. Wie sich eine verbundene KI-App in MOS wieder trennen lässt, steht in der MOS-Doku zum MCP-Server (Link am Anfang dieser README, Anmeldung nötig).

## Testen

Die Beispiele brauchen keine Anmeldung und verändern keine Daten. Die MCP-Aufrufe gehen an das Freiprofil, das auf 100 Aufrufe je Tag und IP begrenzt ist.

Die Shell-Beispiele in dieser README sind für bash oder zsh (macOS, Linux, Git Bash). In Windows PowerShell `curl.exe` statt `curl` und `$env:MOS_API_KEY` statt `$MOS_API_KEY` verwenden; die Anführungszeichen und die Zeilenfortsetzung `\` müssen dort angepasst werden.

Metadaten des Profils:

```bash
curl -s https://mos-systems.ch/mcp/free
```

`initialize`:

```bash
curl -s https://mos-systems.ch/mcp/free \
  -H 'accept: application/json, text/event-stream' \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}'
```

Erwartet: `serverInfo.name` «mos-systems», `serverInfo.version` «1.0.0», Fähigkeiten `tools`, `resources`, `prompts`, `completions`.

`tools/list`:

```bash
curl -s https://mos-systems.ch/mcp/free \
  -H 'accept: application/json, text/event-stream' \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

Erwartet: 7 Werkzeuge (`mos_status`, `mos_docs_search`, `mos_docs_read`, `mos_discover`, `mos_uid_check`, `mos_iban_check`, `mos_qr_reference`), alle mit `readOnlyHint: true`. Mit `jq` gezählt: `… | jq '.result.tools | length'` ergibt `7`.

OAuth-Discovery:

```bash
curl -s https://mos-systems.ch/.well-known/oauth-protected-resource
curl -s https://mos-systems.ch/.well-known/oauth-authorization-server
```

Abgleich dieses Repositorys:

```bash
npm run compare        # offline: README gegen die Snapshots test/official-profiles.json und test/official-free-tools.json
npm run compare:live   # holt ohne Zugangsdaten die Metadaten der sechs Profile sowie initialize und tools/list von /mcp/free
npm run smoke:live     # offizieller MCP-SDK-Client gegen die Live-Endpunkte, ohne Anmeldung (nicht in CI)
```

Lokale Prüfungen ohne Netz (dieselben Schritte wie in CI, Node 20 oder neuer):

```bash
npm ci
npm run typecheck   # Produktionscode und Tests
npm run validate
npm test
npm run build
npm run smoke
npm run compare
```

`npm run smoke:live` verbindet mit Streamable HTTP (und mit SSE, falls Streamable HTTP scheitert), führt `initialize` und `tools/list` aus und ruft ein Werkzeug ohne Anmeldung auf. Geprüft werden `https://mos-systems.ch/mcp`, `https://mos-systems.ch/mcp/free` und der Eigenbau-Server aus [Eigenbau (Legacy)](#eigenbau-legacy). Das Ergebnis des Laufs vom 16.12.2026 steht in [`docs/SMOKE.md`](docs/SMOKE.md). Der Klickweg in Claude Desktop, Cursor und Grok bleibt nicht getestet.

## Annahmen

Geprüft am 15.12.2026 (ohne Anmeldung):

- `GET` auf alle sechs Profil-URLs: Profile, Titel, Limits, Scopes, Werkzeugnamen und Titel wie in den Tabellen oben (Snapshot `test/official-profiles.json`).
- `initialize` und `tools/list` auf `https://mos-systems.ch/mcp/free` und `https://mos-systems.ch/mcp/docs`: 7 und 3 Werkzeuge, Parameter der Freiprofil-Werkzeuge wie oben (Snapshot `test/official-free-tools.json`).
- OAuth-Discovery unter beiden `/.well-known/`-Adressen: Endpunkte, Grant-Typen, PKCE `S256`, Scopes wie unter [Anmeldung](#anmeldung).

Nicht geprüft:

- Die acht Werkzeuge mit Anmeldung: Beschreibungen und Parameter. Es wurde keine angemeldete Verbindung aufgebaut und kein Schlüssel verwendet.
- Der OAuth-Ablauf selbst (Registrierung, Anmeldung, Token-Ausgabe): nur die Discovery-Adressen wurden abgerufen.
- Der API-Key-Weg (Kopfzeile `Authorization: Bearer`, Developer Portal mit MOS-PIN, Modul MOS.API): Angaben von MOS Systems, nicht mit einem Schlüssel geprüft.
- Ressource `mos://api/openapi.json` und Prompt `mos_api_integration`: aus dem Quellstand der Plattform, nicht live abgerufen.
- Die Klickwege in Claude Desktop, Cursor, ChatGPT und Grok: aus der Herstellerdokumentation, abgerufen am 16.12.2026, nicht getestet. Der SDK-Client gegen die Live-Endpunkte: [`docs/SMOKE.md`](docs/SMOKE.md).
- Limits der angemeldeten Profile (die Metadaten nennen keines), Gültigkeitsdauer der Token und die Form der Fehlerantworten.

## Eigenbau (Legacy)

<!-- legacy:start -->
Der Code unter `src/` ist der frühere Eigenbau-Server dieses Repositorys. Er läuft unter `https://mcp.mos-systems.ch/mcp`, kennt nur den API-Key (kein OAuth) und hat andere Werkzeugnamen als der offizielle Server. Er ist kein offizieller Weg mehr und bekommt keine neuen Funktionen. Live liefert er 15 Werkzeuge; der Stand unter `src/` (mit `mos_where_is`, Ressource `mos://map`, Infoseite und korrigierter Beschriftung des Rechnungsstatus) ist dort nicht ausgeliefert. Der Veraltet-Hinweis (Variante A) ist am 16.12.2026 zur Auslieferung freigegeben: jede Antwort setzt `Deprecation` und `Link`, und ohne leeres `MOS_SUNSET_DATE` auch `Sunset` auf den 15.03.2027. Die Infoseite nennt diese Abschaltung. Ein Merge nach `main` liefert den Host nicht aus. Die Schritte stehen in [`docs/DEPLOY_PLESK.md`](docs/DEPLOY_PLESK.md). [`test/pending-deploy.json`](test/pending-deploy.json) bleibt gefüllt, bis der Host den Hinweis liefert und `npm run compare:live` zu den Snapshots passt. Entschieden am 15.12.2026: Der Eigenbau läuft für eine Übergangsfrist bis zum 15.03.2027 weiter und wird danach abgeschaltet.

Wer den Eigenbau nutzt, stellt auf `https://mos-systems.ch/mcp` um:

| Zweck | Eigenbau (Legacy) | Offizieller Server |
| --- | --- | --- |
| Betriebszustand | `mos_get_health` | `mos_status` |
| Identität | `mos_get_me` | `mos_whoami` |
| OpenAPI | `mos_get_openapi` | Ressource `mos://api/openapi.json` |
| Kontakte suchen | `mos_list_contacts` | `mos_contacts_search` |
| Kontakt anzeigen | `mos_get_contact` | `mos_contact_get` |
| Rechnungen auflisten | `mos_list_invoices` | `mos_invoices_list` |
| Rechnung anzeigen | `mos_get_invoice` | `mos_invoice_get` |
| Projekte auflisten | `mos_list_projects` | `mos_projects_list` |
| Projekt anzeigen | `mos_get_project` | `mos_project_get` |
| Webhooks auflisten | `mos_list_webhooks` | `mos_webhooks_list` |
| Webhooks verwalten | `mos_create_webhook`, `mos_delete_webhook`, `mos_list_webhook_deliveries` | entfällt (Webhooks verwaltet man in der MOS-App unter Einstellungen → «API & Integrationen» → «Webhooks», prüfen; per REST mit einem Schlüssel aus dem Developer Portal, Scope `webhooks:write`) |
| MOS.Answer | `mos_chat`, `mos_get_answer_billing` | entfällt (MOS.Answer nutzt man in der MOS-App) |
| Wegweiser | `mos_where_is`, Ressource `mos://map` | `mos_discover`, dazu `mos_docs_search` und `mos_docs_read` |
| Prompts | fünf deutsche Prompts | entfallen; der offizielle Server hat den Prompt `mos_api_integration` |

Betrieb und Schalter des Eigenbaus: [`docs/DEPLOY_PLESK.md`](docs/DEPLOY_PLESK.md). Lokal bauen und starten (Node 20 oder neuer):

```bash
npm ci
npm run build
MOS_TRANSPORT=http PORT=8787 node dist/index.js
```
<!-- legacy:end -->

## English

MOS Systems is Swiss business software for small and medium-sized companies. Its official MCP server, `https://mos-systems.ch/mcp` (Streamable HTTP), lets an AI assistant look up contacts, invoices and projects, read the public MOS documentation and run Swiss checks (UID, IBAN, QR reference). All tools are read-only. The server is operated by the MOS platform; this repository holds documentation, plugin manifests and skills, not the server code. The code under `src/` is the former self-built server (legacy).

- No sign-in: `https://mos-systems.ch/mcp/free` (7 tools, 10 per minute, 100 per day per IP) and `https://mos-systems.ch/mcp/docs` (3 tools, 30 per minute, 300 per day per IP).
- Sign-in: OAuth 2 with PKCE (`S256`) and dynamic client registration, discovery at `https://mos-systems.ch/.well-known/oauth-protected-resource` and `https://mos-systems.ch/.well-known/oauth-authorization-server`. Alternative: an API key from the Developer Portal (`https://mos-systems.ch/apps/developer`, MOS login and MOS PIN required; data queries need the MOS.API module), sent as `Authorization: Bearer <key>`. Never paste a key into a chat or commit it.
- Profiles `crm`, `finanzen` and `projekte` narrow the tool set to one area; the tables above list tools, titles and scopes.
- Client instructions above follow the vendors' documentation. The pages were read again on 16 December 2026. The click paths in Claude Desktop, Cursor / Grok Build and Grok were not tested. `npm run smoke:live` runs the official MCP SDK client against the live endpoints; the result is in `docs/SMOKE.md`.

### How to test it

None of these calls changes data or needs credentials. The free profile allows 100 calls per day per IP. The commands are for bash or zsh; in Windows PowerShell use `curl.exe` and adapt the quoting.

1. Metadata of the free profile:

```bash
curl -s https://mos-systems.ch/mcp/free
```

2. `initialize`. Expect `serverInfo.name` "mos-systems" and version "1.0.0":

```bash
curl -s https://mos-systems.ch/mcp/free \
  -H 'accept: application/json, text/event-stream' \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}'
```

3. `tools/list`. Expect 7 tools, all with `readOnlyHint: true`:

```bash
curl -s https://mos-systems.ch/mcp/free \
  -H 'accept: application/json, text/event-stream' \
  -H 'content-type: application/json' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

4. OAuth discovery:

```bash
curl -s https://mos-systems.ch/.well-known/oauth-protected-resource
curl -s https://mos-systems.ch/.well-known/oauth-authorization-server
```

5. From this repository: `npm run compare` (offline, README against the snapshots in `test/`) and `npm run compare:live` (live, without credentials). Local checks without network: `npm ci`, `npm run typecheck`, `npm run validate`, `npm test`, `npm run build`, `npm run smoke`, `npm run compare`.

### Assumptions

- Checked on 15 December 2026 without credentials: profile metadata of all six profiles, `initialize` and `tools/list` on `/mcp/free` and `/mcp/docs`, OAuth discovery.
- Not checked: descriptions and parameters of the eight tools that need sign-in, the OAuth flow itself (registration, sign-in, token issue) and the API key path (Bearer header, Developer Portal, MOS.API module), the resource `mos://api/openapi.json` and the prompt `mos_api_integration` (taken from the platform source), client menus and configurations (vendor documentation, not tested), limits of the signed-in profiles, token lifetime and error formats.
