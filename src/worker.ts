import { loadConfig, type ServerConfig } from "./config.js";
import { createFetchHandler } from "./app.js";

/**
 * Cloudflare Workers entry. Configure the same variables as the Node server
 * (MOS_API_BASE_URL, MOS_OAUTH_ENABLED, …). Do not store a tenant API key here
 * unless this worker serves a single tenant and MOS_ALLOW_ENV_API_KEY_ON_HTTP=true.
 */
export interface WorkerEnv extends Record<string, string | undefined> {
  MOS_API_BASE_URL?: string;
  MOS_OAUTH_ENABLED?: string;
}

let cached: ServerConfig | undefined;

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    // A Worker isolate is started with a fixed env. Avoid serializing env, which may hold secrets.
    cached ??= loadConfig({ ...env });
    return createFetchHandler(cached)(request);
  },
};
