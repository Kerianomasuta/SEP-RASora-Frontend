/**
 * [API Service] Lớp gọi 3 API Mail của Web (dùng factory từ @shared)
 * Mục đích: Gắn web apiClient vào createMailApi dùng chung từ shared/ để gọi send-otp, verify-otp và send-forgot-password-mail.
 */

import { createMailApi } from "@shared/api/mail.api";
import { apiClient } from "@/lib/api/client";

const sharedMailApi = createMailApi(apiClient);

export const sendVerificationOtp = sharedMailApi.sendVerificationOtp;
export const verifyEmailOtp = sharedMailApi.verifyEmailOtp;
export const sendForgotPasswordEmail = sharedMailApi.sendForgotPasswordEmail;
