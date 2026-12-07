import { AsyncLocalStorage } from "node:async_hooks";

export type KeyForward = "authorization" | "x-mos-api-key" | "both";

export interface CallerCredentials {
  apiKey?: string;
  forward: KeyForward;
}

export const callerCredentials = new AsyncLocalStorage<CallerCredentials>();

export function currentCredentials(fallback?: CallerCredentials): CallerCredentials | undefined {
  return callerCredentials.getStore() ?? fallback;
}
