/**
 * [Utility / Helper] Bộ chuyển đổi vai trò & kiểm tra dữ liệu Auth/Mail dùng chung cho Web và Mobile
 * Mục đích: Ánh xạ vai trò Backend sang role chuẩn, kiểm tra độ dài mật khẩu (8 ký tự – 72 byte UTF-8), định dạng SĐT, mã OTP 6 chữ số và UUID v4 (không phụ thuộc trình duyệt hay Node).
 */

import type {
  NormalizedUserRole,
  ServerSessionUserDto,
} from "../types/auth.types";

export const MIN_PASSWORD_CHARS = 8;
export const MAX_PASSWORD_UTF8_BYTES = 72;

export function mapBackendRoleToUserRole(role: string): NormalizedUserRole {
  const normalized = role.trim().toUpperCase();
  if (normalized === "ADMIN") return "admin";
  if (normalized === "DESIGNER") return "designer";
  return "customer";
}

export function getUtf8ByteLength(value: string): number {
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(value).length;
  }
  // Fallback chuẩn UTF-8 cho runtime React Native cũ không có TextEncoder
  let bytes = 0;
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code <= 0xffff) bytes += 3;
    else bytes += 4;
  }
  return bytes;
}

export function validateNewPassword(password: string): string | null {
  if (!password || Array.from(password).length < MIN_PASSWORD_CHARS) {
    return `Mật khẩu mới phải có ít nhất ${MIN_PASSWORD_CHARS} ký tự.`;
  }
  if (getUtf8ByteLength(password) > MAX_PASSWORD_UTF8_BYTES) {
    return `Mật khẩu mới không được vượt quá ${MAX_PASSWORD_UTF8_BYTES} byte UTF-8.`;
  }
  return null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function normalizePhoneForBackend(phone: string): string {
  return phone.trim().replace(/\s+/g, "");
}

export function isValidBackendPhone(phone: string): boolean {
  const normalized = normalizePhoneForBackend(phone);
  return /^\+?\d+$/.test(normalized);
}

export function isValidOtpCode(otp: string): boolean {
  return /^[0-9]{6}$/.test(otp.trim());
}

export function isValidUuidV4(uuid: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    uuid.trim(),
  );
}

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeUtf8Bytes(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder("utf-8").decode(bytes);
  }
  let result = "";
  let i = 0;
  while (i < bytes.length) {
    const byte1 = bytes[i++] ?? 0;
    if (byte1 < 0x80) {
      result += String.fromCharCode(byte1);
    } else if (byte1 < 0xe0) {
      const byte2 = bytes[i++] ?? 0;
      const code = ((byte1 & 0x1f) << 6) | (byte2 & 0x3f);
      result += String.fromCharCode(code);
    } else if (byte1 < 0xf0) {
      const byte2 = bytes[i++] ?? 0;
      const byte3 = bytes[i++] ?? 0;
      const code =
        ((byte1 & 0x0f) << 12) | ((byte2 & 0x3f) << 6) | (byte3 & 0x3f);
      result += String.fromCharCode(code);
    } else {
      const byte2 = bytes[i++] ?? 0;
      const byte3 = bytes[i++] ?? 0;
      const byte4 = bytes[i++] ?? 0;
      const codePoint =
        (((byte1 & 0x07) << 18) |
          ((byte2 & 0x3f) << 12) |
          ((byte3 & 0x3f) << 6) |
          (byte4 & 0x3f)) -
        0x10000;
      result += String.fromCharCode(
        0xd800 + (codePoint >> 10),
        0xdc00 + (codePoint & 0x3ff),
      );
    }
  }
  return result;
}

function decodeBase64UrlToUtf8(input: string): string | null {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    return null;
  }
  const padLength = (4 - (normalized.length % 4)) % 4;
  if (padLength === 3) {
    return null;
  }
  const padded = normalized + "=".repeat(padLength);
  const bytes: number[] = [];

  for (let i = 0; i < padded.length; i += 4) {
    const c1 = padded[i];
    const c2 = padded[i + 1];
    const c3 = padded[i + 2];
    const c4 = padded[i + 3];

    const v1 = BASE64_ALPHABET.indexOf(c1);
    const v2 = BASE64_ALPHABET.indexOf(c2);
    const v3 = c3 === "=" ? 0 : BASE64_ALPHABET.indexOf(c3);
    const v4 = c4 === "=" ? 0 : BASE64_ALPHABET.indexOf(c4);

    if (v1 < 0 || v2 < 0 || v3 < 0 || v4 < 0) {
      return null;
    }

    const triple = (v1 << 18) | (v2 << 12) | (v3 << 6) | v4;
    bytes.push((triple >> 16) & 0xff);
    if (c3 !== "=") bytes.push((triple >> 8) & 0xff);
    if (c4 !== "=") bytes.push(triple & 0xff);
  }

  return decodeUtf8Bytes(new Uint8Array(bytes));
}

export function decodeAccessTokenPayload(
  token: string,
): ServerSessionUserDto | null {
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;

  const decoded = decodeBase64UrlToUtf8(parts[1]);
  if (!decoded) return null;

  try {
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const payload = parsed as Record<string, unknown>;
    if (
      typeof payload.userId !== "string" ||
      typeof payload.deviceId !== "string" ||
      typeof payload.fullName !== "string" ||
      typeof payload.role !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      deviceId: payload.deviceId,
      fullName: payload.fullName,
      email: typeof payload.email === "string" ? payload.email : undefined,
      phone: typeof payload.phone === "string" ? payload.phone : undefined,
      role: payload.role,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function isAccessTokenExpired(
  payload: Pick<ServerSessionUserDto, "exp">,
  skewSeconds = 5,
): boolean {
  return payload.exp > 0 && payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}
