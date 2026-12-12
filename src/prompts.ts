import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { GetPromptResult } from "@modelcontextprotocol/sdk/types.js";
import * as z from "zod/v4";

const RULES =
  "Zuerst mos_where_is aufrufen und Adresse sowie Menü nur von dort übernehmen. Beträge, Namen und Nummern nur aus MOS, mit Währung. Nichts endgültig löschen. Den API-Schlüssel nie in den Chat schreiben. HTTP 402 heisst: Modul nicht gebucht oder kein MOS.Answer-Guthaben. Nicht selbst aktivieren.";

function user(text: string): GetPromptResult {
  return { messages: [{ role: "user", content: { type: "text", text } }] };
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    "offerte_vorbereiten",
    {
      title: "Offerte vorbereiten",
      description:
        "Offerte als Entwurf vorbereiten. Freigabe: Entwurf. Nichts versenden, bevor die Person Empfänger, Betrag und Text ausdrücklich bestätigt hat.",
      argsSchema: {
        kunde: z.string().min(1).max(200).optional().describe("Kundenname, falls schon bekannt."),
      },
    },
    ({ kunde }) =>
      user(
        [
          "Bereite eine Offerte in MOS vor. Nur ein Entwurf, nichts versenden.",
          kunde ? `Kunde: ${kunde}.` : "Den Kunden zuerst klären.",
          "Freigabe: Entwurf. Versenden ist «bestätigen» und braucht ein ausdrückliches Ja zu Empfänger, Betrag und Text.",
          "mos_where_is mit «Offerte» aufrufen. Offerten liegen unter Belege, nicht unter Preisanfragen.",
          "Es gibt kein Werkzeug, das Offerten anlegt. Fehlende Preise, Mengen und den MwSt-Satz erfragen, nichts raten.",
          "Den Entwurf zuerst im Chat zeigen. In MOS erst nach Ja als Entwurf anlegen und danach sagen, wo er liegt.",
          RULES,
        ].join("\n"),
      ),
  );

  server.registerPrompt(
    "offene_rechnungen",
    {
      title: "Offene Rechnungen prüfen",
      description:
        "Offene, teilweise bezahlte und überfällige Rechnungen nur lesen. Freigabe: lesen. Mahnen und versenden nur mit ausdrücklichem Ja.",
    },
    () =>
      user(
        [
          "Prüfe die offenen Rechnungen in MOS. Nur lesen.",
          "Freigabe: lesen. Mahnen, versenden, Zahlung erfassen oder stornieren ist «bestätigen» und braucht ein ausdrückliches Ja.",
          "mos_where_is mit «offene Rechnungen» aufrufen.",
          "mos_list_invoices getrennt mit status 1 (offen), status 3 (teilweise bezahlt) und status 4 (überfällig) aufrufen. Nummer, Kunde, Betrag, Währung und Status nur aus der Antwort zeigen. meta.total für die Anzahl nutzen.",
          "Eine einzelne Rechnung mit mos_get_invoice lesen, wenn die Person das will.",
          "«Überfällig» nur für Rechnungen mit status 4 sagen. Status 5 ist storniert, status 6 ein Entwurf; beide gehören nicht zu den offenen Rechnungen.",
          RULES,
        ].join("\n"),
      ),
  );

  server.registerPrompt(
    "ticket_ueberblick",
    {
      title: "Ticket-Überblick",
      description:
        "Offene Support-Tickets zusammenfassen. Freigabe: lesen. Antworten an Kundschaft nur mit ausdrücklichem Ja.",
    },
    () =>
      user(
        [
          "Gib einen Überblick der offenen Support-Tickets in MOS. Nur lesen.",
          "Freigabe: lesen. «Antwort senden» und «Senden + Gelöst» gehen an die Kundschaft und brauchen ein ausdrückliches Ja zum gezeigten Text.",
          "mos_where_is mit «Ticket» aufrufen. Es gibt kein Ticket-Werkzeug; der Weg ist die Oberfläche unter Tickets / Helpdesk.",
          "Pro Ticket nur Nummer, Kunde, Betreff, Priorität, Status und wer zugewiesen ist. Interne Notizen und öffentliche Antworten auseinanderhalten.",
          "Verknüpfte Zugangsdaten nicht öffnen. Strg+Enter nicht verwenden, das sendet sofort.",
          RULES,
        ].join("\n"),
      ),
  );

  server.registerPrompt(
    "kunde_nachschlagen",
    {
      title: "Kunde nachschlagen",
      description: "Einen Kunden oder Kontakt in MOS lesen. Freigabe: lesen. Anlegen nur als Entwurf mit Ja. Nicht löschen.",
      argsSchema: {
        name: z.string().min(1).max(200).describe("Name, Firma oder Ort."),
      },
    },
    ({ name }) =>
      user(
        [
          `Schlage den Kunden «${name}» in MOS nach. Nur lesen.`,
          "Freigabe: lesen. Einen neuen Kontakt anzulegen ist ein Entwurf und braucht Ja. Kunden werden archiviert, nicht gelöscht.",
          `mos_where_is mit «${name}» oder «Kunde» aufrufen.`,
          "mos_list_contacts mit q und einem kleinen limit aufrufen. Bei mehreren Treffern die Unterscheidungsmerkmale zeigen und nachfragen.",
          "mos_get_contact nur für den gewählten Kontakt, und nur die gefragten Felder nennen.",
          RULES,
        ].join("\n"),
      ),
  );

  server.registerPrompt(
    "modul_finden",
    {
      title: "Modul finden",
      description:
        "Ein MOS-Modul oder einen Menüpunkt finden. Freigabe: lesen. Aktivieren im Store bucht kostenpflichtig und braucht ausdrückliches Ja.",
      argsSchema: {
        begriff: z.string().min(1).max(200).describe("Modul oder Aufgabe, z. B. Kasse, Lohn, Website."),
      },
    },
    ({ begriff }) =>
      user(
        [
          `Finde in MOS, wo «${begriff}» liegt und ob dafür ein Modul gebucht ist.`,
          "Freigabe: lesen. «Aktivieren» und «Holen» im Store buchen kostenpflichtig und brauchen ein ausdrückliches Ja zu Modul und Preis.",
          `mos_where_is mit «${begriff}» aufrufen und Modul, Menü, Adresse, Werkzeug und Gebucht-Status aus dem Ergebnis nennen.`,
          "Steht dort «unbekannt», weil die Live-Karte fehlt: das sagen. mos_get_me zeigt die Module des Schlüssels, Preise nur vom Bildschirm im Store ablesen.",
          "HTTP 402 nicht durch Buchen beheben.",
          RULES,
        ].join("\n"),
      ),
  );
}
