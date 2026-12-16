# Smoke-Test der Live-Endpunkte

Stand: 16.12.2026, Lauf mit `npm run smoke:live` (`scripts/smoke-live.mjs`).

Der Client ist der offizielle MCP-SDK-Client (`@modelcontextprotocol/sdk`, Klasse `Client` mit `StreamableHTTPClientTransport`; `SSEClientTransport` nur, wenn Streamable HTTP keine Verbindung aufbaut). Es wird kein Schlüssel und kein `Authorization`-Header gesendet. Das Skript steht nicht in der CI, weil das Freiprofil auf 10 Aufrufe je Minute und 100 je Tag und IP begrenzt ist. `npm run smoke` prüft weiterhin nur den lokalen Bau.

SSE war in diesem Lauf nicht nötig. Alle drei Endpunkte haben auf Streamable HTTP geantwortet.

## https://mcp.mos-systems.ch/mcp (Eigenbau, aktueller Host)

| Schritt | Ergebnis |
| --- | --- |
| connect | ok, Streamable HTTP |
| initialize | ok, Server `mos-systems` `1.0.0` |
| tools/list | ok, 15 Werkzeuge (`mos_get_health` bis `mos_get_answer_billing`; `mos_where_is` fehlt, der Host läuft also noch nicht auf dem Stand unter `src/`) |
| Werkzeug `mos_get_health` | aufgerufen, Antwort ist ein Fehler: ohne API-Key kein MOS-Aufruf. Text beginnt mit «Kein MOS-API-Key auf diesem Request.» |

`GET /health` liefert `version` `1.0.0` und die bisherigen CORS-Kopfzeilen, ohne `Deprecation`, `Link` oder `Sunset`. `GET /` ist weiterhin die Plesk-Standardseite (`x-powered-by: PleskLin`), nicht die Infoseite.

## https://mos-systems.ch/mcp (offizieller Server)

| Schritt | Ergebnis |
| --- | --- |
| connect | Streamable HTTP erreicht den Server. `initialize` wird mit JSON-RPC `-32001` abgelehnt: «Authentication required: MOS API key or OAuth access token». |
| initialize | nicht ohne Anmeldung |
| tools/list | nicht ausgeführt |
| Werkzeug | nicht ausgeführt |

Das ist die erwartete Antwort des vollen Profils. Der Verweis auf die geschützte Ressource lautet `https://mos-systems.ch/.well-known/oauth-protected-resource/mcp`.

## https://mos-systems.ch/mcp/free (offizieller Server, ohne Anmeldung)

| Schritt | Ergebnis |
| --- | --- |
| connect | ok, Streamable HTTP |
| initialize | ok, Server `mos-systems` `1.0.0` |
| tools/list | ok, 7 Werkzeuge: `mos_status`, `mos_docs_search`, `mos_docs_read`, `mos_discover`, `mos_uid_check`, `mos_iban_check`, `mos_qr_reference` |
| Werkzeug `mos_status` | ok, ohne Anmeldung. Auszug: `status` `ok`, `profile` `free`, `authenticated` `false`, `protocol_version` `2025-11-25` |

Exit-Code des Laufs: 0.

## Clients

Die Schnipsel für Claude Desktop, Cursor (Grok Build) und Grok stehen in der README, Abschnitt [Verbinden](../README.md#verbinden). Abgleich am 16.12.2026:

- Claude Desktop und claude.ai: entfernte Server über «Add custom connector», nicht über `claude_desktop_config.json`. Quelle: <https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp>
- Cursor / Grok Build: `url` in `.cursor/mcp.json` oder `~/.cursor/mcp.json`, ohne Feld `type`. `https://cursor.com/docs/mcp` und <https://docs.grok.com/build/agents-window/mcp> sind dieselbe Seite (Stand der Seite 09.12.2026).
- grok.com: Dialog unter `grok.com/connectors`, kein JSON. Quelle: <https://docs.grok.com/grok/connectors.md> (Stand 10.10.2026). Die API nutzt `server_url` und `server_label`. Quelle: <https://docs.grok.com/developers/tools/remote-mcp.md> (Stand 09.12.2026).

Die Klickwege in den drei Oberflächen sind nicht getestet. Der SDK-Lauf ersetzt das nicht.
