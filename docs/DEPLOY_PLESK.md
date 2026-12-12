# Deploy on Plesk (Phusion Passenger)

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
npm run compare:live
```

`/health` must return HTTP 200 JSON with `"version":"1.0.0"`. `compare:live` must report identical `tools/list` and `initialize`.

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
