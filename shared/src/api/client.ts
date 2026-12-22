/**
 * [API Service] HTTP Client thuần TypeScript dùng chung cho Web (Next.js) và Mobile (React Native)
 * Mục đích: Tạo fetch client hỗ trợ baseUrl động, cookie/Bearer header linh hoạt, chuẩn hóa ApiError (NestJS ValidationPipe & RPC) và mutex xoay vòng Refresh Token khi gặp 401.
 */

export interface BackendErrorBody {
  statusCode?: number;
  status?: number;
  error?: string;
  message?: string | string[];
  code?: string;
  details?: unknown;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly messages: string[];
  readonly details?: unknown;

  constructor(options: {
    status: number;
    message: string;
    messages?: string[];
    code?: string;
    details?: unknown;
  }) {
    super(options.message);
    this.name = "ApiError";
    this.status = options.status;
    this.code = options.code;
    this.messages =
      options.messages && options.messages.length > 0
        ? options.messages
        : [options.message];
    this.details = options.details;
  }
}

export function extractErrorMessages(
  body: unknown,
  fallbackMessage: string,
): { message: string; messages: string[]; code?: string } {
  if (typeof body === "string" && body.trim().length > 0) {
    return { message: body.trim(), messages: [body.trim()] };
  }

  if (body && typeof body === "object") {
    const err = body as BackendErrorBody;
    const rawMsg = err.message;
    if (Array.isArray(rawMsg)) {
      const cleaned = rawMsg
        .filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
        )
        .map((item) => item.trim());
      if (cleaned.length > 0) {
        return {
          message: cleaned.join("; "),
          messages: cleaned,
          code: err.code ?? err.error,
        };
      }
    }
    if (typeof rawMsg === "string" && rawMsg.trim().length > 0) {
      return {
        message: rawMsg.trim(),
        messages: [rawMsg.trim()],
        code: err.code ?? err.error,
      };
    }
    if (typeof err.error === "string" && err.error.trim().length > 0) {
      return {
        message: err.error.trim(),
        messages: [err.error.trim()],
        code: err.code,
      };
    }
  }

  return { message: fallbackMessage, messages: [fallbackMessage] };
}

