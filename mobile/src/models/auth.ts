export type UserRole = "customer" | "designer" | "admin";

export type AuthProviderType = "local" | "google";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  authProvider: AuthProviderType;
  isEmailVerified: boolean;
  isSmsVerified: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  address: string;
  password: string;
}
