# Deploy on Plesk (Phusion Passenger), Legacy server only

> **Legacy only.** This guide applies only to the former self-built server in `src/` (`https://mcp.mos-systems.ch`).
> The official MOS Systems MCP server is `https://mos-systems.ch/mcp`. It is run by the MOS platform and is not deployed from this repository.
> Any deployment of the legacy server, including the deprecation notice below, needs the owner's approval first. The deprecation notice has not been deployed.

This is how `https://mcp.mos-systems.ch` runs: a Plesk subdomain with the Node.js extension, behind Cloudflare. The settings below follow the deployment of 2026-12-07. They were not re-checked in the Plesk panel for this repository version.

## Build

```bash
npm ci
npm run build
```

Upload `package.json`, `package-lock.json`, `app.js`, `dist/`, `README.md`, and `LICENSE`. Do not upload `node_modules`, `.env`, or any key. On the server, **NPM install** installs the runtime dependencies. If you deploy from git without `dist/`, run `npm install --include=dev && npm run build` before switching to production.

## Plesk Node.js settings

| Setting | Value |
| --- | --- |
| Node.js version | 20 or 22 (not 18) |
| Application root | the subdomain folder |
| Document root | `public/` (empty folder) |
| Application startup file | `app.js` |
| Application mode | production |
| Environment | optional `MOS_API_ORIGIN=https://mos-systems.ch`, `MOS_FETCH_TIMEOUT_MS=25000` |

Do not set `PORT`; Passenger sets it. Do not put a MOS API key in the panel. Each caller sends their own key.

## Check

```bash
curl -s https://mcp.mos-systems.ch/health
```

`/health` must return HTTP 200 JSON with `"version":"1.0.0"`. Note: `npm run compare:live` compares this repository with the official server `https://mos-systems.ch/mcp`, not with the legacy server, so it is not a check for this deployment.

## Info page on `/`

From this version the app answers `GET /` with a short static info page (German and English, no scripts, no external resources). On 2026-12-12, `GET https://mcp.mos-systems.ch/` still returned the Plesk «Domain Default page» (header `x-powered-by: PleskLin`): a file in the document root is served before the request reaches Passenger. `/health` and `/mcp` are not affected, because no file of that name exists there.

Steps in Plesk (not yet carried out; check each step on the panel):

1. **Websites & Domains → mcp.mos-systems.ch → Node.js:** note *Application root* and *Document root*.
2. **File Manager → document root:** rename the Plesk default page `index.html` to `index.html.plesk-default` (reversible). If the document root holds other files of the default page (for example `css/`, `img/`, `favicon.ico`), move them into a folder outside the document root as well. The document root should end up empty.
3. If the document root is not an empty folder `public/` inside the application root, create that folder and set it as *Document root* (as in the table above).
4. Deploy this build (`dist/` with `dist/infoPage.js`) and press **Restart App** in the Node.js panel.
5. If Cloudflare still shows the old page, purge the cache for `https://mcp.mos-systems.ch/` only.

Check afterwards:

```bash
curl -sI https://mcp.mos-systems.ch/ | grep -iE "content-type|content-security-policy"
# expected: content-type: text/html; charset=utf-8 and content-security-policy: default-src 'none'; …
curl -s https://mcp.mos-systems.ch/ | grep -c "MOS Systems MCP"
curl -s https://mcp.mos-systems.ch/health
```

`/robots.txt` is answered by Cloudflare before the request reaches the app; the app itself returns 404 for it, as before.

## Limits and switches

| Variable | Default | Note |
| --- | --- | --- |
| `MOS_MAX_REQUEST_BYTES` | `1000000` | Larger request bodies on `POST /mcp` get HTTP 413. |
| `MOS_LIVE_MAP` | `false` | Leave off until MOS serves `GET /api/v1/public/ai/map`; `mos_where_is` then uses the bundled map. |

## Deprecation notice (prepared, not deployed)

From this repository version the legacy server marks itself as deprecated. Nothing else changes: same tools, same `/health` body, `SERVER_VERSION` stays `1.0.0`.

