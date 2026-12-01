"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AuthProvider, UserRole, UserSession } from "@/types/ras";
import RasoraLogo from "@/components/common/RasoraLogo";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Layers,
  UserCheck,
  Sliders,
  Users,
  Phone,
  MapPin,
  User,
  CheckCircle2,
  KeyRound,
} from "lucide-react";

interface AuthScreenProps {
  onLoginSuccess: (session: UserSession) => void;
}

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [selectedRole, setSelectedRole] = useState<UserRole>("designer");

  const [fullName, setFullName] = useState("Nguyễn Trung Kiên");
  const [phone, setPhone] = useState("0908 552 119");
  const [email, setEmail] = useState("kiennt.designer@rasora.vn");
  const [address, setAddress] = useState("Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM");
  const [password, setPassword] = useState("••••••••••••");
  const [showPassword, setShowPassword] = useState(false);

  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpVerified, setEmailOtpVerified] = useState(false);
  const [smsOtpSent, setSmsOtpSent] = useState(false);
  const [smsOtpVerified, setSmsOtpVerified] = useState(false);

  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSelectPresetRole = (role: UserRole) => {
    setSelectedRole(role);
    if (role === "customer") {
      setFullName("Trần Minh Quân");
      setEmail("minhquan.farm@rasora.vn");
    } else if (role === "designer") {
      setFullName("Nguyễn Trung Kiên");
      setEmail("kiennt.designer@rasora.vn");
    } else {
      setFullName("Quản trị viên Hệ thống");
      setEmail("admin.warehouse@rasora.vn");
    }
  };

  const finishAuth = (provider: AuthProvider, roleOverride?: UserRole) => {
    const finalRole =
      mode === "register" ? "customer" : (roleOverride ?? selectedRole);
    onLoginSuccess({
      id: `usr-${Date.now().toString().slice(-4)}`,
      name: fullName,
      email,
      phone,
      address,
      role: finalRole,
      authProvider: provider,
    });
  };

  return (
    <div className="min-h-screen w-full bg-[radial-gradient(ellipse_at_top_left,_#EAF7F3_0%,_#F3F7F5_48%,_#EEF4F2_100%)] flex items-center justify-center p-4 sm:p-8 select-none">
      <div className="w-full max-w-[1040px] min-h-[630px] bg-white rounded-[32px] shadow-[0_28px_70px_-18px_rgba(24,74,56,0.16)] border border-[#DCE7E3] overflow-hidden grid grid-cols-1 lg:grid-cols-12 ras-animate-in">
        {/* LEFT BRAND PANEL (Deep Forest Green -> Aqua Teal Gradient matching Logo) */}
        <div className="lg:col-span-5 relative overflow-hidden bg-gradient-to-br from-[#12372A] via-[#195443] to-[#237B8E] p-8 sm:p-10 flex flex-col justify-between text-white">
          <svg
            viewBox="0 0 600 600"
            className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
          >
            <circle cx="300" cy="280" r="180" fill="#4CC3B5" fillOpacity="0.3" />
            <path
              d="M -40 420 C 120 120, 380 80, 620 260"
              fill="none"
              stroke="#A7F3D0"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <g transform="translate(300, 290)">
              <ellipse
                cx="0"
                cy="40"
                rx="105"
                ry="48"
                fill="#184A38"
                fillOpacity="0.6"
                stroke="#6EE7B7"
                strokeWidth="2"
              />
              <ellipse
                cx="0"
                cy="-20"
                rx="105"
                ry="48"
                fill="#4DA8E8"
                fillOpacity="0.45"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="0" cy="-20" r="8" fill="#FFFFFF" />
            </g>
          </svg>

          <div className="relative z-10 bg-white/95 backdrop-blur-md rounded-2xl px-4 py-2.5 self-start shadow-md">
            <RasoraLogo size="md" showSubtitle />
          </div>

          <div className="relative z-10 space-y-4 pt-10">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-[#A7F3D0] text-[11px] font-bold mb-2">
                LIVE 3D · RECIRCULATING AQUA
              </span>
              <h2 className="text-xl font-extrabold">
                Nền tảng Thiết kế & Mô phỏng RAS 3D
              </h2>
              <p className="text-xs text-emerald-50/90 leading-relaxed mt-1.5">
                Đồng bộ mặt bằng 2D/3D trực quan, tính toán tải lượng NO₂/NO₃,
                kiểm định AI Design Verifier và cung ứng thiết bị từ kho gần
                nhất.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-emerald-100">
              <span className="flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-[#4CC3B5]" /> 2D/3D WebGL
              </span>
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#4CC3B5]" /> AI
                Verifier ✓
              </span>
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#4CC3B5]" /> PayOS &
                Geohash
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT FORM PANEL */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <div className="max-w-md mx-auto w-full space-y-5">
            <div className="flex items-center justify-between gap-2">
              <RasoraLogo size="sm" />
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#184A38] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Trang giới thiệu RAS
              </Link>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {mode === "login"
                  ? "Chào mừng trở lại"
                  : mode === "register"
                  ? "Đăng ký Khách hàng (Cu)"
                  : "Khôi phục mật khẩu"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {mode === "login"
                  ? "Chọn vai trò để vào không gian thiết kế hoặc duyệt bản vẽ"
                  : mode === "register"
                  ? "Xác thực kép OTP Email (Nodemailer) & SMS SĐT"
                  : "Nhận mã OTP qua Email để đặt lại mật khẩu"}
              </p>
            </div>

            {mode === "login" && (
              <>
                <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-[#F3F7F5] border border-[#E2EAE7] rounded-2xl">
                  <button
                    type="button"
                    onClick={() => handleSelectPresetRole("designer")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedRole === "designer"
                        ? "bg-[#184A38] text-white shadow-sm"
                        : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" /> Designer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPresetRole("customer")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedRole === "customer"
                        ? "bg-[#184A38] text-white shadow-sm"
                        : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPresetRole("admin")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      selectedRole === "admin"
                        ? "bg-[#184A38] text-white shadow-sm"
                        : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" /> Admin
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    finishAuth("local");
                  }}
                  className="space-y-3.5"
                >
                  <div className="relative flex items-center">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-4" />
                    <input
                      type="text"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email đăng nhập"
                      className="w-full rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] pl-11 pr-4 py-3 text-xs font-medium text-[#0F1E18] focus:bg-white"
                    />
                  </div>

                  <div className="relative flex items-center">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-4" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mật khẩu"
                      className="w-full rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] pl-11 pr-11 py-3 text-xs font-medium text-[#0F1E18] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Bảo mật OAuth2 / OTP</span>
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className="font-bold text-[#184A38] hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <span>Vào RASora ({selectedRole.toUpperCase()})</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <button
                  type="button"
                  onClick={() => finishAuth("google")}
                  className="w-full py-2.5 rounded-full bg-[#F8FAF9] hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <span className="w-4 h-4 rounded-full bg-[#3898EC] text-white text-[10px] flex items-center justify-center font-extrabold">
                    G
                  </span>
                  <span>
                    Đăng nhập bằng Google (OAuth2 Upsert · Gắn tag Google)
                  </span>
                </button>

                <div className="text-center text-xs text-slate-500">
                  Chưa có tài khoản khách hàng?{" "}
                  <button
                    type="button"
                    onClick={() => setMode("register")}
                    className="font-bold text-[#184A38] hover:underline cursor-pointer"
                  >
                    Đăng ký ngay →
                  </button>
                </div>
              </>
            )}

            {mode === "register" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!emailOtpVerified || !smsOtpVerified) return;
                  finishAuth("local", "customer");
                }}
                className="space-y-3 text-xs"
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="relative flex items-center">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-3.5" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Họ và tên"
                      className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-9 pr-3 py-2.5"
                    />
                  </div>
                  <div className="relative flex items-center">
                    <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3.5" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mật khẩu"
                      className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-9 pr-3 py-2.5"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1 flex items-center">
                    <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3.5" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email"
                      className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-9 pr-3 py-2.5"
                    />
                  </div>
                  {emailOtpVerified ? (
                    <span className="px-3.5 rounded-2xl bg-emerald-50 text-emerald-700 font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Email OK
                    </span>
                  ) : !emailOtpSent ? (
                    <button
                      type="button"
                      onClick={() => setEmailOtpSent(true)}
                      className="px-3.5 rounded-2xl bg-emerald-50 text-[#184A38] font-bold shrink-0 cursor-pointer"
                    >
                      Gửi OTP Mail
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEmailOtpVerified(true)}
                      className="px-3.5 rounded-2xl bg-[#184A38] text-white font-bold shrink-0 cursor-pointer"
                    >
                      Xác nhận 8492
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <div className="relative flex-1 flex items-center">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5" />
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Số điện thoại"
                      className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-9 pr-3 py-2.5"
                    />
                  </div>
                  {smsOtpVerified ? (
                    <span className="px-3.5 rounded-2xl bg-emerald-50 text-emerald-700 font-bold flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> SMS OK
                    </span>
                  ) : !smsOtpSent ? (
                    <button
                      type="button"
                      onClick={() => setSmsOtpSent(true)}
                      className="px-3.5 rounded-2xl bg-emerald-50 text-[#184A38] font-bold shrink-0 cursor-pointer"
                    >
                      Gửi SMS OTP
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSmsOtpVerified(true)}
                      className="px-3.5 rounded-2xl bg-[#184A38] text-white font-bold shrink-0 cursor-pointer"
                    >
                      Xác nhận 3109
                    </button>
                  )}
                </div>

                <div className="relative flex items-center">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-3.5" />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Địa chỉ trang trại"
                    className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-9 pr-3 py-2.5"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!emailOtpVerified || !smsOtpVerified}
                  className="w-full py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold transition cursor-pointer"
                >
                  {emailOtpVerified && smsOtpVerified
                    ? "Hoàn tất Đăng ký Customer →"
                    : "Xác thực đủ OTP Email & SMS để đăng ký"}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setMode("login")}
                    className="font-bold text-[#184A38] cursor-pointer"
                  >
                    ← Quay lại Đăng nhập
                  </button>
                </div>
              </form>
            )}

            {mode === "reset" && (
              <div className="space-y-3.5 text-xs">
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-4" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 pl-11 pr-4 py-2.5"
                  />
                </div>
                {!resetOtpSent ? (
                  <button
                    type="button"
                    onClick={() => setResetOtpSent(true)}
                    className="w-full py-3 rounded-full bg-[#184A38] text-white font-bold cursor-pointer"
                  >
                    Gửi OTP Reset qua Nodemailer
                  </button>
                ) : !resetSuccess ? (
                  <button
                    type="button"
                    onClick={() => setResetSuccess(true)}
                    className="w-full py-3 rounded-full bg-[#2EB89A] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" /> Xác nhận OTP 6621 & Lưu
                    mật khẩu mới
                  </button>
                ) : (
                  <div className="p-3 rounded-2xl bg-emerald-50 text-emerald-700 font-bold text-center">
                    Đã cập nhật mật khẩu thành công!
                  </div>
                )}
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setResetOtpSent(false);
                      setResetSuccess(false);
                    }}
                    className="font-bold text-[#184A38] cursor-pointer"
                  >
                    ← Quay lại Đăng nhập
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
