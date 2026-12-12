import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerConfig } from "./config.js";
import { registerMapResource, registerWhereIs } from "./map.js";
import { MosClient } from "./mosClient.js";
import { registerPrompts } from "./prompts.js";
import { SERVER_INSTRUCTIONS as HTTP_RULES } from "./toolText.js";
import { registerTools } from "./tools.js";

export const SERVER_VERSION = "1.0.0";

/**
 * Short guide for any assistant: where MOS modules live, which tool to call,
 * the approval levels, and the rule against deletion. Key and HTTP rules follow.
 */
export const MOS_GUIDE = [
  "MOS-Wegweiser. Bevor Sie einen Menüpunkt oder eine Adresse nennen: rufen Sie mos_where_is auf oder lesen Sie die Ressource mos://map. Adressen und Menütexte nur aus der Karte übernehmen, nie raten. Before naming a menu or URL, call mos_where_is or read mos://map. Never guess a path.",
  "Module und wo sie liegen (Web-App nach dem Login auf https://mos-systems.ch): Kunden /kunden (mos_list_contacts, mos_get_contact). Offerten /sales/estimates, nur Oberfläche, nicht mit Preisanfragen /sales/devis verwechseln. Rechnungen /sales/invoices (mos_list_invoices, mos_get_invoice); den QR-Zahlteil gibt es nur mit hinterlegtem Bankkonto, keinen eigenen Menüpunkt. Mahnungen /finance/reminders. Buchhaltung /finance, Kontenplan /setup/finance/accounts, Journal /finance/journal, MWST /finance/mwst-abrechnung, nur Oberfläche. Projekte /projects, Aufgaben /tasks, Rapporte /rapport (mos_list_projects, mos_get_project). Tickets im Schnellzugriff /support, nur Oberfläche. Dokumente /utilities/explorer. Websites /apps/websites, Domains /apps/websites?tab=domains. Team-Chat /apps/tel/nachrichten. Kasse /kasse/<Mandantenkürzel>, Kürzel nicht raten, Oberfläche nach der Kassenanmeldung unbestätigt. Personal /personal/staff, Lohn /personal/payroll. Store /modul/shop, Lizenzen /store/licenses. API-Schlüssel /apps/developer.",
  "Werkzeug: Kontakte, Rechnungen und Projekte mit den gleichnamigen Lese-Werkzeugen. mos_get_me zeigt den Schlüssel und die gebuchten Module. mos_where_is kennt den Buchungsstand nicht und sagt dann «Gebucht: unbekannt». Webhooks (mos_create_webhook, mos_delete_webhook) nur nach ausdrücklichem Ja; Deaktivieren beendet Zustellungen. mos_chat ist kostenpflichtig (MOS.Answer-Guthaben) und nur nach ausdrücklichem Ja. Alles andere über die Oberfläche, der Weg steht in der Karte.",
  "Freigabe: lesen ist frei. Entwurf heisst anlegen nur mit Ja, nichts wird versendet. Bestätigen (senden, buchen, bezahlen, mahnen, veröffentlichen, Lohn, MWST, Module aktivieren, Webhooks, mos_chat) nur mit ausdrücklichem Ja zum gezeigten Inhalt. Endgültig löschen ist verboten: Kunden archivieren, Belege stornieren, Konten deaktivieren, Dokumente verschieben oder umbenennen.",
  "HTTP 402 heisst: das Modul ist nicht gebucht, oder MOS.Answer hat kein Guthaben. Nicht selbst aktivieren oder buchen. Den API-Schlüssel nie in den Chat schreiben oder wiederholen.",
].join("\n");

export const SERVER_INSTRUCTIONS = `${MOS_GUIDE}\n\n${HTTP_RULES}`;

export function createMcpServer(config: ServerConfig, fetchImpl: typeof fetch = fetch): McpServer {
  const client = new MosClient(config, fetchImpl);
  const server = new McpServer(
    {
      name: "mos-systems",
      version: SERVER_VERSION,
      title: "MOS Systems",
      websiteUrl: "https://mos-systems.ch",
    },
    { instructions: SERVER_INSTRUCTIONS },
  );
  registerTools(server, config, client);
  registerMapResource(server, config, client);
  registerWhereIs(server, config, client);
  registerPrompts(server);
  return server;
}
