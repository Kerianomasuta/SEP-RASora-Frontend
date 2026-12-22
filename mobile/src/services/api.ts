/**
 * [API Service] Khởi tạo API client dùng chung & các instance Auth/Mail API cho RASora Mobile.
 * Kết nối @rasora/shared với Expo SecureStore (hỗ trợ cả Set-Cookie lẫn JSON body lồng trong `data` hoặc phẳng).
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

function pickNonEmptyToken(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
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
        const nestedData =
          body?.data && typeof body.data === "object" && !Array.isArray(body.data)
            ? (body.data as Record<string, unknown>)
            : null;

        if (tokenUpdates.accessToken === undefined) {
          const candidateAccess =
            pickNonEmptyToken(nestedData?.accessToken) ??
            pickNonEmptyToken(body?.accessToken);
          if (candidateAccess) {
            tokenUpdates.accessToken = candidateAccess;
          }
        }

        if (tokenUpdates.refreshToken === undefined) {
          const candidateRefresh =
            pickNonEmptyToken(nestedData?.refreshToken) ??
            pickNonEmptyToken(body?.refreshToken);
          if (candidateRefresh) {
            tokenUpdates.refreshToken = candidateRefresh;
          }
        }
      } catch {
        // Bỏ qua lỗi đọc JSON fallback khi phản hồi không có thân JSON hợp lệ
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
