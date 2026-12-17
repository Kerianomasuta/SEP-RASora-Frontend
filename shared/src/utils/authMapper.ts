/**
 * [Utility / Helper] Bộ chuyển đổi vai trò & kiểm tra dữ liệu Auth/Mail dùng chung cho Web và Mobile
 * Mục đích: Ánh xạ vai trò Backend sang role chuẩn, kiểm tra độ dài mật khẩu (8 ký tự – 72 byte UTF-8), định dạng SĐT, mã OTP 6 chữ số và UUID v4 (không phụ thuộc trình duyệt hay Node).
 */

import type { NormalizedUserRole } from "../types/auth.types";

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