const EXACT_ERROR_VI_MAP: Record<string, string> = {
  "invalid email or password": "Email hoặc mật khẩu không đúng.",
  "email already exists": "Email này đã được đăng ký.",
  "phone number already exists": "Số điện thoại này đã được sử dụng.",
  "email or phone number already exists": "Email hoặc số điện thoại đã tồn tại.",
  "account is deactivated": "Tài khoản đã bị khóa hoặc tạm ngừng hoạt động.",
  "account is unavailable or deactivated":
    "Tài khoản không khả dụng hoặc đã bị khóa.",
  "account is locked":
    "Tài khoản đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.",
  "user account is locked":
    "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.",
  "email belongs to another account":
    "Email Google này đã thuộc về một tài khoản khác.",
  "email is already registered with another sign-in method":
    "Email này đã được đăng ký bằng phương thức đăng nhập khác.",
  "account already exists with different provider":
    "Tài khoản với email này đã tồn tại qua phương thức đăng nhập khác.",
  "email already registered with password":
    "Email này đã được đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng email và mật khẩu.",
  "google email is not verified": "Email Google chưa được xác minh.",
  "google account email is not verified":
    "Email của tài khoản Google chưa được xác minh.",
  "google sign-in was not completed": "Đăng nhập Google chưa hoàn tất.",
  "invalid or expired google sign-in state":
    "Phiên đăng nhập Google đã hết hạn hoặc không hợp lệ. Vui lòng thử lại.",
  "missing google authorization code": "Thiếu mã xác thực từ Google.",
  "invalid or expired google authorization code":
    "Mã xác thực Google không hợp lệ hoặc đã hết hạn.",
  "idtoken should not be empty":
    "Thiếu mã xác thực từ Google. Vui lòng thử lại.",
  "idtoken must be a string": "Mã xác thực Google không đúng định dạng.",
  "idtoken is required": "Thiếu mã xác thực từ Google. Vui lòng thử lại.",
  "missing google id token": "Thiếu mã xác thực từ Google.",
  "invalid google id token":
    "Mã xác thực Google không hợp lệ. Vui lòng đăng nhập lại.",
  "invalid or expired google id token":
    "Mã xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.",
  "expired google id token":
    "Mã xác thực Google đã hết hạn. Vui lòng đăng nhập lại.",
  "google id token has expired":
    "Mã xác thực Google đã hết hạn. Vui lòng đăng nhập lại.",
  "invalid google token audience":
    "Mã xác thực Google không khớp với cấu hình ứng dụng.",
  "invalid google token issuer":
    "Nguồn cấp mã xác thực Google không hợp lệ.",
  "invalid google token":
    "Mã xác thực Google không hợp lệ. Vui lòng thử lại.",
  "google sign-in is unavailable":
    "Dịch vụ đăng nhập Google hiện không khả dụng. Vui lòng thử lại sau.",
  "google sign-in is unavailable from google site":
    "Dịch vụ Google tạm thời gián đoạn. Vui lòng thử lại sau.",
  "google oauth is not configured":
    "Hệ thống chưa cấu hình đăng nhập Google. Vui lòng thử lại sau.",
  "google client id is not configured":
    "Hệ thống chưa cấu hình Google Client ID. Vui lòng thử lại sau.",
  "could not verify google id token":
    "Không thể xác minh tài khoản Google lúc này. Vui lòng thử lại sau.",
  "failed to verify google id token":
    "Xác minh tài khoản Google thất bại. Vui lòng thử lại sau.",
  "verify your otp before updating your profile":
    "Vui lòng xác thực mã OTP qua email trước khi cập nhật hồ sơ.",
  "verify your otp before changing your password":
    "Vui lòng xác thực mã OTP qua email trước khi đổi mật khẩu.",
  "invalid or expired otp": "Mã OTP không đúng hoặc đã hết hạn.",
  "could not send the otp email":
    "Không thể gửi email chứa mã OTP. Vui lòng thử lại sau.",
  "could not check otp verification status":
    "Không thể kiểm tra trạng thái OTP lúc này. Vui lòng thử lại.",
  "otp storage is unavailable":
    "Hệ thống OTP tạm thời gián đoạn. Vui lòng thử lại sau.",
  "current password is incorrect": "Mật khẩu hiện tại không đúng.",
  "new password must differ from the current password":
    "Mật khẩu mới phải khác mật khẩu hiện tại.",
  "only local accounts can change passwords":
    "Tài khoản Google không thể đổi mật khẩu nội bộ.",
  "please sign in with google to access this account":
    "Tài khoản này đăng nhập bằng Google. Vui lòng dùng nút Đăng nhập bằng Google.",
  "invalid email address": "Địa chỉ email không hợp lệ.",
  "could not look up password reset account":
    "Không thể kiểm tra tài khoản đặt lại mật khẩu lúc này. Vui lòng thử lại sau.",
  "invalid or expired password reset link":
    "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.",
  "password reset url is not configured":
    "Hệ thống chưa cấu hình đường dẫn đặt lại mật khẩu.",
  "could not send the password reset email":
    "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại sau.",
  "could not verify the password reset link":
    "Không thể xác minh liên kết đặt lại mật khẩu. Vui lòng thử lại.",
  "account changed during the request. please try again":
    "Tài khoản vừa có thay đổi khác. Vui lòng thử lại.",
  "access token is missing": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  "invalid or expired access token":
    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  "refresh token is missing": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  "refresh token is expired!": "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  "user not found": "Không tìm thấy tài khoản.",
  "provide phone, full_name or both":
    "Vui lòng nhập họ tên hoặc số điện thoại cần cập nhật.",
  "provide a valid phone number": "Số điện thoại không hợp lệ.",
  "invalid phone number": "Số điện thoại không hợp lệ.",
  "full name cannot be empty": "Họ và tên không được để trống.",
  "email must be an email": "Địa chỉ email không đúng định dạng.",
  "email should not be empty": "Vui lòng nhập địa chỉ email.",
  "password is required!": "Vui lòng nhập mật khẩu.",
  "password should not be empty": "Vui lòng nhập mật khẩu.",
  "password has at least 8 characters!": "Mật khẩu phải có ít nhất 8 ký tự.",
  "fullname should not be empty": "Vui lòng nhập họ và tên.",
  "currentpassword should not be empty": "Vui lòng nhập mật khẩu hiện tại.",
  "newpassword must be longer than or equal to 8 characters":
    "Mật khẩu mới phải có ít nhất 8 ký tự.",
  "new password must be at most 72 bytes":
    "Mật khẩu mới không được vượt quá 72 byte.",
  "new password must be at least 8 characters and at most 72 bytes":
    "Mật khẩu mới phải từ 8 ký tự đến tối đa 72 byte.",
  "uuid must be a uuid": "Liên kết đặt lại mật khẩu không hợp lệ.",
  "internal server error": "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.",
};

