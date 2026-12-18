"use client";

/**
 * [UI Component] Container xử lý luồng đăng nhập & đăng ký bằng API thật (/login)
 * Mục đích: Kết nối AuthScreen với useAuthActions và WorkspaceProvider, tự động điều hướng người dùng tới /customer, /designer hoặc /admin theo vai trò từ JWT.
 */

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  getRoleHomePath,
  useWorkspace,
} from "@/components/workspace/WorkspaceProvider";
import { useAuthActions } from "./hooks/useAuthActions";
import type { LoginRequestDto, RegisterRequestDto } from "./types";
import AuthScreen from "./AuthScreen";

export default function LoginView() {
  const router = useRouter();
  const { hydrated, session } = useWorkspace();
  const { isLoading, login, register, requestForgotPassword } = useAuthActions();

  useEffect(() => {
    if (hydrated && session) {
      router.replace(getRoleHomePath(session.role));
    }
  }, [hydrated, session, router]);

  if (!hydrated || session) {
    return (
      <div className="flex h-dvh items-center justify-center overflow-hidden bg-aqua-50 text-xs font-semibold text-aqua-800">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  const handleLogin = async (payload: LoginRequestDto) => {
    const nextSession = await login(payload);
    if (nextSession) {
      router.push(getRoleHomePath(nextSession.role));
    }
  };

  const handleRegister = async (payload: RegisterRequestDto) => {
    const nextSession = await register(payload);
    if (nextSession) {
      router.push(getRoleHomePath(nextSession.role));
    }
  };

  return (
    <AuthScreen
      isLoading={isLoading}
      onLogin={handleLogin}
      onRegister={handleRegister}
      onForgotPassword={requestForgotPassword}
    />
  );
}
