/**
 * [Utility / Helper] Bộ lưu trữ bảo mật token, cookie & nhà cung cấp xác thực cho RASora Mobile.
 * Sử dụng expo-secure-store trên thiết bị gốc kèm bộ nhớ đệm dự phòng trên môi trường không hỗ trợ (VD: Web).
 */
import * as SecureStore from "expo-secure-store";
import type { AuthProviderType } from "../models";

const ACCESS_TOKEN_KEY = "rasora_access_token";
const REFRESH_TOKEN_KEY = "rasora_refresh_token";
const AUTH_PROVIDER_KEY = "rasora_auth_provider";
const USER_EMAIL_KEY = "rasora_user_email";

export interface StoredAuthTokens {
  accessToken?: string;
  refreshToken?: string;
  authProvider?: AuthProviderType;
  userEmail?: string;
}

export interface TokenUpdate {
  accessToken?: string | null;
  refreshToken?: string | null;
  authProvider?: AuthProviderType | null;
  userEmail?: string | null;
}

const memoryFallback = new Map<string, string>();
let secureStoreAvailablePromise: Promise<boolean> | null = null;

async function isSecureStoreAvailable(): Promise<boolean> {
  if (!secureStoreAvailablePromise) {
    secureStoreAvailablePromise = SecureStore.isAvailableAsync().catch(() => false);
  }
  return secureStoreAvailablePromise;
}

async function readKey(key: string): Promise<string | undefined> {
  if (await isSecureStoreAvailable()) {
    const value = await SecureStore.getItemAsync(key);
    return value ?? undefined;
  }
  return memoryFallback.get(key);
}

async function writeKey(key: string, value: string): Promise<void> {
  if (await isSecureStoreAvailable()) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  memoryFallback.set(key, value);
}

async function deleteKey(key: string): Promise<void> {
  if (await isSecureStoreAvailable()) {
    await SecureStore.deleteItemAsync(key);
    return;
  }
  memoryFallback.delete(key);
}

/**
 * Split a combined Set-Cookie header string without breaking on commas inside Expires=... dates.
 */
function splitSetCookieHeader(header: string): string[] {
  const cookies: string[] = [];
  let start = 0;
  let inExpires = false;

  for (let i = 0; i < header.length; i += 1) {
    const ch = header[i];
    if (ch === ";") {
      inExpires = false;
      continue;
    }
    if (!inExpires && header.slice(i, i + 8).toLowerCase() === "expires=") {
      inExpires = true;
      continue;
    }
    if (ch === ",") {
      if (inExpires) {
        // RFC 6265 dates contain a single comma after the weekday (e.g. "Wed, 21 Oct ...")
        inExpires = false;
        continue;
      }
      const part = header.slice(start, i).trim();
      if (part) cookies.push(part);
      start = i + 1;
    }
  }

  const tail = header.slice(start).trim();
  if (tail) cookies.push(tail);
  return cookies;
}

/**
 * Extract accessToken / refreshToken mutations from one or more Set-Cookie header values.
 * Empty values or Max-Age=0 map to `null` so logout cookie clears wipe stored tokens.
 */
export function parseSetCookieTokens(
  setCookieInput: string | string[] | null | undefined
): TokenUpdate {
  if (!setCookieInput) return {};

  const cookieStrings = Array.isArray(setCookieInput)
    ? setCookieInput.flatMap((entry) => splitSetCookieHeader(entry))
    : splitSetCookieHeader(setCookieInput);

  const updates: TokenUpdate = {};

  for (const rawCookie of cookieStrings) {
    const segments = rawCookie.split(";").map((segment) => segment.trim());
    const nameValue = segments[0];
    if (!nameValue) continue;

    const eqIndex = nameValue.indexOf("=");
    if (eqIndex <= 0) continue;

    const name = nameValue.slice(0, eqIndex).trim();
    const rawValue = nameValue.slice(eqIndex + 1).trim();
    if (name !== "accessToken" && name !== "refreshToken") continue;

    const isClearedByMaxAge = segments.slice(1).some((attr) => {
      const match = attr.match(/^max-age\s*=\s*(-?\d+)$/i);
      return match ? Number(match[1]) <= 0 : false;
    });

    let decodedValue = rawValue;
    try {
      decodedValue = decodeURIComponent(rawValue);
    } catch {
      decodedValue = rawValue;
    }

    updates[name] = !decodedValue || isClearedByMaxAge ? null : decodedValue;
  }

  return updates;
}

export async function getStoredTokens(): Promise<StoredAuthTokens> {
  const [accessToken, refreshToken, rawProvider, rawEmail] = await Promise.all([
    readKey(ACCESS_TOKEN_KEY),
    readKey(REFRESH_TOKEN_KEY),
    readKey(AUTH_PROVIDER_KEY),
    readKey(USER_EMAIL_KEY),
  ]);

  const authProvider: AuthProviderType | undefined =
    rawProvider === "local" || rawProvider === "google" ? rawProvider : undefined;
  const userEmail =
    typeof rawEmail === "string" && rawEmail.trim().length > 0
      ? rawEmail.trim()
      : undefined;

  return { accessToken, refreshToken, authProvider, userEmail };
}

export async function saveStoredTokens(update: TokenUpdate): Promise<void> {
  const tasks: Promise<void>[] = [];

  if (update.accessToken === null) {
    tasks.push(deleteKey(ACCESS_TOKEN_KEY));
  } else if (typeof update.accessToken === "string" && update.accessToken.length > 0) {
    tasks.push(writeKey(ACCESS_TOKEN_KEY, update.accessToken));
  }

  if (update.refreshToken === null) {
    tasks.push(deleteKey(REFRESH_TOKEN_KEY));
  } else if (typeof update.refreshToken === "string" && update.refreshToken.length > 0) {
    tasks.push(writeKey(REFRESH_TOKEN_KEY, update.refreshToken));
  }

  // Chỉ ghi/xóa authProvider và userEmail khi được truyền tường minh để luồng refreshToken nền không làm mất trạng thái
  if (update.authProvider === null) {
    tasks.push(deleteKey(AUTH_PROVIDER_KEY));
  } else if (update.authProvider === "local" || update.authProvider === "google") {
    tasks.push(writeKey(AUTH_PROVIDER_KEY, update.authProvider));
  }

  if (update.userEmail === null) {
    tasks.push(deleteKey(USER_EMAIL_KEY));
  } else if (typeof update.userEmail === "string" && update.userEmail.trim().length > 0) {
    tasks.push(writeKey(USER_EMAIL_KEY, update.userEmail.trim()));
  }

  await Promise.all(tasks);
}

export async function clearStoredTokens(): Promise<void> {
  await Promise.all([
    deleteKey(ACCESS_TOKEN_KEY),
    deleteKey(REFRESH_TOKEN_KEY),
    deleteKey(AUTH_PROVIDER_KEY),
    deleteKey(USER_EMAIL_KEY),
  ]);
}

export function buildCookieHeader(tokens: StoredAuthTokens): string | undefined {
  const pairs: string[] = [];
  if (tokens.accessToken) pairs.push(`accessToken=${tokens.accessToken}`);
  if (tokens.refreshToken) pairs.push(`refreshToken=${tokens.refreshToken}`);
  return pairs.length > 0 ? pairs.join("; ") : undefined;
}
