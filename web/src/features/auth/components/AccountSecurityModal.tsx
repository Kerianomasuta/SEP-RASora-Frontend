"use client";

/**
 * [UI Component] Modal Tài khoản & Bảo mật tích hợp đầy đủ OTP Mail, Cập nhật hồ sơ, Đổi mật khẩu và Gửi email đặt lại mật khẩu
 * Mục đích: Cung cấp giao diện thực thi chuỗi API POST /mail/send-otp -> POST /mail/verify-otp -> PATCH /auth/update-user | PATCH /auth/change-password và POST /mail/send-forgot-password-mail.
 */

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Modal from "@/components/common/Modal";
import GoogleIcon from "@/components/common/GoogleIcon";
import { RasoraLogoMark } from "@/components/common/RasoraLogo";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useAccountSecurity } from "../hooks/useAccountSecurity";
import { useOtpVerification } from "../hooks/useOtpVerification";
import {
  CheckCircle2,
  Info,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

type SecurityTab = "profile" | "password" | "reset-link";

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AccountSecurityModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { session, notifyError } = useWorkspace();
  const otp = useOtpVerification();
  const security = useAccountSecurity();

  const [tab, setTab] = useState<SecurityTab>("profile");
  const [otpInput, setOtpInput] = useState("");

  // Profile form state
  const [fullName, setFullName] = useState(session?.name ?? "");
  const [phone, setPhone] = useState(session?.phone ?? "");
  const [isEditingProfile, setIsEditingProfile] = useState(
    () => !(session?.name?.trim() && session?.phone?.trim()),
  );

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetEmail, setResetEmail] = useState(session?.email ?? "");

  useEffect(() => {
    if (session) {
      setFullName(session.name);
      setPhone(session.phone);
    }
  }, [session]);

  if (!session) return null;

  const isGoogle = session.authProvider === "google";
  const hasCompleteProfile = Boolean(
    session.name.trim() && session.phone.trim(),
  );
  const showProfileForm =
    tab === "profile" && (!hasCompleteProfile || isEditingProfile);

  const handleSwitchTab = (next: SecurityTab) => {
    setTab(next);
  };

  const handleToggleEditProfile = () => {
    if (isEditingProfile && hasCompleteProfile) {
      setFullName(session.name);
      setPhone(session.phone);
      setIsEditingProfile(false);
    } else {
      setTab("profile");
      setIsEditingProfile(true);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await otp.verifyOtp(otpInput);
    if (ok) {
      setOtpInput("");
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await security.updateProfile({
      full_name: fullName,
      phone: phone.trim() ? phone : undefined,
    });
    if (ok) {
      otp.consumeVerification();
      setIsEditingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      notifyError("Xác nhận mật khẩu mới không khớp.");
      return;
    }
    const ok = await security.changePassword({
      currentPassword,
      newPassword,
    });
    if (ok) {
      otp.consumeVerification();
      onClose();
      router.replace("/login");
    }
  };

  const needsOtpBox = showProfileForm || (tab === "password" && !isGoogle);

  return (
    <Modal
      title="Tài khoản & Bảo mật"
      onClose={onClose}
      widthClass="max-w-lg"
    >
      <div className="space-y-4 text-xs">
        {/* Account summary card */}
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-aqua-line bg-aqua-50/70 p-4">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-extrabold text-aqua-950">
                {session.name}
              </span>
              {isGoogle ? (
                <span
                  title="Tài khoản Google"
                  aria-label="Tài khoản Google"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-aqua-line bg-white shadow-2xs"
                >
                  <GoogleIcon className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span
                  title="Tài khoản RASora"
                  aria-label="Tài khoản RASora"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-aqua-line bg-white shadow-2xs"
                >
                  <RasoraLogoMark size={16} animated={false} />
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 shrink-0 text-aqua-700" />
                <span className="truncate">
                  {session.email ||
                    (isGoogle ? "Gmail liên kết Google" : "Chưa có email")}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-aqua-700" />
                <span className="ras-tabular">
                  {session.phone || "Chưa cập nhật số điện thoại"}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleEditProfile}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
              showProfileForm && hasCompleteProfile
                ? "border-aqua-line bg-white text-slate-600 hover:bg-slate-50"
                : "border-aqua-line bg-white text-aqua-900 hover:border-aqua-400 hover:bg-aqua-50"
            }`}
          >
            {showProfileForm && hasCompleteProfile ? (
              <>
                <X className="h-3.5 w-3.5" />
                Hủy
              </>
            ) : (
              <>
                <Pencil className="h-3.5 w-3.5" />
                Chỉnh sửa
              </>
            )}
          </button>
        </div>

        {/* Google account notice */}
        {isGoogle && (
          <div className="flex items-start gap-2 rounded-2xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <span>
              <strong>Lưu ý:</strong> Đăng nhập bằng Google sẽ không thay đổi
              tài khoản và mật khẩu tại đây.
            </span>
          </div>
        )}

        {/* Section Tabs (Google accounts only use Profile; local accounts also have Change & Forgot Password) */}
        {!isGoogle && (
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-aqua-line bg-aqua-50 p-1">
            <button
              type="button"
              onClick={() => handleSwitchTab("profile")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-bold transition ${
                tab === "profile"
                  ? "bg-white text-aqua-950 shadow-2xs"
                  : "text-aqua-800 hover:bg-white/60"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              Hồ sơ
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab("password")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-bold transition ${
                tab === "password"
                  ? "bg-white text-aqua-950 shadow-2xs"
                  : "text-aqua-800 hover:bg-white/60"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              Đổi mật khẩu
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab("reset-link")}
              className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-bold transition ${
                tab === "reset-link"
                  ? "bg-white text-aqua-950 shadow-2xs"
                  : "text-aqua-800 hover:bg-white/60"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              Quên mật khẩu
            </button>
          </div>
        )}

        {/* Shared OTP Gate (Required by Backend before update-user & change-password) */}
        {needsOtpBox && (
          <div className="space-y-2.5 rounded-2xl border border-aqua-line bg-white p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-aqua-950">
                <ShieldCheck className="h-4 w-4 text-aqua-700" />
                Bước 1: Xác thực OTP qua Email
              </span>
              {otp.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 ras-tabular">
                  <CheckCircle2 className="h-3 w-3" />
                  Đã xác thực ({formatSeconds(otp.verifiedRemainingSeconds)})
                </span>
              )}
            </div>

            {!otp.isVerified && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={otp.isSending || otp.resendCooldown > 0}
                    onClick={() => void otp.sendOtp()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-aqua-100 px-3 py-2 text-[11px] font-bold text-aqua-900 transition hover:bg-aqua-200 disabled:cursor-not-allowed disabled:opacity-60 ras-tabular"
                  >
                    {otp.isSending && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {otp.resendCooldown > 0
                      ? `Gửi lại sau ${otp.resendCooldown}s`
                      : otp.otpSent
                        ? "Gửi lại mã OTP"
                        : "Gửi mã OTP tới Email"}
                  </button>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Bắt buộc trước khi lưu thay đổi hồ sơ / mật khẩu.
                  </span>
                </div>

                {otp.otpSent && (
                  <form noValidate onSubmit={handleVerifyOtp} className="flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) =>
                        setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      aria-label="Mã OTP 6 chữ số"
                      placeholder="Nhập mã OTP 6 chữ số..."
                      className="flex-1 rounded-xl border border-aqua-line bg-aqua-50 px-3 py-2 font-mono text-xs tracking-widest text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={otp.isVerifying || otpInput.length !== 6}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-aqua-800 px-3.5 py-2 text-[11px] font-bold text-white transition hover:bg-aqua-950 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {otp.isVerifying && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Xác thực
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        )}

        {/* TAB 1: Update Profile (PATCH /api/v1/auth/update-user) — only shown when editing or missing info */}
        {showProfileForm && (
          <form noValidate onSubmit={handleSaveProfile} className="space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                Họ và tên
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Nguyễn Văn A"
                className="w-full rounded-xl border border-aqua-line bg-aqua-50 px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                Số điện thoại
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                className="w-full rounded-xl border border-aqua-line bg-aqua-50 px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={security.isSubmitting || !otp.isVerified}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-aqua-300 py-2.5 font-extrabold text-aqua-950 transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {security.isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              {otp.isVerified
                ? "Lưu thay đổi hồ sơ"
                : "Xác thực OTP ở Bước 1 để lưu"}
            </button>
          </form>
        )}

        {/* TAB 2: Change Password (PATCH /api/v1/auth/change-password) */}
        {tab === "password" &&
          (isGoogle ? (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 leading-relaxed text-blue-900">
              Tài khoản đăng nhập từ <strong>Google OAuth2</strong> không dùng
              mật khẩu nội bộ.
            </div>
          ) : (
            <form noValidate onSubmit={handleSavePassword} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                  Mật khẩu hiện tại
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại..."
                  className="w-full rounded-xl border border-aqua-line bg-aqua-50 px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                  Mật khẩu mới (8 ký tự – tối đa 72 byte)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Nhập mật khẩu mới..."
                  className="w-full rounded-xl border border-aqua-line bg-aqua-50 px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                  Nhập lại mật khẩu mới
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Xác nhận mật khẩu mới..."
                  className="w-full rounded-xl border border-aqua-line bg-aqua-50 px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={security.isSubmitting || !otp.isVerified}
                className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-aqua-300 py-2.5 font-extrabold text-aqua-950 transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {security.isSubmitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                {otp.isVerified
                  ? "Đổi mật khẩu (sẽ đăng xuất mọi thiết bị)"
                  : "Xác thực OTP ở Bước 1 để đổi mật khẩu"}
              </button>
            </form>
          ))}

        {/* TAB 3: Forgot Password via Email Link (POST /api/v1/mail/send-forgot-password-mail) */}
        {!isGoogle && tab === "reset-link" && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void security.requestForgotPasswordMail(resetEmail);
            }}
            className="space-y-3 rounded-2xl border border-aqua-line bg-aqua-50/50 p-4"
          >
            <div className="flex items-center gap-1.5 font-extrabold text-aqua-950">
              <KeyRound className="h-4 w-4 text-aqua-700" />
              Quên mật khẩu
            </div>
            <p className="leading-relaxed text-slate-600">
              Gửi liên kết đặt lại mật khẩu dùng 1 lần (hiệu lực 15 phút) tới
              email của bạn để tạo mật khẩu mới mà không cần nhập mật khẩu cũ.
            </p>
            <div>
              <label className="mb-1 block text-[11px] font-bold text-aqua-950">
                Email nhận liên kết đặt lại mật khẩu
              </label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="VD: khachhang@gmail.com"
                className="w-full rounded-xl border border-aqua-line bg-white px-3.5 py-2 text-aqua-950 focus:border-aqua-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={security.isSubmitting}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-aqua-800 py-2.5 font-bold text-white transition hover:bg-aqua-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {security.isSubmitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Gửi email đặt lại mật khẩu
            </button>
          </form>
        )}
      </div>
    </Modal>
  );
}

export function AccountSecurityModalHost() {
  const { profileModalOpen, closeProfileModal } = useWorkspace();
  if (!profileModalOpen) return null;
  return <AccountSecurityModal onClose={closeProfileModal} />;
}
