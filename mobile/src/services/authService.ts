import type { LoginPayload, RegisterPayload, UserSession } from "../models";
import { apiRequest, hasRemoteApi } from "./apiClient";
import { DEMO_CUSTOMER } from "./mockData";

export const authService = {
  async login(payload: LoginPayload): Promise<UserSession> {
    if (hasRemoteApi()) {
      return apiRequest<UserSession>("/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    const email = payload.email.trim();
    const isDemo = email.toLowerCase() === DEMO_CUSTOMER.email.toLowerCase();
    return {
      id: isDemo ? DEMO_CUSTOMER.id : "USR-LOCAL",
      name: isDemo ? DEMO_CUSTOMER.name : email.split("@")[0] || "Khách hàng RASora",
      email,
      phone: DEMO_CUSTOMER.phone,
      address: DEMO_CUSTOMER.address,
      role: "customer",
      authProvider: "local",
      isEmailVerified: true,
      isSmsVerified: true,
    };
  },

  async loginWithGoogle(): Promise<UserSession> {
    if (hasRemoteApi()) {
      return apiRequest<UserSession>("/auth/google", { method: "POST" });
    }
    return DEMO_CUSTOMER;
  },

  async register(payload: RegisterPayload): Promise<UserSession> {
    if (hasRemoteApi()) {
      return apiRequest<UserSession>("/auth/register", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    }

    return {
      id: "USR-NEW",
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      role: "customer",
      authProvider: "local",
      isEmailVerified: true,
      isSmsVerified: true,
    };
  },
};
