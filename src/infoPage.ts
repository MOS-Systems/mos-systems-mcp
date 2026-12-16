/**
 * Static page for GET / on the MCP host. No scripts, no external resources, no forms:
 * it only says what the service is and where to go. German and English.
 * This is the former self-built (legacy) server; the page opens with a deprecation
 * notice that points to the official MOS MCP server.
 */

import { DEFAULT_SUCCESSOR_URL } from "./config.js";

const REPOSITORY = "https://github.com/MOS-Systems/mos-systems-mcp";
/** README section on the legacy server, with the mapping of old to new tool names. */
const REPOSITORY_LEGACY = `${REPOSITORY}#eigenbau-legacy`;
const WEBSITE = "https://mos-systems.ch";
/** Profile of the official server that needs no sign-in. */
const OFFICIAL_FREE_URL = "https://mos-systems.ch/mcp/free";

/** Strict policy: the page needs nothing but its own inline styles. */
export const INFO_PAGE_HEADERS: Record<string, string> = {
  "content-type": "text/html; charset=utf-8",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "cache-control": "public, max-age=300",
};

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** German date (15.03.2027) and English date (15 March 2027), both in UTC. */
function sunsetDates(sunsetAt: number): { de: string; en: string } {
  const date = new Date(sunsetAt);
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    de: `${pad(date.getUTCDate())}.${pad(date.getUTCMonth() + 1)}.${date.getUTCFullYear()}`,
    en: `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`,
  };
}

export function infoPage(version: string, successorUrl: string = DEFAULT_SUCCESSOR_URL, sunsetAt?: number): string {
  const successor = escapeHtml(successorUrl);
  const shutdown =
    sunsetAt === undefined
      ? ""
      : (() => {
          const dates = sunsetDates(sunsetAt);
          return `<p>Abschaltung: nach dem ${dates.de} (00:00:00 UTC). Bis dahin bleibt dieser Server erreichbar.</p>
<p lang="en">Shutdown: after ${dates.en} (00:00:00 UTC). This server stays reachable until then.</p>
`;
        })();
  return `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MOS Systems MCP (Legacy)</title>
<meta name="description" content="Former self-built MCP server of MOS Systems (legacy, deprecated). The official MOS Systems MCP server is ${successor}.">
<style>
body{font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:44rem;margin:2rem auto;padding:0 1rem;color:#1a1a1a;background:#fff}
h1{font-size:1.5rem;margin:0 0 .25rem}h2{font-size:1.1rem;margin:1.75rem 0 .5rem}
a{color:#0b57d0}code{background:#f2f2f2;padding:.1rem .3rem;border-radius:3px}
.note{border:1px solid #d0d0d0;border-radius:6px;padding:.75rem 1rem;background:#fafafa}
.deprecated{border:2px solid #b3261e;border-radius:6px;padding:.75rem 1rem;margin:1rem 0 1.5rem;background:#fdecea}
.deprecated h2{margin:0 0 .5rem;color:#8c1d18}
footer{margin-top:2rem;font-size:.875rem;color:#555}
@media (prefers-color-scheme:dark){body{color:#eee;background:#111}a{color:#8ab4f8}code{background:#2a2a2a}.note{background:#1b1b1b;border-color:#444}.deprecated{background:#2a1413;border-color:#f2b8b5}.deprecated h2{color:#f2b8b5}footer{color:#aaa}}
</style>
</head>
<body>
<main>
<h1>MOS Systems MCP (Legacy)</h1>
<section class="deprecated" id="veraltet" aria-labelledby="veraltet-titel">
<h2 id="veraltet-titel">Veraltet / Deprecated</h2>
<p><strong>Dieser Server ist der frühere Eigenbau (Legacy) und veraltet.</strong> Der offizielle MCP-Server von MOS Systems ist <a href="${successor}">${successor}</a> (Anmeldung mit OAuth oder API-Key). Ohne Anmeldung: <a href="${OFFICIAL_FREE_URL}">${OFFICIAL_FREE_URL}</a>. Die Werkzeugnamen unterscheiden sich; die Zuordnung steht in der <a href="${REPOSITORY_LEGACY}">README des Repos</a>.</p>
<p lang="en"><strong>This server is the former self-built (legacy) server and is deprecated.</strong> The official MOS Systems MCP server is <a href="${successor}">${successor}</a> (sign in with OAuth or an API key). Without sign-in: <a href="${OFFICIAL_FREE_URL}">${OFFICIAL_FREE_URL}</a>. The tool names differ; the mapping is in the <a href="${REPOSITORY_LEGACY}">repository README</a>.</p>
${shutdown}</section>
<p>Model-Context-Protocol-Server für <a href="${WEBSITE}">MOS Systems</a>, die Schweizer Business-Plattform für KMU. KI-Assistenten lesen damit Kunden, Rechnungen und Projekte, verwalten Webhooks und fragen MOS.Answer, mit dem eigenen MOS-API-Schlüssel.</p>
<p lang="en">Model Context Protocol server for <a href="${WEBSITE}">MOS Systems</a>, the Swiss business platform for SMEs. AI assistants use it to read customers, invoices and projects, manage webhooks and ask MOS.Answer, with your own MOS API key.</p>

<h2>Endpunkte / Endpoints</h2>
<ul>
<li>MCP (Streamable HTTP): <code>POST /mcp</code></li>
<li>Health: <code>GET <a href="/health">/health</a></code></li>
</ul>
<p>Anmeldung: <code>Authorization: Bearer &lt;MOS-API-Schlüssel&gt;</code> oder <code>X-MOS-API-Key</code>. Mandantendaten nur mit gebuchtem Modul MOS.API.<br>
<span lang="en">Authentication: <code>Authorization: Bearer &lt;MOS API key&gt;</code> or <code>X-MOS-API-Key</code>. Tenant data requires the MOS.API module.</span></p>

<p class="note"><strong>API-Schlüssel nie in den Chat einfügen.</strong> Den Schlüssel nur in der Verbindung des Assistenten hinterlegen.<br>
<strong lang="en">Never paste your API key into the chat.</strong> <span lang="en">Store it only in the assistant's connection settings.</span></p>

<h2>Mehr / More</h2>
<ul>
<li>Quellcode und Anleitung / Source and setup: <a href="${REPOSITORY}">${REPOSITORY.replace("https://", "")}</a></li>
<li>MOS Systems: <a href="${WEBSITE}">${WEBSITE.replace("https://", "")}</a></li>
</ul>
</main>
<footer>MOS Systems GmbH · Version ${escapeHtml(version)}</footer>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}
