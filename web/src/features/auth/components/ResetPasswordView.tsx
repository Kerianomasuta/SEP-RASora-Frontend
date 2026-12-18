"use client";

/**
 * [UI Component] Màn hình đặt lại mật khẩu từ liên kết email (/reset-password?uuid=...)
 * Mục đích: Đọc UUID v4 từ liên kết email, kiểm tra mật khẩu mới (8 ký tự – 72 byte) và gọi PATCH /api/v1/auth/forgot-password không yêu cầu đăng nhập trước.
 */

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import RasoraLogo from "@/components/common/RasoraLogo";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { useAccountSecurity } from "../hooks/useAccountSecurity";
import { isValidUuidV4, MIN_PASSWORD_CHARS } from "../utils/authMapper";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
} from "lucide-react";

export default function ResetPasswordView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { notifyError } = useWorkspace();
  const security = useAccountSecurity();

  const uuid = searchParams.get("uuid")?.trim() ?? "";
  const validUuid = isValidUuidV4(uuid);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      notifyError("Vui lòng nhập mật khẩu mới.");
      return;
    }
    if (newPassword !== confirmPassword) {
      notifyError("Mật khẩu xác nhận không khớp.");
      return;
    }
    const ok = await security.submitForgotPassword({ uuid, newPassword });
    if (ok) {
      setCompleted(true);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-aqua-50 p-4 text-aqua-950 sm:p-6">
      <div className="ras-card w-full max-w-md space-y-5 rounded-3xl p-6 sm:p-7">
        <div className="flex items-center justify-between">
          <RasoraLogo size="sm" />
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-xs font-semibold text-aqua-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Đăng nhập
          </Link>
        </div>

        <div>
          <h1 className="text-xl font-extrabold text-aqua-950">
            Đặt lại mật khẩu
          </h1>
        </div>

        {!validUuid ? (
          <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.
            </div>
            <p className="text-red-700/90">
              Vui lòng quay lại trang đăng nhập và yêu cầu gửi lại liên kết mới
              qua email.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 font-bold text-aqua-800 hover:underline"
            >
              ← Quay lại trang đăng nhập
            </Link>
          </div>
        ) : completed ? (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-xs text-emerald-900">
            <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-600" />
            <p className="font-bold">Đặt lại mật khẩu thành công!</p>
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full cursor-pointer rounded-full bg-aqua-800 py-2.5 font-bold text-white transition hover:bg-aqua-950"
            >
              Đăng nhập bằng mật khẩu mới
            </button>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 h-4 w-4 text-slate-500" />
              <input
                type={showNewPassword ? "text" : "password"}
                required
                minLength={MIN_PASSWORD_CHARS}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-label="Mật khẩu mới"
                placeholder="Mật khẩu mới *"
                className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-2.5 pl-10 pr-10 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                aria-label={
                  showNewPassword ? "Ẩn mật khẩu mới" : "Hiện mật khẩu mới"
                }
                className="absolute right-3.5 cursor-pointer text-slate-500 hover:text-slate-900"
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="relative flex items-center">
              <KeyRound className="absolute left-3.5 h-4 w-4 text-slate-500" />
              <input
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={MIN_PASSWORD_CHARS}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-label="Xác nhận mật khẩu mới"
                placeholder="Nhập lại mật khẩu mới *"
                className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-2.5 pl-10 pr-10 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((v) => !v)}
                aria-label={
                  showConfirmPassword
                    ? "Ẩn mật khẩu xác nhận"
                    : "Hiện mật khẩu xác nhận"
                }
                className="absolute right-3.5 cursor-pointer text-slate-500 hover:text-slate-900"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={security.isSubmitting}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-aqua-300 py-3 font-extrabold text-aqua-950 transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {security.isSubmitting && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Xác nhận đặt lại mật khẩu
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
