"use client";

/**
 * [UI Component] Modal hồ sơ cá nhân & đặt lại demo
 * Mục đích: Hiển thị thông tin tài khoản đang đăng nhập, đổi mật khẩu mô phỏng và cho phép đặt lại dữ liệu demo cục bộ.
 */


import React, { useState } from "react";
import { AppNotification, UserSession } from "@/types/ras";
import { Lock, RotateCcw } from "lucide-react";
import Modal from "./Modal";

interface ProfileModalProps {
  session: UserSession;
  onClose: () => void;
  onNotify: (channel: AppNotification["channel"], title: string) => void;
  onResetDemo: () => void;
}

export default function ProfileModal({
  session,
  onClose,
  onNotify,
  onResetDemo,
}: ProfileModalProps) {
  const [pwdOtpSent, setPwdOtpSent] = useState(false);

  return (
    <Modal title="Thông tin tài khoản" onClose={onClose}>
        <div className="p-4 rounded-2xl bg-aqua-50 border border-aqua-line space-y-1.5">
          <div className="font-bold text-aqua-950 text-sm">{session.name}</div>
          <div className="text-slate-500">{session.email}</div>
          <div className="pt-1">
            {session.authProvider === "google" ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-bold">
                Tag: Đăng nhập từ Google (OAuth2 / OIDC Upsert)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-aqua-100 text-aqua-700 font-bold">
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
          <div className="space-y-2.5 pt-2 border-t border-aqua-line">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-aqua-700" />
              Đổi mật khẩu (OTP qua Email - Nodemailer)
            </div>
            <input
              type="password"
              aria-label="Mật khẩu mới"
              autoComplete="new-password"
              placeholder="Nhập mật khẩu mới..."
              className="w-full rounded-2xl bg-aqua-50 border border-aqua-line px-3.5 py-2"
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
                className="w-full py-2.5 rounded-full bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition cursor-pointer"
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
                className="w-full py-2.5 rounded-full bg-aqua-300 text-aqua-950 font-bold cursor-pointer"
              >
                Xác nhận OTP 9104 & Lưu mật khẩu
              </button>
            )}
          </div>
        )}

        <div className="pt-3 border-t border-aqua-line space-y-1.5">
          <p className="text-slate-600">
            Dữ liệu demo được lưu trên trình duyệt này và còn sau khi tải lại
            trang.
          </p>
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full py-2 rounded-full border border-red-200 text-red-700 hover:bg-red-50 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden />
            Khôi phục dữ liệu mẫu
          </button>
        </div>
    </Modal>
  );
}
