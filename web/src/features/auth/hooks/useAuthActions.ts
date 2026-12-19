"use client";

/**
 * [Custom Hook] Điều phối hành động đăng nhập, đăng ký và Google OAuth callback
 * Mục đích: Quản lý trạng thái isLoading/error khi gọi API Auth thật, đồng bộ phiên người dùng với WorkspaceProvider và hiển thị thông báo dạng pop-up.
 */

import { useCallback, useState } from "react";
import type { UserSession } from "@/types/ras";
import { getApiErrorMessage } from "@/lib/api/client";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import {
  exchangeGoogleCallback,
  loginAccount,
  registerAccount,
} from "../api/auth.api";
import { sendForgotPasswordEmail } from "../api/mail.api";
import type {
  GoogleCallbackParams,
  LoginRequestDto,
  RegisterRequestDto,
} from "../types";

export function useAuthActions() {
  const { syncSessionFromBackend, notifySuccess, notifyError } = useWorkspace();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const login = useCallback(
    async (payload: LoginRequestDto): Promise<UserSession | null> => {
      setIsLoading(true);
      setError(null);
      try {
        await loginAccount(payload);
        const session = await syncSessionFromBackend({
          email: payload.email.trim().toLowerCase(),
          authProvider: "local",
        });
        if (!session) {
          const msg =
            "Đăng nhập thành công nhưng không đọc được phiên cookie. Vui lòng thử lại.";
          setError(msg);
          notifyError(msg);
          return null;
        }
        notifySuccess(`Chào mừng trở lại, ${session.name}!`);
        return session;
      } catch (err) {
        const msg = getApiErrorMessage(err, "Đăng nhập thất bại.");
        setError(msg);
        notifyError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [syncSessionFromBackend, notifySuccess, notifyError],
  );

  const register = useCallback(
    async (payload: RegisterRequestDto): Promise<UserSession | null> => {
      setIsLoading(true);
      setError(null);
      try {
        await registerAccount(payload);
        await loginAccount({
          email: payload.email,
          password: payload.password,
        });
        const session = await syncSessionFromBackend({
          email: payload.email.trim().toLowerCase(),
          phone: payload.phone?.trim().replace(/\s+/g, "") ?? "",
          authProvider: "local",
        });
        if (!session) {
          const msg = "Đăng ký thành công. Vui lòng đăng nhập lại.";
          setError(msg);
          notifySuccess(msg);
          return null;
        }
        notifySuccess("Đăng ký tài khoản thành công!");
        return session;
      } catch (err) {
        const msg = getApiErrorMessage(err, "Đăng ký tài khoản thất bại.");
        setError(msg);
        notifyError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [syncSessionFromBackend, notifySuccess, notifyError],
  );

  const completeGoogleCallback = useCallback(
    async (
      params: GoogleCallbackParams,
      signal?: AbortSignal,
    ): Promise<UserSession | null> => {
      setIsLoading(true);
      setError(null);
      try {
        await exchangeGoogleCallback(params, signal);
        const session = await syncSessionFromBackend({
          authProvider: "google",
        });
        if (!session) {
          const msg =
            "Xác thực Google xong nhưng không đọc được phiên đăng nhập.";
          setError(msg);
          notifyError(msg);
          return null;
        }
        notifySuccess(`Đăng nhập Google thành công — chào ${session.name}!`);
        return session;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return null;
        }
        const msg = getApiErrorMessage(err, "Đăng nhập Google thất bại.");
        setError(msg);
        notifyError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [syncSessionFromBackend, notifySuccess, notifyError],
  );

  const requestForgotPassword = useCallback(
    async (email: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await sendForgotPasswordEmail({ email });
        const mins = Math.max(1, Math.round((res.expiresIn || 900) / 60));
        notifySuccess(
          `Nếu tài khoản hợp lệ, liên kết đặt lại mật khẩu sẽ được gửi tới email của bạn (hiệu lực ${mins} phút).`,
          5000,
        );
        return true;
      } catch (err) {
        const msg = getApiErrorMessage(
          err,
          "Không thể gửi email đặt lại mật khẩu.",
        );
        setError(msg);
        notifyError(msg);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [notifySuccess, notifyError],
  );

  return {
    isLoading,
    error,
    clearError,
    login,
    register,
    completeGoogleCallback,
    requestForgotPassword,
  };
}