- `GET /` opens with a notice in German and English: this server is the former self-built (legacy) server and is deprecated; the official MOS Systems MCP server is `https://mos-systems.ch/mcp` (sign in with OAuth or an API key, without sign-in `https://mos-systems.ch/mcp/free`); the tool names differ, the mapping is in the [repository README](https://github.com/MOS-Systems/mos-systems-mcp#eigenbau-legacy). The page names no shutdown date and still has no scripts and no external resources.
- Every HTTP response (`/`, `/health`, `/mcp` including errors and `OPTIONS`, 404, 413) carries these headers, in the Node server (Plesk), the Vercel function and the Worker alike:

| Header | Value with the defaults | Standard |
| --- | --- | --- |
| `Deprecation` | `@1797292800` (15 December 2026, 00:00:00 UTC) | RFC 9745: a date, `@` followed by Unix seconds |
| `Link` | `<https://mos-systems.ch/mcp>; rel="successor-version", <https://github.com/MOS-Systems/mos-systems-mcp#eigenbau-legacy>; rel="deprecation"; type="text/html"` | RFC 5829, RFC 9745 |
| `Sunset` | not sent | RFC 8594: HTTP-date, only when `MOS_SUNSET_DATE` is set |

`Access-Control-Expose-Headers` also lists `Deprecation`, `Link` and `Sunset`, so browser clients can read them. The form `Deprecation: true` from older drafts is not valid under RFC 9745 and is not used.

### Switches

| Variable | Default | Note |
| --- | --- | --- |
| `MOS_SUCCESSOR_URL` | `https://mos-systems.ch/mcp` | Target of `Link: rel="successor-version"` and of the link in the notice on `GET /`. Must be https (http only for localhost), without credentials, query or fragment. |
| `MOS_DEPRECATION_DATE` | `2026-12-15` | ISO date (read as 00:00:00 UTC) or ISO UTC timestamp such as `2026-12-15T00:00:00Z`. Sent as `Deprecation: @<Unix seconds>`. |
| `MOS_SUNSET_DATE` | empty | Optional shutdown date, same format, not earlier than `MOS_DEPRECATION_DATE` (RFC 9745 section 4). Empty means no `Sunset` header. The owner decided on 15 December 2026 that the legacy server is shut down after 15 March 2027: set `MOS_SUNSET_DATE=2027-03-15` when this notice is deployed. |

Invalid values stop the server at start with an error message, like the other variables. On Plesk, set the variables in the Node.js panel under *Environment* only if a value differs from the default; the defaults need no entry.

### Check

Run against your own installation (replace the host; for a local test start the server with `npm run build && npm start`, then use `http://127.0.0.1:8787`):

```bash
curl -sI https://mcp.mos-systems.ch/ | grep -iE "^(deprecation|link|sunset|access-control-expose-headers):"
curl -s -D - -o /dev/null https://mcp.mos-systems.ch/health | grep -iE "^(HTTP/|deprecation:|link:)"
curl -s https://mcp.mos-systems.ch/health
```

Expected with the defaults:

```text
deprecation: @1797292800
link: <https://mos-systems.ch/mcp>; rel="successor-version", <https://github.com/MOS-Systems/mos-systems-mcp#eigenbau-legacy>; rel="deprecation"; type="text/html"
access-control-expose-headers: Mcp-Session-Id, MCP-Protocol-Version, Deprecation, Link, Sunset
```

No `sunset:` line unless `MOS_SUNSET_DATE` is set; then it reads, for example, `sunset: Mon, 15 Mar 2027 00:00:00 GMT`. `/health` still returns `{"ok":true,"service":"mos-systems","version":"1.0.0","transport":"streamable-http","mcp":"/mcp"}`.

`curl -sI` sends `HEAD`, which the app answers on `/`. For `/health` the second command uses `GET`, because the app serves only `GET /health` (a `HEAD` request there gets 404, with the same headers). If the first command still shows `x-powered-by: PleskLin` and none of these headers, the Plesk default page is served before the app (see «Info page on `/`» above).

Deployment: only with the owner's approval. The automated tests (`src/legacy-hinweis.test.ts`) cover the headers and the notice without network access.
