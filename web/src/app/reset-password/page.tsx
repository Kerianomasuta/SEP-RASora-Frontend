/**
 * [Route Page] Trang đặt lại mật khẩu từ liên kết email (/reset-password)
 * Mục đích: File định tuyến App Router bọc ResetPasswordView trong Suspense để đọc query ?uuid=... từ email đặt lại mật khẩu.
 */

import React, { Suspense } from "react";
import type { Metadata } from "next";
import { ResetPasswordView } from "@/features/auth";

export const metadata: Metadata = {
  title: "RASora – Đặt lại mật khẩu",
  description: "Đặt mật khẩu mới cho tài khoản RASora từ liên kết email.",
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-aqua-50 text-xs font-semibold text-aqua-800">
          Đang tải trang đặt lại mật khẩu...
        </div>
      }
    >
      <ResetPasswordView />
    </Suspense>
  );
}
