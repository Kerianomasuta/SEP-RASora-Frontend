/**
 * [API Service] Dịch vụ xác thực cho RASora Mobile tích hợp @rasora/shared.
 * Cung cấp các hàm đăng nhập Email/Google OAuth2, khôi phục phiên, đăng ký, đăng xuất và quên/đặt lại mật khẩu kèm fallback Demo.
 */
import {
  decodeAccessTokenPayload,
  isAccessTokenExpired,
  isValidUuidV4,
  mapBackendRoleToUserRole,
  normalizePhoneForBackend,
  validateNewPassword,
  type AuthMessageResponseDto,
  type SendForgotPasswordMailResponseDto,
  type ServerSessionUserDto,
} from "@shared";
import type {
  AuthProviderType,
  LoginPayload,
  RegisterPayload,
  UserSession,
} from "../models";
import { authApi, hasMobileRemoteApi, mailApi, mobileApiClient } from "./api";
import {
  extractGoogleIdTokenProfile,
  googleAuthService,
  sanitizeManualGoogleIdToken,
} from "./googleAuthService";
import { DEMO_CUSTOMER } from "./mockData";
import {
  clearStoredTokens,
  getStoredTokens,
  saveStoredTokens,
} from "./tokenStorage";

function mapJwtUserToSession(
  user: ServerSessionUserDto,
  fallbackEmail?: string,
  authProvider: AuthProviderType = "local",
): UserSession {
  return {
    id: user.userId,
    name: user.fullName,
    email: user.email ?? fallbackEmail ?? "",
    phone: user.phone ?? "",
    address: "",
    role: mapBackendRoleToUserRole(user.role),
    authProvider,
    isEmailVerified: true,
    isSmsVerified: Boolean(user.phone),
  };
}

export class PostRegisterLoginError extends Error {
  readonly email: string;
  readonly causeError: unknown;

  constructor(email: string, causeError: unknown) {
    super("Đăng ký thành công nhưng tự động đăng nhập thất bại.");
    this.name = "PostRegisterLoginError";
    this.email = email;
    this.causeError = causeError;
  }
}

