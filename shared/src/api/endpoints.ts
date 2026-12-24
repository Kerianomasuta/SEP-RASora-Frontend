/**
 * [API Service] Danh sách hằng số endpoint dùng chung cho Web (Next.js) và Mobile (React Native)
 * Mục đích: Tập trung toàn bộ đường dẫn 13 API Authentication & Mail của RASora Backend tại một nguồn duy nhất.
 */

export const API_ENDPOINTS = {
  auth: {
    register: "/api/v1/auth/register",
    login: "/api/v1/auth/login",
    google: "/api/v1/auth/google",
    googleCallback: "/api/v1/auth/google/callback",
    googleMobile: "/api/v1/auth/google/mobile",
    updateUser: "/api/v1/auth/update-user",
    forgotPassword: "/api/v1/auth/forgot-password",
    changePassword: "/api/v1/auth/change-password",
    refreshToken: "/api/v1/auth/refreshToken",
    logout: "/api/v1/auth/logout",
    session: "/api/auth/session",
  },
  mail: {
    sendOtp: "/api/v1/mail/send-otp",
    verifyOtp: "/api/v1/mail/verify-otp",
    sendForgotPasswordMail: "/api/v1/mail/send-forgot-password-mail",
  },
} as const;
