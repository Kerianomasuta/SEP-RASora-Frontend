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

declare const process: { env: Record<string, string | undefined> };

const REQUEST_TIMEOUT_MS = 15_000;

let sessionExpiredHandler: (() => void) | null = null;

export function getMobileApiBaseUrl(): string {
  const raw =
    process.env.EXPO_PUBLIC_API_URL ??
    process.env.EXPO_PUBLIC_API_BASE_URL ??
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

  const controller = new AbortController();
  let timedOut = false;
  const externalSignal = init?.signal;

  const onExternalAbort = () => {
    controller.abort();
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await globalThis.fetch(input, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new Error("Request timed out");
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }

  const setCookieHeader = extractSetCookieValues(response.headers);
  const tokenUpdates = parseSetCookieTokens(setCookieHeader);

  if (
    response.ok &&
    (tokenUpdates.accessToken === undefined ||
      tokenUpdates.refreshToken === undefined)
  ) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.toLowerCase().includes("application/json")) {
      try {
        const body = (await response.clone().json()) as Record<string, unknown>;
        if (
          tokenUpdates.accessToken === undefined &&
          typeof body?.accessToken === "string" &&
          body.accessToken.length > 0
        ) {
          tokenUpdates.accessToken = body.accessToken;
        }
        if (
          tokenUpdates.refreshToken === undefined &&
          typeof body?.refreshToken === "string" &&
          body.refreshToken.length > 0
        ) {
          tokenUpdates.refreshToken = body.refreshToken;
        }
      } catch {
        // Ignore non-parseable JSON bodies when falling back from Set-Cookie
      }
    }
  }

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