export const authService = {
  async login(payload: LoginPayload): Promise<UserSession> {
    if (hasMobileRemoteApi()) {
      const normalizedEmail = payload.email.trim();
      const normalizedLowerEmail = normalizedEmail.toLowerCase();
      await authApi.loginAccount({
        email: normalizedEmail,
        password: payload.password,
      });

      await saveStoredTokens({
        authProvider: "local",
        userEmail: normalizedLowerEmail,
      });

      const { accessToken } = await getStoredTokens();
      const jwtUser = accessToken ? decodeAccessTokenPayload(accessToken) : null;
      if (!jwtUser) {
        throw new Error(
          "Đăng nhập thành công nhưng không đọc được phiên xác thực. Vui lòng thử lại.",
        );
      }

      return mapJwtUserToSession(jwtUser, normalizedLowerEmail, "local");
    }

    const email = payload.email.trim();
    const isDemo = email.toLowerCase() === DEMO_CUSTOMER.email.toLowerCase();
    return {
      id: isDemo ? DEMO_CUSTOMER.id : "USR-LOCAL",
      name: isDemo ? DEMO_CUSTOMER.name : email.split("@")[0] || "Khách hàng RASora",
      email,
      phone: DEMO_CUSTOMER.phone,
      address: DEMO_CUSTOMER.address,
      role: "customer",
      authProvider: "local",
      isEmailVerified: true,
      isSmsVerified: true,
    };
  },

  async restoreSession(): Promise<UserSession | null> {
    if (!hasMobileRemoteApi()) {
      return null;
    }

    try {
      const { accessToken, refreshToken, authProvider, userEmail } =
        await getStoredTokens();
      const resolvedProvider: AuthProviderType = authProvider ?? "local";
      let jwtUser = accessToken ? decodeAccessTokenPayload(accessToken) : null;

      if (jwtUser && !isAccessTokenExpired(jwtUser)) {
        return mapJwtUserToSession(jwtUser, userEmail, resolvedProvider);
      }

      if (!refreshToken) {
        if (accessToken) {
          await clearStoredTokens();
        }
        return null;
      }

      const refreshed = await mobileApiClient.refreshSession();
      if (!refreshed) {
        await clearStoredTokens();
        return null;
      }

      const nextTokens = await getStoredTokens();
      jwtUser = nextTokens.accessToken
        ? decodeAccessTokenPayload(nextTokens.accessToken)
        : null;
      if (!jwtUser || isAccessTokenExpired(jwtUser)) {
        await clearStoredTokens();
        return null;
      }

      return mapJwtUserToSession(
        jwtUser,
        nextTokens.userEmail ?? userEmail,
        nextTokens.authProvider ?? resolvedProvider,
      );
    } catch {
      await clearStoredTokens();
      return null;
    }
  },

  async loginWithGoogle(manualIdToken?: string): Promise<UserSession> {
    if (!hasMobileRemoteApi()) {
      return { ...DEMO_CUSTOMER, authProvider: "google" };
    }

    const idToken =
      manualIdToken !== undefined
        ? sanitizeManualGoogleIdToken(manualIdToken)
        : await googleAuthService.signInAndGetIdToken();

    if (!idToken) {
      throw new Error("Vui lòng cung cấp Google ID Token hợp lệ.");
    }

    const idTokenProfile = extractGoogleIdTokenProfile(idToken);
    const hintEmail = idTokenProfile.email?.toLowerCase();

    const res = await authApi.loginWithGoogleMobile({ idToken });
    const responseAccessToken = res?.data?.accessToken;
    const responseRefreshToken = res?.data?.refreshToken;

    await saveStoredTokens({
      ...(responseAccessToken ? { accessToken: responseAccessToken } : {}),
      ...(responseRefreshToken ? { refreshToken: responseRefreshToken } : {}),
      authProvider: "google",
      ...(hintEmail ? { userEmail: hintEmail } : {}),
    });

    const stored = await getStoredTokens();
    const resolvedAccessToken = responseAccessToken ?? stored.accessToken;
    const jwtUser = resolvedAccessToken
      ? decodeAccessTokenPayload(resolvedAccessToken)
      : null;

    if (!jwtUser) {
      throw new Error(
        "Đăng nhập Google thành công nhưng không đọc được phiên xác thực từ máy chủ. Vui lòng thử lại.",
      );
    }

    const resolvedEmail = jwtUser.email ?? hintEmail;
    if (resolvedEmail && resolvedEmail !== hintEmail) {
      await saveStoredTokens({ userEmail: resolvedEmail });
    }

    return mapJwtUserToSession(
      {
        ...jwtUser,
        fullName: jwtUser.fullName || idTokenProfile.name || "Khách hàng Google",
      },
      resolvedEmail,
      "google",
    );
  },

  async register(payload: RegisterPayload): Promise<UserSession> {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const trimmedFullName = payload.fullName.trim();
    const normalizedPhone = payload.phone?.trim()
      ? normalizePhoneForBackend(payload.phone)
      : undefined;

    if (hasMobileRemoteApi()) {
      await authApi.registerAccount({
        email: normalizedEmail,
        password: payload.password,
        fullName: trimmedFullName,
        ...(normalizedPhone ? { phone: normalizedPhone } : {}),
      });

      try {
        const session = await authService.login({
          email: normalizedEmail,
          password: payload.password,
        });
        const resolvedPhone = session.phone || normalizedPhone || "";
        return {
          ...session,
          name: session.name || trimmedFullName,
          phone: resolvedPhone,
          isSmsVerified: Boolean(resolvedPhone),
        };
      } catch (loginErr) {
        throw new PostRegisterLoginError(normalizedEmail, loginErr);
      }
    }

    return {
      id: "USR-NEW",
      name: trimmedFullName,
      email: normalizedEmail,
      phone: normalizedPhone ?? "",
      address: "",
      role: "customer",
      authProvider: "local",
      isEmailVerified: true,
      isSmsVerified: Boolean(normalizedPhone),
    };
  },

  async logout(): Promise<void> {
    if (!hasMobileRemoteApi()) {
      return;
    }

    try {
      const { accessToken, refreshToken } = await getStoredTokens();
      const jwtUser = accessToken ? decodeAccessTokenPayload(accessToken) : null;
      const needsRefresh = !jwtUser || isAccessTokenExpired(jwtUser);

      if (needsRefresh && refreshToken) {
        await mobileApiClient.refreshSession();
      }

      await authApi.logoutCurrentDevice();
    } catch {
      // Luôn dọn dẹp token cục bộ ở khối finally dù thu hồi server thất bại
    } finally {
      await Promise.all([
        clearStoredTokens(),
        googleAuthService.signOutSilently(),
      ]);
    }
  },

  async requestPasswordReset(
    email: string,
  ): Promise<SendForgotPasswordMailResponseDto> {
    const normalizedEmail = email.trim().toLowerCase();
    if (hasMobileRemoteApi()) {
      return mailApi.sendForgotPasswordEmail({ email: normalizedEmail });
    }

    return {
      sent: true,
      expiresIn: 900,
      message: "Demo: Đã mô phỏng gửi liên kết đặt lại mật khẩu.",
    };
  },

  async resetPassword(
    uuid: string,
    newPassword: string,
  ): Promise<AuthMessageResponseDto> {
    const trimmedUuid = uuid.trim();
    if (hasMobileRemoteApi()) {
      return authApi.resetPasswordWithLink({
        uuid: trimmedUuid,
        newPassword,
      });
    }

    if (!isValidUuidV4(trimmedUuid)) {
      throw new Error("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.");
    }
    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      throw new Error(passwordError);
    }

    return {
      status: 200,
      message: "Demo: Đặt lại mật khẩu thành công.",
    };
  },
};