export function translateErrorMessageToVi(raw: string): string {
  const trimmed = raw.trim();
  const key = trimmed.toLowerCase();
  if (EXACT_ERROR_VI_MAP[key]) {
    return EXACT_ERROR_VI_MAP[key];
  }
  const keyWithoutDot = key.replace(/\.$/, "");
  if (EXACT_ERROR_VI_MAP[keyWithoutDot]) {
    return EXACT_ERROR_VI_MAP[keyWithoutDot];
  }
  const waitOtpMatch = trimmed.match(
    /^wait\s+(\d+)\s+seconds\s+before\s+requesting\s+another\s+otp$/i,
  );
  if (waitOtpMatch) {
    return `Vui lòng đợi ${waitOtpMatch[1]} giây trước khi yêu cầu mã OTP mới.`;
  }
  if (/otp must match/i.test(trimmed)) {
    return "Mã OTP phải gồm đúng 6 chữ số.";
  }
  if (/property .+ should not exist/i.test(trimmed)) {
    return "Dữ liệu gửi lên chứa trường không hợp lệ.";
  }
  if (
    /idtoken\s+(should not be empty|must be a string|is required)/i.test(
      trimmed,
    )
  ) {
    return /must be a string/i.test(trimmed)
      ? "Mã xác thực Google không đúng định dạng."
      : "Thiếu mã xác thực từ Google. Vui lòng thử lại.";
  }
  if (
    /(invalid|expired).*google.*(id\s*)?token/i.test(trimmed) ||
    /google.*(id\s*)?token.*(invalid|expired)/i.test(trimmed)
  ) {
    return "Mã xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.";
  }
  return trimmed;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Đã xảy ra lỗi khi kết nối máy chủ. Vui lòng thử lại.",
): string {
  if (error instanceof ApiError) {
    const translated = error.messages
      .map((m) => translateErrorMessageToVi(m))
      .filter(Boolean);
    if (translated.length > 0) {
      return translated.join(" ");
    }
    return translateErrorMessageToVi(error.message);
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return translateErrorMessageToVi(error.message);
  }
  return fallback;
}

export interface ApiRequestOptions {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  /** Bỏ qua tự động gọi refreshToken khi gặp 401 (dùng cho login, register, refreshToken, logout). */
  skipAuthRefresh?: boolean;
}

export interface ApiClientConfig {
  /** Base URL Backend (Web để rỗng để dùng proxy cùng origin; React Native truyền URL server, VD: process.env.EXPO_PUBLIC_API_URL). */
  baseUrl?: string | (() => string | undefined);
  /** Chế độ gửi cookie (mặc định "include" cho Web HttpOnly cookie). */
  credentials?: RequestCredentials;
  /** Header bổ sung động cho mỗi request (VD: React Native truyền Authorization: Bearer <token>). */
  getAuthHeaders?: () =>
    | Record<string, string>
    | Promise<Record<string, string>>;
  fetchImpl?: typeof fetch;
  onSessionExpired?: () => void;
}

export interface ApiClient {
  get: <T>(path: string, options?: ApiRequestOptions) => Promise<T>;
  post: <T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => Promise<T>;
  patch: <T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => Promise<T>;
  put: <T>(
    path: string,
    body?: unknown,
    options?: ApiRequestOptions,
  ) => Promise<T>;
  delete: <T>(path: string, options?: ApiRequestOptions) => Promise<T>;
  refreshSession: () => Promise<boolean>;
}

const REFRESH_TOKEN_PATH = "/api/v1/auth/refreshToken";

const NO_REFRESH_PATHS: ReadonlySet<string> = new Set([
  "/api/v1/auth/login",
  "/api/v1/auth/register",
  REFRESH_TOKEN_PATH,
  "/api/v1/auth/logout",
  "/api/v1/auth/google/callback",
  "/api/v1/auth/google/mobile",
  "/api/auth/session",
]);

