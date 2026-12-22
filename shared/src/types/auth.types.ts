/**
 * [Types / DTO] Kiểu dữ liệu Request/Response dùng chung cho Web và Mobile (React Native)
 * Mục đích: Định nghĩa chính xác DTO cho 10 API Authentication và 3 API Mail khớp với Swagger & Runtime của RASora Backend.
 */

export type BackendUserRole = "CUSTOMER" | "DESIGNER" | "ADMIN";
export type NormalizedUserRole = "customer" | "designer" | "admin";

export interface RegisterRequestDto {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface RegisterResponseDto {
  status: number;
  message: string;
}

export interface LoginRequestDto {
  email: string;
  password: string;
}

export interface AuthMessageResponseDto {
  statusCode?: number;
  status?: number;
  message: string;
}

export interface GoogleCallbackParams {
  code?: string;
  state?: string;
  error?: string;
}

export interface GoogleMobileLoginRequestDto {
  idToken: string;
}

export interface GoogleMobileLoginResponseDto {
  status: number;
  data: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface UpdateUserRequestDto {
  phone?: string;
  full_name?: string;
}

export interface ChangePasswordRequestDto {
  currentPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequestDto {
  uuid: string;
  newPassword: string;
}

export interface VerifyOtpRequestDto {
  otp: string;
}

export interface SendOtpResponseDto {
  sent: boolean;
  expiresIn: number;
}

export interface VerifyOtpResponseDto {
  verified: boolean;
  expiresIn: number;
}

export interface SendForgotPasswordMailRequestDto {
  email: string;
}

export interface SendForgotPasswordMailResponseDto {
  message?: string;
  sent?: boolean;
  expiresIn: number;
}

export interface ServerSessionUserDto {
  userId: string;
  deviceId: string;
  fullName: string;
  email?: string;
  phone?: string;
  role: string;
  exp: number;
}

export interface ServerSessionResponseDto {
  authenticated: boolean;
  hasRefreshToken: boolean;
  user: ServerSessionUserDto | null;
}
