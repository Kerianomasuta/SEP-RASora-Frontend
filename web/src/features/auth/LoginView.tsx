"use client";

/**
 * [UI Component] Container xử lý luồng đăng nhập và điều hướng theo vai trò (/login)
 * Mục đích: Kết nối AuthScreen với WorkspaceProvider, đọc tham số ?role=... và chuyển hướng tự động tới /customer, /designer hoặc /admin sau khi đăng nhập.
 */

import React, { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { SignInInput } from "@/lib/accounts";
import {
  getRoleHomePath,
  isUserRole,
  useWorkspace,
} from "@/components/workspace/WorkspaceProvider";
import AuthScreen from "./AuthScreen";

export default function LoginView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hydrated, session, signIn } = useWorkspace();

  const roleParam = searchParams.get("role");
  const initialRole = isUserRole(roleParam) ? roleParam : "designer";

  useEffect(() => {
    if (hydrated && session) {
      router.replace(getRoleHomePath(session.role));
    }
  }, [hydrated, session, router]);

  if (!hydrated || session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-aqua-50 text-xs font-semibold text-aqua-800">
        Đang chuẩn bị trang đăng nhập...
      </div>
    );
  }

  const handleSignIn = (input: SignInInput): string | null => {
    const result = signIn(input);
    if (!result.ok) return result.error;
    router.push(getRoleHomePath(result.session.role));
    return null;
  };

  return (
    <AuthScreen
      key={initialRole}
      initialRole={initialRole}
      onSignIn={handleSignIn}
    />
  );
}
