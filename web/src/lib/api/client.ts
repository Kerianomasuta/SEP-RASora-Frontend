/**
 * [API Service] Instance HTTP Client của Web (khởi tạo từ gói @shared dùng chung với Mobile)
 * Mục đích: Kết nối createApiClient dùng chung từ shared/src/api/client.ts với biến môi trường NEXT_PUBLIC_API_URL và cơ chế HttpOnly cookie của Next.js.
 */

import { createApiClient } from "@shared/api/client";

export {
  ApiError,
  createApiClient,
  extractErrorMessages,
  getApiErrorMessage,
} from "@shared/api/client";
export type {
  ApiClient,
  ApiClientConfig,
  ApiRequestOptions,
  BackendErrorBody,
} from "@shared/api/client";

export const apiClient = createApiClient({
  baseUrl: () => process.env.NEXT_PUBLIC_API_URL,
  credentials: "include",
});
