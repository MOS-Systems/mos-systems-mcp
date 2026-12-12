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

Note: `GET /` on the subdomain shows the Plesk default page from the document root. That page is not part of this server.