function normalizeBaseUrl(raw?: string): string {
  if (!raw) return "";
  return raw.trim().replace(/\/+$/, "");
}

function stripQuery(path: string): string {
  const idx = path.indexOf("?");
  return idx === -1 ? path : path.slice(0, idx);
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export function createApiClient(config: ApiClientConfig = {}): ApiClient {
  const resolveBaseUrl = () => {
    const raw =
      typeof config.baseUrl === "function" ? config.baseUrl() : config.baseUrl;
    return normalizeBaseUrl(raw);
  };

  const getFetch = () => config.fetchImpl ?? globalThis.fetch;
  const credentialsMode: RequestCredentials = config.credentials ?? "include";

  // Single-flight mutex tránh gọi đồng thời nhiều POST /refreshToken làm hỏng Refresh Token Rotation
  let refreshInFlight: Promise<boolean> | null = null;

  const buildUrl = (path: string): string => {
    if (/^https?:\/\//i.test(path)) return path;
    // BFF Next.js route (/api/auth/session) luôn gọi same-origin
    if (path.startsWith("/api/auth/")) return path;
    const base = resolveBaseUrl();
    return base ? `${base}${path}` : path;
  };

  const performRefresh = async (): Promise<boolean> => {
    if (refreshInFlight) {
      return refreshInFlight;
    }

    refreshInFlight = (async () => {
      try {
        const extraHeaders = config.getAuthHeaders
          ? await config.getAuthHeaders()
          : {};
        const res = await getFetch()(buildUrl(REFRESH_TOKEN_PATH), {
          method: "POST",
          credentials: credentialsMode,
          headers: extraHeaders,
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshInFlight = null;
      }
    })();

    return refreshInFlight;
  };

  const request = async <T>(
    method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
    path: string,
    body?: unknown,
    options: ApiRequestOptions = {},
    hasRetried = false,
  ): Promise<T> => {
    const authHeaders = config.getAuthHeaders
      ? await config.getAuthHeaders()
      : {};

    const headers: Record<string, string> = {
      Accept: "application/json",
      ...authHeaders,
      ...(options.headers ?? {}),
    };

    let serializedBody: string | undefined;
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      serializedBody = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await getFetch()(buildUrl(path), {
        method,
        credentials: credentialsMode,
        headers,
        body: serializedBody,
        signal: options.signal,
      });
    } catch (err) {
      if (
        typeof DOMException !== "undefined" &&
        err instanceof DOMException &&
        err.name === "AbortError"
      ) {
        throw err;
      }
      if (err instanceof Error && err.name === "AbortError") {
        throw err;
      }
      throw new ApiError({
        status: 0,
        code: "NETWORK_ERROR",
        message:
          "Không thể kết nối đến máy chủ API. Vui lòng kiểm tra kết nối mạng và thử lại.",
      });
    }

    const basePath = stripQuery(path);
    const shouldTryRefresh =
      response.status === 401 &&
      !hasRetried &&
      !options.skipAuthRefresh &&
      !NO_REFRESH_PATHS.has(basePath);

    if (shouldTryRefresh) {
      const refreshed = await performRefresh();
      if (refreshed) {
        return request<T>(method, path, body, options, true);
      }
      config.onSessionExpired?.();
    }

    const parsedBody = await parseResponseBody(response);

    if (!response.ok) {
      const { message, messages, code } = extractErrorMessages(
        parsedBody,
        `Yêu cầu thất bại (HTTP ${response.status})`,
      );
      throw new ApiError({
        status: response.status,
        message,
        messages,
        code,
        details: parsedBody,
      });
    }

    return parsedBody as T;
  };

  return {
    get: <T>(path: string, options?: ApiRequestOptions) =>
      request<T>("GET", path, undefined, options),
    post: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
      request<T>("POST", path, body, options),
    patch: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
      request<T>("PATCH", path, body, options),
    put: <T>(path: string, body?: unknown, options?: ApiRequestOptions) =>
      request<T>("PUT", path, body, options),
    delete: <T>(path: string, options?: ApiRequestOptions) =>
      request<T>("DELETE", path, undefined, options),
    refreshSession: performRefresh,
  };
}
