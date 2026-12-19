/**
 * Shared API client & Auth/Mail API instances for RASora Mobile.
 * Bridges @rasora/shared with Expo SecureStore token/cookie persistence.
 */
import { createApiClient, createAuthApi, createMailApi } from "@shared";
import {
  buildCookieHeader,
  getStoredTokens,
  parseSetCookieTokens,
  saveStoredTokens,
} from "./tokenStorage";

export { ApiError, getApiErrorMessage } from "@shared";

declare const process: { env?: Record<string, string | undefined> } | undefined;

let sessionExpiredHandler: (() => void) | null = null;

export function getMobileApiBaseUrl(): string {
  const raw =
    process?.env?.EXPO_PUBLIC_API_URL ??
    process?.env?.EXPO_PUBLIC_API_BASE_URL ??
    "";
  return raw.trim().replace(/\/+$/, "");
}

export function hasMobileRemoteApi(): boolean {
  return getMobileApiBaseUrl().length > 0;
}

export function setMobileSessionExpiredHandler(
  handler: (() => void) | null
): void {
  sessionExpiredHandler = handler;
}

function hasHeaderIgnoreCase(headers: Headers, target: string): boolean {
  const lower = target.toLowerCase();
  let found = false;
  headers.forEach((_value, key) => {
    if (key.toLowerCase() === lower) {
      found = true;
    }
  });
  return found;
}

function extractSetCookieValues(headers: Headers): string | string[] | null {
  const extended = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof extended.getSetCookie === "function") {
    const list = extended.getSetCookie();
    if (Array.isArray(list) && list.length > 0) {
      return list;
    }
  }
  return headers.get("set-cookie");
}

export const mobileFetchImpl: typeof fetch = async (input, init) => {
  const tokens = await getStoredTokens();
  const headers = new Headers(init?.headers);

  if (!hasHeaderIgnoreCase(headers, "cookie")) {
    const cookieHeader = buildCookieHeader(tokens);
    if (cookieHeader) {
      headers.set("Cookie", cookieHeader);
    }
  }

  const response = await globalThis.fetch(input, {
    ...init,
    headers,
  });

  const setCookieHeader = extractSetCookieValues(response.headers);
  const tokenUpdates = parseSetCookieTokens(setCookieHeader);
  if (
    tokenUpdates.accessToken !== undefined ||
    tokenUpdates.refreshToken !== undefined
  ) {
    await saveStoredTokens(tokenUpdates);
  }

  return response;
};

export const mobileApiClient = createApiClient({
  baseUrl: getMobileApiBaseUrl,
  credentials: "include",
  getAuthHeaders: async (): Promise<Record<string, string>> => {
    const { accessToken } = await getStoredTokens();
    return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
  },
  fetchImpl: mobileFetchImpl,
  onSessionExpired: () => {
    sessionExpiredHandler?.();
  },
});

export const authApi = createAuthApi(mobileApiClient);
export const mailApi = createMailApi(mobileApiClient);
