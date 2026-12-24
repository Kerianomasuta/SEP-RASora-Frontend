/**
 * [Custom Hook] Context và hook quản lý trạng thái phiên đăng nhập cho toàn ứng dụng RASora Mobile.
 * Đồng bộ khôi phục phiên lúc khởi động, đăng nhập Email/Google OAuth2, đăng ký, đăng xuất và xử lý hết hạn phiên.
 */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { LoginPayload, RegisterPayload, UserSession } from "../models";
import { setMobileSessionExpiredHandler } from "../services/api";
import { authService } from "../services/authService";
import { clearStoredTokens } from "../services/tokenStorage";
import { useToast } from "./useToast";

interface AuthContextValue {
  session: UserSession | null;
  isHydrating: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  loginWithGoogle: (manualIdToken?: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const isLoggingOutRef = useRef(false);
  const { showToast } = useToast();

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const restored = await authService.restoreSession();
        if (active) {
          setSession(restored);
        }
      } catch {
        if (active) {
          setSession(null);
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setMobileSessionExpiredHandler(() => {
      setSession(null);
      void clearStoredTokens();
      showToast("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    });

    return () => {
      setMobileSessionExpiredHandler(null);
    };
  }, [showToast]);

  const login = useCallback(async (payload: LoginPayload) => {
    const next = await authService.login(payload);
    setSession(next);
  }, []);

  const loginWithGoogle = useCallback(async (manualIdToken?: string) => {
    const next = await authService.loginWithGoogle(manualIdToken);
    setSession(next);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const next = await authService.register(payload);
    setSession(next);
  }, []);

  const logout = useCallback(async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    try {
      await authService.logout();
    } finally {
      setSession(null);
      isLoggingOutRef.current = false;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, isHydrating, login, loginWithGoogle, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
