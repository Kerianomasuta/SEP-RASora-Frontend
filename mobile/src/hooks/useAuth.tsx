import React, { createContext, useCallback, useContext, useState } from "react";
import type { LoginPayload, RegisterPayload, UserSession } from "../models";
import { authService } from "../services/authService";

interface AuthContextValue {
  session: UserSession | null;
  login: (payload: LoginPayload) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<UserSession | null>(null);

  const login = useCallback(async (payload: LoginPayload) => {
    const next = await authService.login(payload);
    setSession(next);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const next = await authService.loginWithGoogle();
    setSession(next);
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const next = await authService.register(payload);
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider value={{ session, login, loginWithGoogle, register, logout }}>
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
