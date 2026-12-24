export {
  getUtf8ByteLength,
  isValidBackendPhone,
  isValidEmail,
  isValidOtpCode,
  isValidUuidV4,
  MAX_PASSWORD_UTF8_BYTES,
  MIN_PASSWORD_CHARS,
  normalizePhoneForBackend,
  validateNewPassword,
} from "@shared";

export function isValidVnPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s.-]/g, "");
  return /^0[35789]\d{8}$/.test(cleaned);
}
