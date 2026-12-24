/**
 * [API Service] Dịch vụ Google Sign-In Native (Google Play Services 1 chạm) cho RASora Mobile.
 * Tự động kiểm tra động TurboModule RNGoogleSignin để không gây crash trên Expo Go / Web, kèm bộ giải mã hồ sơ JWT ID Token thuần TypeScript.
 */
import { Platform, TurboModuleRegistry } from "react-native";
import type * as GoogleSignInModuleType from "@react-native-google-signin/google-signin";

declare const process: { env: Record<string, string | undefined> };

export interface GoogleIdTokenProfile {
  email?: string;
  name?: string;
}

export class GoogleSignInCancelledError extends Error {
  readonly code = "SIGN_IN_CANCELLED";

  constructor() {
    super("Người dùng đã hủy chọn tài khoản Google.");
    this.name = "GoogleSignInCancelledError";
  }
}

const BASE64_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeUtf8Bytes(bytes: Uint8Array): string {
  if (typeof TextDecoder !== "undefined") {
    return new TextDecoder("utf-8").decode(bytes);
  }
  let result = "";
  let i = 0;
  while (i < bytes.length) {
    const byte1 = bytes[i++] ?? 0;
    if (byte1 < 0x80) {
      result += String.fromCharCode(byte1);
    } else if (byte1 < 0xe0) {
      const byte2 = bytes[i++] ?? 0;
      const code = ((byte1 & 0x1f) << 6) | (byte2 & 0x3f);
      result += String.fromCharCode(code);
    } else if (byte1 < 0xf0) {
      const byte2 = bytes[i++] ?? 0;
      const byte3 = bytes[i++] ?? 0;
      const code =
        ((byte1 & 0x0f) << 12) | ((byte2 & 0x3f) << 6) | (byte3 & 0x3f);
      result += String.fromCharCode(code);
    } else {
      const byte2 = bytes[i++] ?? 0;
      const byte3 = bytes[i++] ?? 0;
      const byte4 = bytes[i++] ?? 0;
      const codePoint =
        (((byte1 & 0x07) << 18) |
          ((byte2 & 0x3f) << 12) |
          ((byte3 & 0x3f) << 6) |
          (byte4 & 0x3f)) -
        0x10000;
      result += String.fromCharCode(
        0xd800 + (codePoint >> 10),
        0xdc00 + (codePoint & 0x3ff),
      );
    }
  }
  return result;
}

function decodeBase64UrlToUtf8(input: string): string | null {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    return null;
  }
  const padLength = (4 - (normalized.length % 4)) % 4;
  if (padLength === 3) {
    return null;
  }
  const padded = normalized + "=".repeat(padLength);
  const bytes: number[] = [];

  for (let i = 0; i < padded.length; i += 4) {
    const c1 = padded[i];
    const c2 = padded[i + 1];
    const c3 = padded[i + 2];
    const c4 = padded[i + 3];

    const v1 = BASE64_ALPHABET.indexOf(c1);
    const v2 = BASE64_ALPHABET.indexOf(c2);
    const v3 = c3 === "=" ? 0 : BASE64_ALPHABET.indexOf(c3);
    const v4 = c4 === "=" ? 0 : BASE64_ALPHABET.indexOf(c4);

    if (v1 < 0 || v2 < 0 || v3 < 0 || v4 < 0) {
      return null;
    }

    const triple = (v1 << 18) | (v2 << 12) | (v3 << 6) | v4;
    bytes.push((triple >> 16) & 0xff);
    if (c3 !== "=") bytes.push((triple >> 8) & 0xff);
    if (c4 !== "=") bytes.push(triple & 0xff);
  }

  return decodeUtf8Bytes(new Uint8Array(bytes));
}

/**
 * Chuẩn hóa chuỗi Google ID Token dán thủ công: cắt khoảng trắng, gỡ dấu ngoặc kép/đơn bao quanh và tiền tố "Bearer ".
 */
