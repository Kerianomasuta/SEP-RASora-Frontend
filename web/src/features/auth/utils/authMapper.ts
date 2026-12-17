/**
 * [Utility / Helper] Bộ chuyển đổi và kiểm tra dữ liệu Auth/Mail cho Web (dùng lại validator thuần từ @shared)
 * Mục đích: Re-export các hàm validate dùng chung từ shared/ và cung cấp buildSessionFromJwtUser để ánh xạ sang UserSession của Web.
 */

import type { AuthProvider, UserSession } from "@/types/ras";
import { mapBackendRoleToUserRole } from "@shared/utils/authMapper";
import type { ServerSessionUserDto } from "../types";

export {
  getUtf8ByteLength,
  isValidBackendPhone,
  isValidEmail,
  isValidOtpCode,
  isValidUuidV4,
  mapBackendRoleToUserRole,
  MAX_PASSWORD_UTF8_BYTES,
  MIN_PASSWORD_CHARS,
  normalizePhoneForBackend,
  validateNewPassword,
} from "@shared/utils/authMapper";

export interface SessionDisplayHints {
  email?: string;
  phone?: string;
  address?: string;
  authProvider?: AuthProvider;
}

export function buildSessionFromJwtUser(
  jwtUser: ServerSessionUserDto,
  hints?: SessionDisplayHints,
): UserSession {
  return {
    id: jwtUser.userId,
    name: jwtUser.fullName,
    email: hints?.email ?? jwtUser.email ?? "",
    phone: hints?.phone ?? jwtUser.phone ?? "",
    address: hints?.address ?? "",
    role: mapBackendRoleToUserRole(jwtUser.role),
    authProvider: hints?.authProvider ?? "local",
  };
}
