/**
 * [Route Page] Trang nhận callback đăng nhập Google OAuth2 (/auth/google/callback)
 * Mục đích: File định tuyến App Router bọc GoogleCallbackView trong Suspense để đọc query code/state từ Google redirect; không chứa logic nghiệp vụ.
 */

import React, { Suspense } from "react";
import type { Metadata } from "next";
import { GoogleCallbackView } from "@/features/auth";

export const metadata: Metadata = {
  title: "RASora – Xác thực Google",
  description: "Hoàn tất phiên đăng nhập Google OAuth2 trên hệ thống RASora.",
};

export default function GoogleCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-aqua-50 text-xs font-semibold text-aqua-800">
          Đang hoàn tất đăng nhập bằng Google...
        </div>
      }
    >
      <GoogleCallbackView />
    </Suspense>
  );
}
