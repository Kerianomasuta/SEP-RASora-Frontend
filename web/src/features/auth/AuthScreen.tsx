"use client";

/**
 * [UI Component] Màn hình đăng nhập & đăng ký tài khoản (Real API)
 * Mục đích: Cung cấp form đăng nhập (POST /api/v1/auth/login), đăng ký (POST /api/v1/auth/register), nút Google OAuth2 (GET /api/v1/auth/google) và hướng dẫn đặt lại mật khẩu.
 */

import React, { useState } from "react";
import Link from "next/link";
import RasoraLogo from "@/components/common/RasoraLogo";
import GoogleIcon from "@/components/common/GoogleIcon";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { getGoogleAuthStartUrl } from "./api/auth.api";
import type { LoginRequestDto, RegisterRequestDto } from "./types";
import {
  isValidBackendPhone,
  isValidEmail,
  MIN_PASSWORD_CHARS,
  validateNewPassword,
} from "./utils/authMapper";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Layers,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";

interface AuthScreenProps {
  isLoading: boolean;
  onLogin: (payload: LoginRequestDto) => Promise<void>;
  onRegister: (payload: RegisterRequestDto) => Promise<void>;
}

export default function AuthScreen({
  isLoading,
  onLogin,
  onRegister,
}: AuthScreenProps) {
  const { notifyError } = useWorkspace();
  const [mode, setMode] = useState<"login" | "register" | "reset-info">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const switchMode = (next: "login" | "register" | "reset-info") => {
    setMode(next);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      notifyError("Vui lòng nhập địa chỉ email.");
      return;
    }
    if (!isValidEmail(email)) {
      notifyError("Địa chỉ email chưa đúng định dạng (ví dụ: ten@gmail.com).");
      return;
    }
    if (!password) {
      notifyError("Vui lòng nhập mật khẩu.");
      return;
    }
    await onLogin({ email, password });
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      notifyError("Vui lòng nhập họ và tên.");
      return;
    }
    if (!email.trim()) {
      notifyError("Vui lòng nhập địa chỉ email.");
      return;
    }
    if (!isValidEmail(email)) {
      notifyError("Địa chỉ email chưa đúng định dạng (ví dụ: ten@gmail.com).");
      return;
    }
    const pwdErr = validateNewPassword(password);
    if (pwdErr) {
      notifyError(pwdErr);
      return;
    }
    if (phone.trim() && !isValidBackendPhone(phone)) {
      notifyError("Số điện thoại chỉ gồm chữ số (có thể bắt đầu bằng dấu +).");
      return;
    }

    await onRegister({
      fullName: fullName.trim(),
      email: email.trim(),
      password,
      ...(phone.trim() ? { phone: phone.trim() } : {}),
    });
  };

  const handleGoogleSignIn = () => {
    window.location.assign(getGoogleAuthStartUrl());
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-aqua-50 p-4 sm:p-8">
      <div className="ras-animate-in grid min-h-[600px] w-full max-w-[1000px] grid-cols-1 overflow-hidden rounded-[32px] border border-aqua-line bg-white shadow-[0_28px_70px_-18px_rgba(13,48,54,0.16)] lg:grid-cols-12">
        {/* Left brand panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-aqua-300 p-8 text-aqua-950 sm:p-10 lg:col-span-5">
          <svg
            viewBox="0 0 600 600"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25"
            aria-hidden
          >
            <circle cx="300" cy="280" r="180" fill="white" fillOpacity="0.3" />
            <path
              d="M -40 420 C 120 120, 380 80, 620 260"
              fill="none"
              stroke="white"
              strokeWidth="22"
              strokeLinecap="round"
            />
          </svg>

          <div className="relative z-10 self-start rounded-2xl bg-white/95 px-4 py-2.5 shadow-md backdrop-blur-md">
            <RasoraLogo size="md" showSubtitle />
          </div>

          <div className="relative z-10 space-y-4 pt-10">
            <div>
              <span className="mb-2 inline-block rounded-full bg-white/60 px-3 py-1 text-[11px] font-bold text-aqua-950">
                LIVE 3D · RECIRCULATING AQUA
              </span>
              <h1 className="text-xl font-extrabold">
                Nền tảng Thiết kế & Mô phỏng RAS 3D
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-aqua-950">
                Đăng nhập bằng tài khoản RASora hoặc Google để truy cập không
                gian thiết kế 2D/3D, kiểm định AI và quản lý đơn hàng.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-aqua-950">
              <span className="flex items-center gap-1">
                <Layers className="h-3.5 w-3.5 text-aqua-800" /> 2D/3D WebGL
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-aqua-800" /> HttpOnly
                JWT
              </span>
              <span className="flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-aqua-800" /> Email OTP
              </span>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex flex-col justify-center bg-white p-7 sm:p-10 lg:col-span-7">
          <div className="mx-auto w-full max-w-md space-y-5">
            <div className="flex items-center justify-between gap-2">
              <RasoraLogo size="sm" />
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-aqua-700 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Trang chủ
              </Link>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                {mode === "login"
                  ? "Đăng nhập RASora"
                  : mode === "register"
                    ? "Tạo tài khoản Khách hàng"
                    : "Khôi phục mật khẩu"}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === "login"
                  ? "Hệ thống tự nhận diện vai trò tài khoản sau khi xác thực."
                  : mode === "register"
                    ? `Nhập thông tin để đăng ký tài khoản mới (mật khẩu tối thiểu ${MIN_PASSWORD_CHARS} ký tự).`
                    : "Hướng dẫn đặt lại mật khẩu theo cấu hình API hiện tại."}
              </p>
            </div>

            {mode === "login" && (
              <>
                <form noValidate onSubmit={handleLoginSubmit} className="space-y-3.5">
                  <div className="relative flex items-center">
                    <Mail className="absolute left-4 h-4 w-4 text-slate-500" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-label="Email đăng nhập"
                      placeholder="Email đăng nhập"
                      className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-11 pr-4 text-xs font-medium text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="relative flex items-center">
                    <Lock className="absolute left-4 h-4 w-4 text-slate-500" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-label="Mật khẩu"
                      placeholder="Mật khẩu"
                      className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-11 pr-11 text-xs font-medium text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      className="absolute right-4 cursor-pointer text-slate-500 hover:text-slate-900"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-end text-xs">
                    <button
                      type="button"
                      onClick={() => switchMode("reset-info")}
                      className="cursor-pointer font-bold text-aqua-700 hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-aqua-300 py-3 text-xs font-bold text-aqua-950 shadow-sm transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Đang đăng nhập...</span>
                      </>
                    ) : (
                      <>
                        <span>Đăng nhập</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="relative py-1 text-center text-[11px] text-slate-400">
                  <span className="bg-white px-2">hoặc</span>
                  <div className="absolute inset-x-0 top-1/2 -z-10 h-px bg-aqua-line" />
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleGoogleSignIn}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-slate-200 bg-aqua-50 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <GoogleIcon className="h-4 w-4 shrink-0" />
                  <span>Đăng nhập bằng Google</span>
                </button>

                <div className="text-center text-xs text-slate-500">
                  Chưa có tài khoản?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="cursor-pointer font-bold text-aqua-700 hover:underline"
                  >
                    Đăng ký ngay
                  </button>
                </div>
              </>
            )}

            {mode === "register" && (
              <form noValidate onSubmit={handleRegisterSubmit} className="space-y-3 text-xs">
                <div className="relative flex items-center">
                  <User className="absolute left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    aria-label="Họ và tên"
                    placeholder="Họ và tên *"
                    className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-4 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <Mail className="absolute left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-label="Email"
                    placeholder="Email *"
                    className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-4 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <Phone className="absolute left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    aria-label="Số điện thoại (tùy chọn)"
                    placeholder="Số điện thoại (tùy chọn, VD: 0912345678)"
                    className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-4 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <Lock className="absolute left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={MIN_PASSWORD_CHARS}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-label="Mật khẩu"
                    placeholder={`Mật khẩu (tối thiểu ${MIN_PASSWORD_CHARS} ký tự) *`}
                    className="w-full rounded-2xl border border-aqua-line bg-aqua-50 py-3 pl-10 pr-10 text-aqua-950 focus:border-aqua-600 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    className="absolute right-3.5 cursor-pointer text-slate-500 hover:text-slate-900"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-aqua-300 py-3 font-bold text-aqua-950 transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang tạo tài khoản...</span>
                    </>
                  ) : (
                    <>
                      <span>Đăng ký tài khoản</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="cursor-pointer font-bold text-aqua-700 hover:underline"
                  >
                    ← Quay lại Đăng nhập
                  </button>
                </div>
              </form>
            )}

            {mode === "reset-info" && (
              <div className="space-y-4 text-xs">
                <div className="flex items-start gap-2.5 rounded-2xl border border-aqua-line bg-aqua-50 p-4 leading-relaxed text-aqua-950">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-aqua-700" />
                  <div className="space-y-1.5">
                    <p className="font-bold">
                      API đặt lại mật khẩu hiện yêu cầu phiên đã đăng nhập
                    </p>
                    <p className="text-slate-600">
                      Backend đang bảo vệ cả{" "}
                      <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                        send-forgot-password-mail
                      </code>{" "}
                      và{" "}
                      <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                        forgot-password
                      </code>{" "}
                      bằng cookie <code className="rounded bg-white px-1 py-0.5 text-[11px]">accessToken</code>. Sau khi đăng nhập, bạn có thể mở mục{" "}
                      <strong>Tài khoản → Quên mật khẩu</strong> để nhận liên
                      kết đặt lại mật khẩu.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="w-full cursor-pointer rounded-full bg-aqua-300 py-2.5 font-bold text-aqua-950 transition hover:bg-aqua-400"
                >
                  ← Quay lại Đăng nhập
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
