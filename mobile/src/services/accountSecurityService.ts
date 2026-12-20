/**
 * [API Service] Dịch vụ bảo mật tài khoản (OTP email, cập nhật hồ sơ, đổi mật khẩu) cho RASora Mobile
 * Mục đích: Gọi Mail/Auth API thực qua @shared khi cấu hình remote API, hoặc mô phỏng phản hồi Demo cục bộ với mã OTP mặc định 123456.
 */

import type {
  AuthMessageResponseDto,
  ChangePasswordRequestDto,
  SendOtpResponseDto,
  UpdateUserRequestDto,
  VerifyOtpRequestDto,
  VerifyOtpResponseDto,
} from "@shared";
import { ApiError, authApi, hasMobileRemoteApi, mailApi } from "./api";

export const DEMO_OTP_CODE = "123456";
export const DEFAULT_OTP_EXPIRES_IN_SECONDS = 300;
export const DEFAULT_OTP_VERIFIED_EXPIRES_IN_SECONDS = 900;

const DEMO_DELAY_MS = 250;

function createAbortError(): Error {
  const err = new Error("Yêu cầu đã bị hủy.");
  err.name = "AbortError";
  return err;
}

function delayDemo(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };

    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, DEMO_DELAY_MS);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
}

function cleanUpdateUserPayload(
  payload: UpdateUserRequestDto,
): UpdateUserRequestDto {
  const cleanPayload: UpdateUserRequestDto = {};
  if (
    payload.full_name !== undefined &&
    payload.full_name.trim().length > 0
  ) {
    cleanPayload.full_name = payload.full_name.trim();
  }
  if (payload.phone !== undefined && payload.phone.trim().length > 0) {
    cleanPayload.phone = payload.phone.trim().replace(/\s+/g, "");
  }
  return cleanPayload;
}

export const accountSecurityService = {
  async sendVerificationOtp(signal?: AbortSignal): Promise<SendOtpResponseDto> {
    if (hasMobileRemoteApi()) {
      return mailApi.sendVerificationOtp(signal);
    }

    await delayDemo(signal);
    return {
      sent: true,
      expiresIn: DEFAULT_OTP_EXPIRES_IN_SECONDS,
    };
  },

  async verifyEmailOtp(
    payload: VerifyOtpRequestDto,
    signal?: AbortSignal,
  ): Promise<VerifyOtpResponseDto> {
    const trimmedOtp = payload.otp.trim();
    if (hasMobileRemoteApi()) {
      return mailApi.verifyEmailOtp({ otp: trimmedOtp }, signal);
    }

    await delayDemo(signal);
    if (trimmedOtp !== DEMO_OTP_CODE) {
      throw new ApiError({
        status: 400,
        code: "INVALID_OTP",
        message: "Invalid or expired OTP",
      });
    }
    return {
      verified: true,
      expiresIn: DEFAULT_OTP_VERIFIED_EXPIRES_IN_SECONDS,
    };
  },

  async updateCurrentUser(
    payload: UpdateUserRequestDto,
    signal?: AbortSignal,
  ): Promise<AuthMessageResponseDto> {
    const cleanPayload = cleanUpdateUserPayload(payload);
    if (hasMobileRemoteApi()) {
      const res = await authApi.updateCurrentUser(cleanPayload, signal);
      try {
        await authApi.refreshAuthTokens();
      } catch {
        // Bỏ qua lỗi làm mới token phụ để không ghi đè kết quả cập nhật hồ sơ thành công
      }
      return res;
    }

    await delayDemo(signal);
    if (!cleanPayload.full_name && !cleanPayload.phone) {
      throw new ApiError({
        status: 400,
        message: "Provide phone, full_name or both",
      });
    }
    return {
      status: 200,
      message: "Đã cập nhật hồ sơ thành công (Chế độ Demo).",
    };
  },

  async changeCurrentPassword(
    payload: ChangePasswordRequestDto,
    signal?: AbortSignal,
  ): Promise<AuthMessageResponseDto> {
    if (hasMobileRemoteApi()) {
      return authApi.changeCurrentPassword(payload, signal);
    }

    await delayDemo(signal);
    if (payload.newPassword === payload.currentPassword) {
      throw new ApiError({
        status: 400,
        message: "New password must differ from the current password",
      });
    }
    return {
      status: 200,
      message: "Đổi mật khẩu thành công (Chế độ Demo).",
    };
  },
};
