/**
 * Centralized API client for RASora Mobile, mirroring `web/src/lib/api/client.ts`.
 * Set `EXPO_PUBLIC_API_BASE_URL` in `.env` when connecting to the live backend.
 */
declare const process: { env?: Record<string, string | undefined> } | undefined;

const API_BASE_URL =
  process?.env?.EXPO_PUBLIC_API_URL ??
  process?.env?.EXPO_PUBLIC_API_BASE_URL ??
  "";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function hasRemoteApi(): boolean {
  return API_BASE_URL.trim().length > 0;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers ?? {}),
    },
  });

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new ApiError(text || `HTTP ${response.status}`, response.status);
  }

  return (await response.json()) as T;
}
