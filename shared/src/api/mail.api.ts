/**
 * [API Service] Factory gọi 3 API Mail (OTP & Email đặt lại mật khẩu) dùng chung cho Web và Mobile (React Native)
 * Mục đích: Nhận ApiClient của từng nền tảng và cung cấp hàm gọi send-otp, verify-otp, send-forgot-password-mail.
 */

import type { ApiClient } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import type {
  SendForgotPasswordMailRequestDto,
  SendForgotPasswordMailResponseDto,
  SendOtpResponseDto,
  VerifyOtpRequestDto,
  VerifyOtpResponseDto,
} from "../types/auth.types";

export function createMailApi(client: ApiClient) {
  return {
    sendVerificationOtp(signal?: AbortSignal): Promise<SendOtpResponseDto> {
      return client.post<SendOtpResponseDto>(
        API_ENDPOINTS.mail.sendOtp,
        undefined,
        { signal },
      );
    },

    verifyEmailOtp(
      payload: VerifyOtpRequestDto,
      signal?: AbortSignal,
    ): Promise<VerifyOtpResponseDto> {
      return client.post<VerifyOtpResponseDto>(
        API_ENDPOINTS.mail.verifyOtp,
        { otp: payload.otp.trim() },
        { signal },
      );
    },

    sendForgotPasswordEmail(
      payload: SendForgotPasswordMailRequestDto,
      signal?: AbortSignal,
    ): Promise<SendForgotPasswordMailResponseDto> {
      return client.post<SendForgotPasswordMailResponseDto>(
        API_ENDPOINTS.mail.sendForgotPasswordMail,
        { email: payload.email.trim().toLowerCase() },
        {
          signal,
          skipAuthRefresh: true,
        },
      );
    },
  };
}
