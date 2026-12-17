"use client";

/**
 * [UI Component] Màn hình đặt lại mật khẩu từ liên kết email (/reset-password?uuid=...)
 * Mục đích: Đọc UUID v4 từ query string, kiểm tra phiên đăng nhập và mật khẩu mới (8 ký tự – 72 byte), sau đó gọi PATCH /api/v1/auth/forgot-password.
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
  KeyRound,
  Loader2,
  Lock,
} from "lucide-react";

export default function ResetPasswordView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, session, notifyError } = useWorkspace();
  const security = useAccountSecurity();

  const uuid = searchParams.get("uuid")?.trim() ?? "";
  const validUuid = isValidUuidV4(uuid);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [completed, setCompleted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className="flex min-h-screen items-center justify-center bg-aqua-50 p-6 text-aqua-950">
      <div className="ras-card w-full max-w-md space-y-5 rounded-3xl p-7">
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
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Nhập mật khẩu mới cho tài khoản RASora của bạn (tối thiểu{" "}
            {MIN_PASSWORD_CHARS} ký tự, tối đa 72 byte).
          </p>
        </div>

        {!validUuid ? (
          <div className="space-y-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs text-red-800">
            <div className="flex items-center gap-2 font-bold">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Liên kết đặt lại mật khẩu không hợp lệ hoặc thiếu mã UUID.
            </div>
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
        ) : !hydrated ? (
          <div className="flex items-center justify-center gap-2 py-6 text-xs text-aqua-800">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang kiểm tra phiên đăng nhập...
          </div>
        ) : !session ? (
          <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
            <p className="font-bold">Cần phiên đăng nhập để xác nhận liên kết</p>
            <p className="leading-relaxed">
              API <code className="rounded bg-white px-1 py-0.5">PATCH /api/v1/auth/forgot-password</code>{" "}
              hiện yêu cầu cookie <code className="rounded bg-white px-1 py-0.5">accessToken</code>.
              Hãy đăng nhập trước rồi mở lại đường link này.
            </p>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-full bg-aqua-300 px-4 py-2 font-extrabold text-aqua-950 hover:bg-aqua-400"
            >
              Đi tới trang Đăng nhập
            </Link>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="relative flex items-center">
              <Lock className="absolute left-3.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                minLength={MIN_PASSWORD_CHARS}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-label="Mật khẩu mới"
                placeholder="Mật khẩu mới *"
                className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-4 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="relative flex items-center">
              <KeyRound className="absolute left-3.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                minLength={MIN_PASSWORD_CHARS}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-label="Xác nhận mật khẩu mới"
                placeholder="Nhập lại mật khẩu mới *"
                className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-4 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
              />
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
