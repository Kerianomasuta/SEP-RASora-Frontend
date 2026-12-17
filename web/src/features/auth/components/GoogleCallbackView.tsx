"use client";

/**
 * [UI Component] Màn hình xử lý Google OAuth2 Callback (/auth/google/callback)
 * Mục đích: Đọc query code/state/error do Google trả về, gọi GET /api/v1/auth/google/callback đúng 1 lần (chống gọi lặp StrictMode) để nhận HttpOnly cookie và điều hướng theo vai trò.
 */

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import RasoraLogo from "@/components/common/RasoraLogo";
import { getRoleHomePath } from "@/components/workspace/WorkspaceProvider";
import { useAuthActions } from "../hooks/useAuthActions";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";

export default function GoogleCallbackView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error, completeGoogleCallback } = useAuthActions();
  const startedRef = useRef(false);

  const code = searchParams.get("code") ?? undefined;
  const state = searchParams.get("state") ?? undefined;
  const oauthError = searchParams.get("error") ?? undefined;

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    void completeGoogleCallback({
      code,
      state,
      error: oauthError,
    }).then((session) => {
      if (session) {
        router.replace(getRoleHomePath(session.role));
      }
    });
  }, [code, state, oauthError, completeGoogleCallback, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-aqua-50 p-6 text-aqua-950">
      <div className="ras-card w-full max-w-md space-y-5 rounded-3xl p-7 text-center">
        <div className="flex justify-center">
          <RasoraLogo size="md" />
        </div>

        {error ? (
          <>
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h1 className="text-base font-extrabold text-aqua-950">
                Đăng nhập Google không thành công
              </h1>
              <p className="text-xs leading-relaxed text-red-700">{error}</p>
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-aqua-300 px-5 py-2.5 text-xs font-extrabold text-aqua-950 transition hover:bg-aqua-400"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại trang đăng nhập
            </Link>
          </>
        ) : (
          <div className="space-y-3 py-4">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-aqua-700" />
            <div className="text-sm font-extrabold text-aqua-950">
              Đang hoàn tất đăng nhập bằng Google...
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Vui lòng đợi trong giây lát, hệ thống đang xác thực phiên làm việc.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
