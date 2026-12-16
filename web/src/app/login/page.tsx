/**
 * [Route Page] Trang đăng nhập & đăng ký (/login)
 * Mục đích: File định tuyến App Router hiển thị LoginView (bọc trong Suspense để đọc query ?role=...); chỉ đảm nhiệm tầng routing.
 */

import React, { Suspense } from "react";
import type { Metadata } from "next";
import { LoginView } from "@/features/auth";

export const metadata: Metadata = {
  title: "RASora – Đăng nhập",
  description:
    "Đăng nhập hoặc đăng ký tài khoản RASora theo vai trò Khách hàng, Designer hoặc Quản trị viên.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-aqua-50 text-xs font-semibold text-aqua-800">
          Đang tải trang đăng nhập...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
