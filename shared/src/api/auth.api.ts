/**
 * [API Service] Factory gọi 10 API Authentication dùng chung cho Web và Mobile (React Native)
 * Mục đích: Nhận ApiClient của từng nền tảng (Web/RN) và cung cấp tập hàm async chuẩn hóa cho register, login, google/callback, google/mobile, update-user, forgot-password, change-password, refreshToken và logout.
 */

import type { ApiClient } from "./client";
import { API_ENDPOINTS } from "./endpoints";
import type {
  AuthMessageResponseDto,
  ChangePasswordRequestDto,
  ForgotPasswordRequestDto,
  GoogleCallbackParams,
  GoogleMobileLoginRequestDto,
  GoogleMobileLoginResponseDto,
  LoginRequestDto,
  RegisterRequestDto,
  RegisterResponseDto,
  UpdateUserRequestDto,
} from "../types/auth.types";

export function createAuthApi(client: ApiClient) {
  return {
    registerAccount(
      payload: RegisterRequestDto,
      signal?: AbortSignal,
    ): Promise<RegisterResponseDto> {
      const cleanPayload: RegisterRequestDto = {
        email: payload.email.trim().toLowerCase(),
        password: payload.password,
        fullName: payload.fullName.trim(),
        ...(payload.phone?.trim()
          ? { phone: payload.phone.trim().replace(/\s+/g, "") }
          : {}),
      };
      return client.post<RegisterResponseDto>(
        API_ENDPOINTS.auth.register,
        cleanPayload,
        { signal, skipAuthRefresh: true },
      );
    },

    loginAccount(
      payload: LoginRequestDto,
      signal?: AbortSignal,
    ): Promise<AuthMessageResponseDto> {
      return client.post<AuthMessageResponseDto>(
        API_ENDPOINTS.auth.login,
        {
          email: payload.email.trim().toLowerCase(),
          password: payload.password,
        },
        { signal, skipAuthRefresh: true },
      );
    },

    exchangeGoogleCallback(
      params: GoogleCallbackParams,
      signal?: AbortSignal,
    ): Promise<AuthMessageResponseDto> {
      const query = new URLSearchParams();
      if (params.code !== undefined) query.set("code", params.code);
      if (params.state !== undefined) query.set("state", params.state);
      if (params.error !== undefined) query.set("error", params.error);

      return client.get<AuthMessageResponseDto>(
        `${API_ENDPOINTS.auth.googleCallback}?${query.toString()}`,
        { signal, skipAuthRefresh: true },
      );
    },

    loginWithGoogleMobile(
      payload: GoogleMobileLoginRequestDto,
      signal?: AbortSignal,
    ): Promise<GoogleMobileLoginResponseDto> {
      return client.post<GoogleMobileLoginResponseDto>(
        API_ENDPOINTS.auth.googleMobile,
        { idToken: payload.idToken.trim() },
        { signal, skipAuthRefresh: true },
      );
    },

    updateCurrentUser(
      payload: UpdateUserRequestDto,
      signal?: AbortSignal,
    ): Promise<AuthMessageResponseDto> {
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
      return client.patch<AuthMessageResponseDto>(
        API_ENDPOINTS.auth.updateUser,
        cleanPayload,
        { signal },
      );
    },

    resetPasswordWithLink(
      payload: ForgotPasswordRequestDto,
      signal?: AbortSignal,
    ): Promise<AuthMessageResponseDto> {
      return client.patch<AuthMessageResponseDto>(
        API_ENDPOINTS.auth.forgotPassword,
        {
          uuid: payload.uuid.trim(),
          newPassword: payload.newPassword,
        },
        { signal, skipAuthRefresh: true },
      );
    },

    changeCurrentPassword(
      payload: ChangePasswordRequestDto,
      signal?: AbortSignal,
    ): Promise<AuthMessageResponseDto> {
      return client.patch<AuthMessageResponseDto>(
        API_ENDPOINTS.auth.changePassword,
        payload,
        { signal },
      );
    },

    refreshAuthTokens(signal?: AbortSignal): Promise<AuthMessageResponseDto> {
      return client.post<AuthMessageResponseDto>(
        API_ENDPOINTS.auth.refreshToken,
        undefined,
        { signal, skipAuthRefresh: true },
      );
    },

    logoutCurrentDevice(signal?: AbortSignal): Promise<AuthMessageResponseDto> {
      return client.delete<AuthMessageResponseDto>(API_ENDPOINTS.auth.logout, {
        signal,
        skipAuthRefresh: true,
      });
    },
  };
}
