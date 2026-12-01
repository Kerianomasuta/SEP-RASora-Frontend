"use client";

import React, { useState } from "react";
import { AppNotification, UserSession } from "@/types/ras";
import { Lock, X } from "lucide-react";

interface ProfileModalProps {
  session: UserSession;
  onClose: () => void;
  onNotify: (channel: AppNotification["channel"], title: string) => void;
}

export default function ProfileModal({
  session,
  onClose,
  onNotify,
}: ProfileModalProps) {
  const [pwdOtpSent, setPwdOtpSent] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-[#0F1E18]/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E2EAE7] space-y-4 text-xs ras-animate-in">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#0F1E18]">
            Thông tin Tài khoản
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-1.5">
          <div className="font-bold text-[#0F1E18] text-sm">{session.name}</div>
          <div className="text-slate-500">{session.email}</div>
          <div className="pt-1">
            {session.authProvider === "google" ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-bold">
                Tag: Đăng nhập từ Google (OAuth2 / OIDC Upsert)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EAF7F3] text-[#184A38] font-bold">
                Tài khoản Nội bộ (Email + SMS OTP)
              </span>
            )}
          </div>
        </div>

        {session.authProvider === "google" ? (
          <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-blue-900 leading-relaxed">
            Tài khoản đăng nhập từ <strong>Google OAuth2</strong> nên phần{" "}
            <em>Đổi / Đặt lại mật khẩu</em> tự động được ẩn.
          </div>
        ) : (
          <div className="space-y-2.5 pt-2 border-t border-[#E2EAE7]">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#184A38]" />
              Đổi mật khẩu (OTP qua Email - Nodemailer)
            </div>
            <input
              type="password"
              placeholder="Nhập mật khẩu mới..."
              className="w-full rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] px-3.5 py-2"
            />
            {!pwdOtpSent ? (
              <button
                type="button"
                onClick={() => {
                  setPwdOtpSent(true);
                  onNotify(
                    "Nodemailer",
                    `Đã gửi OTP đổi mật khẩu tới ${session.email}`
                  );
                }}
                className="w-full py-2.5 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition cursor-pointer"
              >
                Gửi mã OTP tới Email
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPwdOtpSent(false);
                  onClose();
                  onNotify("Nodemailer", "Đổi mật khẩu thành công!");
                }}
                className="w-full py-2.5 rounded-full bg-[#2EB89A] text-white font-bold cursor-pointer"
              >
                Xác nhận OTP 9104 & Lưu mật khẩu
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
