/**
 * [API Service] Lớp gọi 9 API Authentication của Web (dùng factory từ @shared) và BFF Session
 * Mục đích: Gắn web apiClient vào createAuthApi dùng chung từ shared/, bổ sung getGoogleAuthStartUrl và getAuthSession dành riêng cho trình duyệt Next.js.
 */

import { createAuthApi } from "@shared/api/auth.api";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ServerSessionResponseDto } from "../types";

const sharedAuthApi = createAuthApi(apiClient);

export const registerAccount = sharedAuthApi.registerAccount;
export const loginAccount = sharedAuthApi.loginAccount;
export const exchangeGoogleCallback = sharedAuthApi.exchangeGoogleCallback;
export const updateCurrentUser = sharedAuthApi.updateCurrentUser;
export const resetPasswordWithLink = sharedAuthApi.resetPasswordWithLink;
export const changeCurrentPassword = sharedAuthApi.changeCurrentPassword;
export const refreshAuthTokens = sharedAuthApi.refreshAuthTokens;
export const logoutCurrentDevice = sharedAuthApi.logoutCurrentDevice;

export function getGoogleAuthStartUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ?? "";
  return base ? `${base}${API_ENDPOINTS.auth.google}` : API_ENDPOINTS.auth.google;
}

export function getAuthSession(
  signal?: AbortSignal,
): Promise<ServerSessionResponseDto> {
  return apiClient.get<ServerSessionResponseDto>(API_ENDPOINTS.auth.session, {
    signal,
    skipAuthRefresh: true,
  });
}