export function sanitizeManualGoogleIdToken(rawInput: string): string {
  let cleaned = rawInput.trim();
  cleaned = cleaned.replace(/^["']+|["']+$/g, "").trim();
  if (/^bearer\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^bearer\s+/i, "").trim();
    cleaned = cleaned.replace(/^["']+|["']+$/g, "").trim();
  }
  return cleaned;
}

/**
 * Trích xuất nhanh email và họ tên từ phần payload của Google ID Token (base64url JWT).
 * Không ném lỗi với chuỗi không phải JWT để hỗ trợ kiểm thử phản hồi 401 từ Backend.
 */
export function extractGoogleIdTokenProfile(
  idToken: string,
): GoogleIdTokenProfile {
  const cleaned = sanitizeManualGoogleIdToken(idToken);
  const parts = cleaned.split(".");
  if (parts.length < 2 || !parts[1]) {
    return {};
  }

  const decoded = decodeBase64UrlToUtf8(parts[1]);
  if (!decoded) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(decoded);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const payload = parsed as Record<string, unknown>;
    const email =
      typeof payload.email === "string" && payload.email.trim().length > 0
        ? payload.email.trim()
        : undefined;
    const name =
      typeof payload.name === "string" && payload.name.trim().length > 0
        ? payload.name.trim()
        : undefined;
    return { email, name };
  } catch {
    return {};
  }
}

export function getGoogleWebClientId(): string {
  return (process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? "").trim();
}

function getGoogleIosClientId(): string {
  return (process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? "").trim();
}

/**
 * Kiểm tra an toàn xem module native RNGoogleSignin có sẵn trong binary hiện tại hay không.
 * Ngăn lỗi TurboModuleRegistry.getEnforcing('RNGoogleSignin') làm sập ứng dụng trên Expo Go hoặc Web.
 */
function loadGoogleSignInModule(): typeof GoogleSignInModuleType | null {
  if (Platform.OS === "web") {
    return null;
  }
  try {
    const nativeTurboModule = TurboModuleRegistry.get("RNGoogleSignin");
    if (!nativeTurboModule) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("@react-native-google-signin/google-signin") as typeof GoogleSignInModuleType;
  } catch {
    return null;
  }
}

export function isNativeGoogleSignInAvailable(): boolean {
  return loadGoogleSignInModule() !== null;
}

export function isGoogleSignInCancelled(err: unknown): boolean {
  if (err instanceof GoogleSignInCancelledError) {
    return true;
  }
  if (!err || typeof err !== "object") {
    return false;
  }
  const candidate = err as { code?: unknown; type?: unknown; message?: unknown };
  if (candidate.type === "cancelled") {
    return true;
  }
  const code =
    typeof candidate.code === "string" || typeof candidate.code === "number"
      ? String(candidate.code)
      : "";
  return (
    code === "SIGN_IN_CANCELLED" ||
    code === "12501" ||
    code === "-5" ||
    code === "CANCELED"
  );
}

let configuredSignature: string | null = null;

export const googleAuthService = {
  async signInAndGetIdToken(): Promise<string> {
    const mod = loadGoogleSignInModule();
    if (!mod) {
      if (__DEV__) {
        throw new Error(
          'Đăng nhập Google 1 chạm yêu cầu bản Development Build (npx expo run:android) vì Expo Go không tích hợp sẵn module RNGoogleSignin. Bạn có thể bấm nút "[DEV] Dán Google ID Token" ngay bên dưới để kiểm thử tức thì với Backend.',
        );
      }
      throw new Error(
        "Đăng nhập Google yêu cầu bản cài đặt ứng dụng gốc (không hỗ trợ trên Expo Go hoặc trình duyệt).",
      );
    }

    const webClientId = getGoogleWebClientId();
    if (!webClientId) {
      throw new Error(
        "Chưa cấu hình EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID trong mobile/.env (phải trùng với GOOGLE_CLIENT_ID loại Web Application của Backend).",
      );
    }

    const iosClientId = getGoogleIosClientId();
    const nextSignature = `${webClientId}|${iosClientId}`;
    const { GoogleSignin, statusCodes, isErrorWithCode } = mod;

    if (configuredSignature !== nextSignature) {
      GoogleSignin.configure({
        webClientId,
        offlineAccess: false,
        ...(iosClientId ? { iosClientId } : {}),
      });
      configuredSignature = nextSignature;
    }

    if (Platform.OS === "android") {
      try {
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });
      } catch {
        throw new Error(
          "Thiết bị hoặc máy ảo Android chưa cài đặt hoặc cần cập nhật Google Play Services để đăng nhập Google.",
        );
      }
    }

    // Xóa phiên chọn tài khoản đệm trước đó (nếu có) để hộp thoại Google luôn cho phép chọn/đổi tài khoản
    try {
      if (GoogleSignin.hasPreviousSignIn()) {
        await GoogleSignin.signOut();
      }
    } catch {
      // Bỏ qua nếu không có phiên Google cục bộ cần xóa
    }

    let idToken: string | null = null;
    try {
      const response = await GoogleSignin.signIn();
      if (response.type === "cancelled") {
        throw new GoogleSignInCancelledError();
      }
      idToken = response.data?.idToken ?? null;
      if (!idToken) {
        const tokens = await GoogleSignin.getTokens().catch(() => null);
        idToken = tokens?.idToken ?? null;
      }
    } catch (err) {
      if (isGoogleSignInCancelled(err)) {
        throw new GoogleSignInCancelledError();
      }
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.IN_PROGRESS) {
          throw new Error(
            "Đang xử lý phiên đăng nhập Google. Vui lòng đợi trong giây lát.",
          );
        }
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          throw new Error(
            "Google Play Services không khả dụng hoặc đã lỗi thời trên thiết bị này.",
          );
        }
        const rawMessage = String(err.message ?? "");
        if (
          String(err.code) === "10" ||
          String(err.code) === "DEVELOPER_ERROR" ||
          rawMessage.includes("DEVELOPER_ERROR")
        ) {
          throw new Error(
            'Cấu hình Google OAuth chưa khớp (DEVELOPER_ERROR / mã 10): Vui lòng kiểm tra Android OAuth Client ID trên Google Cloud Console đã khai báo đúng package "vn.rasora.mobile" cùng mã SHA-1 của keystore đang chạy, và EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID là Web Client ID cùng Project.',
          );
        }
      }
      throw err instanceof Error
        ? err
        : new Error("Không thể hoàn tất đăng nhập với Google. Vui lòng thử lại.");
    }

    if (!idToken) {
      throw new Error(
        "Không nhận được Google ID Token từ Google Play Services. Vui lòng kiểm tra EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID là Web Application Client ID khớp với GOOGLE_CLIENT_ID của Backend.",
      );
    }

    return idToken;
  },

  async signOutSilently(): Promise<void> {
    const mod = loadGoogleSignInModule();
    if (!mod) return;
    try {
      if (mod.GoogleSignin.hasPreviousSignIn()) {
        await mod.GoogleSignin.signOut();
      }
    } catch {
      // Không chặn luồng đăng xuất cục bộ nếu Google SDK chưa khởi tạo
    }
  },
};
