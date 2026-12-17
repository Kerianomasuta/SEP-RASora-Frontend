/**
 * [Domain Engine] Logic xác thực & phân quyền tài khoản cục bộ
 * Mục đích: Xử lý đăng nhập, đăng ký (mặc định Customer), kiểm tra số điện thoại VN và các ràng buộc không cho tự khóa/hạ quyền Admin cuối cùng.
 */

import type {
  AdminUserRecord,
  AuthProvider,
  UserRole,
  UserSession,
} from "@/types/ras";

export interface SignInInput {
  email: string;
  name: string;
  phone: string;
  address: string;
  /** Used only when the email has no account yet. */
  role: UserRole;
  provider: AuthProvider;
  register: boolean;
}

export type SignInResult =
  | { ok: true; session: UserSession; users: AdminUserRecord[] }
  | { ok: false; error: string };

const normalize = (email: string) => email.trim().toLowerCase();

function toSession(user: AdminUserRecord, provider: AuthProvider): UserSession {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    authProvider: provider,
  };
}

/**
 * Signs in against the shared user list. A known email takes the role and
 * lock state stored for it; an unknown one is added (register is always a
 * customer).
 */
export function signIn(
  users: AdminUserRecord[],
  input: SignInInput
): SignInResult {
  const email = normalize(input.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Email chưa đúng định dạng." };
  }

  const existing = users.find((u) => normalize(u.email) === email);
  if (existing) {
    if (input.register) {
      return { ok: false, error: "Email này đã có tài khoản. Hãy đăng nhập." };
    }
    if (existing.status === "locked") {
      return {
        ok: false,
        error: "Tài khoản này đã bị khóa. Liên hệ Admin để mở lại.",
      };
    }
    return { ok: true, session: toSession(existing, input.provider), users };
  }

  const nextNumber =
    users.reduce((max, u) => Math.max(max, Number(u.id.slice(4)) || 0), 0) + 1;
  const created: AdminUserRecord = {
    id: `USR-${String(nextNumber).padStart(2, "0")}`,
    name: input.name.trim() || email,
    email,
    phone: input.phone,
    address: input.address,
    role: input.register ? "customer" : input.role,
    authProvider: input.provider,
    otpVerified: input.register,
    status: "active",
    joinedAt: new Date().toLocaleDateString("vi-VN"),
  };
  return {
    ok: true,
    session: toSession(created, input.provider),
    users: [...users, created],
  };
}

export type UserChange = { role: UserRole } | { lock: boolean };

/** Returns why an admin may not make this change, or null when it is allowed. */
export function userChangeBlocker(
  users: AdminUserRecord[],
  actorId: string,
  targetId: string,
  change: UserChange
): string | null {
  const target = users.find((u) => u.id === targetId);
  if (!target) return "Không tìm thấy tài khoản.";
  if (targetId === actorId) {
    return "lock" in change
      ? "Bạn không thể tự khóa tài khoản của mình."
      : "Bạn không thể tự đổi vai trò của mình.";
  }
  const removesAdmin =
    target.role === "admin" &&
    target.status === "active" &&
    ("lock" in change ? change.lock : change.role !== "admin");
  if (removesAdmin) {
    const activeAdmins = users.filter(
      (u) => u.role === "admin" && u.status === "active"
    ).length;
    if (activeAdmins <= 1) {
      return "Hệ thống cần ít nhất một Admin đang hoạt động.";
    }
  }
  return null;
}

export function applyUserChange(
  users: AdminUserRecord[],
  targetId: string,
  change: UserChange
): AdminUserRecord[] {
  return users.map((u) =>
    u.id !== targetId
      ? u
      : "lock" in change
        ? { ...u, status: change.lock ? "locked" : "active" }
        : { ...u, role: change.role }
  );
}

/** Vietnamese mobile number: 10 digits starting with 0, spaces allowed. */
export function isValidVnPhone(phone: string): boolean {
  return /^0[35789]\d{8}$/.test(phone.replace(/[\s.-]/g, ""));
}
