import type { IncomingMessage, ServerResponse } from "node:http";
import { loadConfig } from "./config.js";
import { handleNodeRequest } from "./nodeAdapter.js";

/** Vercel Node function. vercel.json rewrites every path to this handler. */
export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await handleNodeRequest(loadConfig(process.env), req, res);
}
