/**
 * [UI Screen] Màn hình xác thực Cổng Khách hàng RASora Mobile (Đăng nhập Email, Google OAuth2, Đăng ký, Quên/Đặt lại mật khẩu).
 * Giao diện tối giản theo phong cách Aqua sạch sẽ; tích hợp luồng deep link rasora://reset-password và nhấn giữ logo trong __DEV__ để mở modal dán Google ID Token.
 */
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as Linking from "expo-linking";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  Mail,
  Phone,
  Send,
  User,
} from "lucide-react-native";
import {
  isValidBackendPhone,
  isValidEmail,
  MIN_PASSWORD_CHARS,
  validateNewPassword,
} from "@shared";
import { DevGoogleTokenModal } from "../components/DevGoogleTokenModal";
import { RasoraCard } from "../components/RasoraCard";
import { RasoraLogo } from "../components/RasoraLogo";
import {
  parseResetPasswordDeepLink,
  ResetPasswordModal,
} from "../components/ResetPasswordModal";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import {
  ApiError,
  getApiErrorMessage,
  hasMobileRemoteApi,
} from "../services/api";
import { authService, PostRegisterLoginError } from "../services/authService";
import { isGoogleSignInCancelled } from "../services/googleAuthService";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

type AuthMode = "login" | "register" | "forgotPassword";

// Track cold-start initial URL once per app launch so logging out does not re-open the modal.
let handledInitialResetUrl: string | null = null;

function formatForgotPasswordRequestError(err: unknown): string {
  const baseMsg = getApiErrorMessage(
    err,
    "Không thể gửi email đặt lại mật khẩu. Vui lòng thử lại."
  );
  if (err instanceof ApiError) {
    const rawCombined = err.messages.join(" ").toLowerCase();
    if (err.status === 403 || rawCombined.includes("google")) {
      return 'Tài khoản này đăng nhập bằng Google nên không dùng mật khẩu nội bộ (Lỗi 403). Vui lòng quay lại và chọn "Đăng nhập với Google".';
    }
    if (err.status === 503) {
      if (rawCombined.includes("password reset url is not configured")) {
        return "Hệ thống chưa cấu hình đường dẫn đặt lại mật khẩu trên máy chủ (Lỗi 503). Vui lòng kiểm tra cấu hình URL Backend hoặc liên hệ quản trị viên.";
      }
      return `${baseMsg} (Lỗi 503: Vui lòng kiểm tra cấu hình URL đặt lại mật khẩu hoặc dịch vụ gửi email trên máy chủ).`;
    }
  }
  return baseMsg;
}

export function LoginScreen() {
  const { login, loginWithGoogle, register } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [obscurePassword, setObscurePassword] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [devGoogleModalVisible, setDevGoogleModalVisible] = useState(false);

  const isBusy = isSubmitting || isGoogleSubmitting;

  // Register state
  const [registerFullName, setRegisterFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPhone, setRegisterPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [obscureRegisterPassword, setObscureRegisterPassword] = useState(true);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetMailSuccessMessage, setResetMailSuccessMessage] = useState<string | null>(null);
  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [deepLinkUuid, setDeepLinkUuid] = useState("");

  useEffect(() => {
    let active = true;

    const handleIncomingUrl = (url: string | null, isInitial: boolean) => {
      if (!active || !url) return;
      if (isInitial) {
        if (handledInitialResetUrl === url) return;
        handledInitialResetUrl = url;
      }
      const parsed = parseResetPasswordDeepLink(url);
      if (parsed.matched) {
        setDeepLinkUuid(parsed.uuid);
        setErrorMessage(null);
        setResetModalVisible(true);
      }
    };

    Linking.getInitialURL()
      .then((initialUrl) => {
        handleIncomingUrl(initialUrl, true);
      })
      .catch(() => {
        // Ignore unavailable initial URL errors
      });

    const subscription = Linking.addEventListener("url", ({ url }) => {
      handleIncomingUrl(url, false);
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage(null);
    if (next === "forgotPassword") {
      const trimmedEmail = email.trim();
      if (trimmedEmail) {
        setForgotEmail(trimmedEmail);
      }
    } else {
      setResetMailSuccessMessage(null);
    }
  };

  const handleLogin = async () => {
    if (isBusy) return;
    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage("Email chưa đúng định dạng. Vui lòng kiểm tra lại.");
      return;
    }
    if (!password.trim()) {
      setErrorMessage("Vui lòng nhập mật khẩu để tiếp tục.");
      return;
    }
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await login({ email: trimmedEmail, password });
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isBusy) return;
    setIsGoogleSubmitting(true);
    setErrorMessage(null);
    try {
      await loginWithGoogle();
      showToast("Đăng nhập Google thành công!");
    } catch (err) {
      if (isGoogleSignInCancelled(err)) {
        return;
      }
      setErrorMessage(
        getApiErrorMessage(
          err,
          "Không thể đăng nhập với Google. Vui lòng thử lại."
        )
      );
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (isBusy) return;
    const trimmedFullName = registerFullName.trim();
    const trimmedEmail = registerEmail.trim();
    const trimmedPhone = registerPhone.trim();

    if (!trimmedFullName) {
      setErrorMessage("Vui lòng nhập họ và tên.");
      return;
    }
    if (!trimmedEmail) {
      setErrorMessage("Vui lòng nhập địa chỉ email.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage(
        "Địa chỉ email chưa đúng định dạng (ví dụ: ten@gmail.com)."
      );
      return;
    }
    if (trimmedPhone && !isValidBackendPhone(trimmedPhone)) {
      setErrorMessage(
        "Số điện thoại không hợp lệ (chỉ gồm chữ số, có thể bắt đầu bằng dấu +)."
      );
      return;
    }
    const passwordError = validateNewPassword(registerPassword);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await register({
        fullName: trimmedFullName,
        email: trimmedEmail,
        password: registerPassword,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
      showToast("Đăng ký tài khoản thành công!");
    } catch (err) {
      if (err instanceof PostRegisterLoginError) {
        setEmail(err.email);
        setPassword("");
        setMode("login");
        setErrorMessage(null);
        showToast("Đăng ký thành công! Vui lòng đăng nhập để tiếp tục.");
        return;
      }
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestPasswordReset = async () => {
    if (isBusy) return;
    const trimmedEmail = forgotEmail.trim();
    if (!trimmedEmail) {
      setErrorMessage("Vui lòng nhập địa chỉ email đã đăng ký.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage(
        "Địa chỉ email chưa đúng định dạng (ví dụ: ten@gmail.com)."
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setResetMailSuccessMessage(null);
    try {
      const res = await authService.requestPasswordReset(trimmedEmail);
      const expiresMinutes = Math.max(1, Math.round((res.expiresIn || 900) / 60));
      if (!hasMobileRemoteApi()) {
        setResetMailSuccessMessage(
          `Chế độ Demo: Đã mô phỏng gửi liên kết đặt lại mật khẩu tới ${trimmedEmail} (hiệu lực ${expiresMinutes} phút).`
        );
      } else {
        setResetMailSuccessMessage(
          `Nếu tài khoản hợp lệ, liên kết đặt lại mật khẩu đã được gửi tới ${trimmedEmail} (hiệu lực ${expiresMinutes} phút, dùng 1 lần). Vui lòng kiểm tra hộp thư đến hoặc mục Spam.`
        );
      }
      showToast("Đã gửi yêu cầu đặt lại mật khẩu qua email.");
    } catch (err) {
      setErrorMessage(formatForgotPasswordRequestError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.screenRoot}>
      <AuthWaveBackdrop />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.maxWidthWrap}>
              {/* Centered Brand Header */}
              <View style={styles.brandHeader}>
                <Pressable
                  disabled={!__DEV__ || isBusy}
                  delayLongPress={500}
                  onLongPress={
                    __DEV__
                      ? () => {
                          setErrorMessage(null);
                          setDevGoogleModalVisible(true);
                        }
                      : undefined
                  }
                >
                  <RasoraLogo size="xl" showSubtitle />
                </Pressable>

                <Text style={styles.portalTitle}>Cổng khách hàng</Text>
                <Text style={styles.portalSubtitle}>
                  Quản lý bản vẽ, mô hình 3D và nghiệm thu hệ thống RAS.
                </Text>
              </View>

              {/* Auth Form Card */}
              <RasoraCard
                padding={22}
                borderRadius={RasoraRadius.xl}
                shadowLevel="md"
                borderColor="rgba(203, 223, 224, 0.6)"
                style={styles.formCard}
              >
                {errorMessage && (
                  <View style={styles.errorBanner}>
                    <AlertCircle size={18} color={RasoraColors.danger} />
                    <Text style={styles.errorBannerText}>{errorMessage}</Text>
                  </View>
                )}

                {mode === "login" && (
                  <View>
                    <Text style={styles.loginCardTitle}>
                      Đăng nhập tài khoản
                    </Text>

                    <Text style={styles.fieldLabel}>Email đăng nhập</Text>
                    <View style={styles.inputBox}>
                      <Mail
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={email}
                        onChangeText={setEmail}
                        editable={!isBusy}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder="Nhập email của bạn"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                    </View>

                    <View style={styles.passwordHeaderRow}>
                      <Text style={styles.fieldLabelInline}>Mật khẩu</Text>
                      <Pressable
                        disabled={isBusy}
                        onPress={() => switchMode("forgotPassword")}
                        hitSlop={8}
                      >
                        <Text style={styles.forgotLinkText}>
                          Quên mật khẩu?
                        </Text>
                      </Pressable>
                    </View>
                    <View style={styles.inputBox}>
                      <Lock
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={password}
                        onChangeText={setPassword}
                        editable={!isBusy}
                        secureTextEntry={obscurePassword}
                        onSubmitEditing={handleLogin}
                        placeholder="••••••••••"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                      <Pressable
                        disabled={isBusy}
                        onPress={() => setObscurePassword((v) => !v)}
                        hitSlop={8}
                      >
                        {obscurePassword ? (
                          <Eye size={19} color={RasoraColors.textMuted} />
                        ) : (
                          <EyeOff size={19} color={RasoraColors.textMuted} />
                        )}
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={isBusy}
                      onPress={handleLogin}
                      style={[
                        styles.primarySubmitButton,
                        styles.loginSubmitGap,
                        isBusy && commonStyles.primaryButtonDisabled,
                      ]}
                    >
                      {isSubmitting ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.textPrimary}
                          />
                          <Text style={styles.primarySubmitText}>
                            Đang đăng nhập...
                          </Text>
                        </>
                      ) : (
                        <>
                          <LogIn size={19} color={RasoraColors.textPrimary} />
                          <Text style={styles.primarySubmitText}>
                            Đăng nhập
                          </Text>
                        </>
                      )}
                    </Pressable>

                    <View style={styles.orRow}>
                      <View style={[commonStyles.divider, styles.flex]} />
                      <Text style={styles.orText}>Hoặc tiếp tục với</Text>
                      <View style={[commonStyles.divider, styles.flex]} />
                    </View>

                    <Pressable
                      disabled={isBusy}
                      onPress={handleGoogleLogin}
                      style={[
                        styles.googleButton,
                        isBusy && styles.googleButtonDisabled,
                      ]}
                    >
                      {isGoogleSubmitting ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.brandPrimary}
                          />
                          <Text style={styles.googleButtonText}>
                            Đang xác thực với Google...
                          </Text>
                        </>
                      ) : (
                        <>
                          <GoogleMark />
                          <Text style={styles.googleButtonText}>
                            Tiếp tục với Google
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                )}

                {mode === "register" && (
                  <View style={styles.registerStack}>
                    <View style={styles.subHeaderRow}>
                      <Pressable
                        disabled={isSubmitting}
                        onPress={() => switchMode("login")}
                        hitSlop={8}
                      >
                        <ArrowLeft
                          size={20}
                          color={RasoraColors.brandPrimary}
                        />
                      </Pressable>
                      <View style={styles.flex}>
                        <Text style={styles.formTitle}>Đăng ký Khách hàng</Text>
                        <Text style={commonStyles.mutedText}>
                          {`Tạo tài khoản mới (mật khẩu tối thiểu ${MIN_PASSWORD_CHARS} ký tự)`}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.inputBox}>
                      <User
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={registerFullName}
                        onChangeText={setRegisterFullName}
                        editable={!isSubmitting}
                        autoCapitalize="words"
                        placeholder="Họ và tên *"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                    </View>

                    <View style={styles.inputBox}>
                      <Mail
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={registerEmail}
                        onChangeText={setRegisterEmail}
                        editable={!isSubmitting}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        placeholder="Email *"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                    </View>

                    <View style={styles.inputBox}>
                      <Phone
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={registerPhone}
                        onChangeText={setRegisterPhone}
                        editable={!isSubmitting}
                        keyboardType="phone-pad"
                        placeholder="Số điện thoại (tùy chọn, VD: 0908552119)"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                    </View>

                    <View style={styles.inputBox}>
                      <Lock
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={registerPassword}
                        onChangeText={setRegisterPassword}
                        editable={!isSubmitting}
                        secureTextEntry={obscureRegisterPassword}
                        onSubmitEditing={handleRegister}
                        placeholder={`Mật khẩu (tối thiểu ${MIN_PASSWORD_CHARS} ký tự) *`}
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                      <Pressable
                        disabled={isSubmitting}
                        onPress={() => setObscureRegisterPassword((v) => !v)}
                        hitSlop={8}
                      >
                        {obscureRegisterPassword ? (
                          <Eye size={19} color={RasoraColors.textMuted} />
                        ) : (
                          <EyeOff size={19} color={RasoraColors.textMuted} />
                        )}
                      </Pressable>
                    </View>

                    <Pressable
                      disabled={isSubmitting}
                      onPress={handleRegister}
                      style={[
                        styles.primarySubmitButton,
                        isSubmitting && commonStyles.primaryButtonDisabled,
                      ]}
                    >
                      {isSubmitting ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.textPrimary}
                          />
                          <Text style={styles.primarySubmitText}>
                            Đang tạo tài khoản...
                          </Text>
                        </>
                      ) : (
                        <>
                          <ArrowRight
                            size={18}
                            color={RasoraColors.textPrimary}
                          />
                          <Text style={styles.primarySubmitText}>
                            Đăng ký tài khoản
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                )}

                {mode === "forgotPassword" && (
                  <View style={styles.registerStack}>
                    <View style={styles.subHeaderRow}>
                      <Pressable
                        disabled={isSubmitting}
                        onPress={() => switchMode("login")}
                        hitSlop={8}
                      >
                        <ArrowLeft
                          size={20}
                          color={RasoraColors.brandPrimary}
                        />
                      </Pressable>
                      <View style={styles.flex}>
                        <Text style={styles.formTitle}>Khôi phục mật khẩu</Text>
                        <Text style={commonStyles.mutedText}>
                          Nhập email đã đăng ký để nhận liên kết đặt lại mật
                          khẩu
                        </Text>
                      </View>
                    </View>

                    <View style={styles.inputBox}>
                      <Mail
                        size={19}
                        color={RasoraColors.textMuted}
                        style={styles.fieldIcon}
                      />
                      <TextInput
                        value={forgotEmail}
                        onChangeText={(value) => {
                          setForgotEmail(value);
                          if (resetMailSuccessMessage) {
                            setResetMailSuccessMessage(null);
                          }
                        }}
                        editable={!isSubmitting}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        onSubmitEditing={handleRequestPasswordReset}
                        placeholder="Email đã đăng ký"
                        placeholderTextColor="#7B959A"
                        style={commonStyles.textInput}
                      />
                    </View>

                    {resetMailSuccessMessage && (
                      <View style={styles.successBanner}>
                        <CheckCircle2
                          size={18}
                          color={RasoraColors.success}
                        />
                        <Text style={styles.successBannerText}>
                          {resetMailSuccessMessage}
                        </Text>
                      </View>
                    )}

                    <Pressable
                      disabled={isSubmitting}
                      onPress={handleRequestPasswordReset}
                      style={[
                        styles.primarySubmitButton,
                        isSubmitting && commonStyles.primaryButtonDisabled,
                      ]}
                    >
                      {isSubmitting ? (
                        <>
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.textPrimary}
                          />
                          <Text style={styles.primarySubmitText}>
                            Đang gửi yêu cầu...
                          </Text>
                        </>
                      ) : (
                        <>
                          <Send size={17} color={RasoraColors.textPrimary} />
                          <Text style={styles.primarySubmitText}>
                            {resetMailSuccessMessage
                              ? "Gửi lại liên kết qua Email"
                              : "Gửi liên kết đặt lại mật khẩu"}
                          </Text>
                        </>
                      )}
                    </Pressable>

                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => {
                        setDeepLinkUuid("");
                        setResetModalVisible(true);
                      }}
                      style={commonStyles.outlinedButton}
                    >
                      <KeyRound size={17} color={RasoraColors.brandPrimary} />
                      <Text style={commonStyles.outlinedButtonText}>
                        {resetMailSuccessMessage
                          ? "Nhập liên kết / mã UUID để đặt mật khẩu mới"
                          : "Đã có liên kết hoặc mã UUID từ email?"}
                      </Text>
                    </Pressable>
                  </View>
                )}
              </RasoraCard>

              {/* Outside Footer */}
              <View style={styles.outsideFooter}>
                {mode === "login" && (
                  <View style={styles.footerSwitchRow}>
                    <Text style={styles.footerPromptText}>
                      Chưa có tài khoản?
                    </Text>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => switchMode("register")}
                      hitSlop={8}
                    >
                      <Text style={styles.footerLinkText}>Đăng ký ngay</Text>
                    </Pressable>
                  </View>
                )}

                {mode === "register" && (
                  <View style={styles.footerSwitchRow}>
                    <Text style={styles.footerPromptText}>Đã có tài khoản?</Text>
                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => switchMode("login")}
                      hitSlop={8}
                    >
                      <Text style={styles.footerLinkText}>Đăng nhập ngay</Text>
                    </Pressable>
                  </View>
                )}

                {mode === "forgotPassword" && (
                  <View style={styles.footerSwitchRow}>
                    <Text style={styles.footerPromptText}>Nhớ mật khẩu?</Text>
                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => switchMode("login")}
                      hitSlop={8}
                    >
                      <Text style={styles.footerLinkText}>
                        Quay lại đăng nhập
                      </Text>
                    </Pressable>
                  </View>
                )}

                <Text style={styles.copyrightText}>© 2026 RASora</Text>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <ResetPasswordModal
        visible={resetModalVisible}
        initialUuid={deepLinkUuid}
        emailHint={mode === "forgotPassword" ? forgotEmail.trim() : email.trim()}
        onClose={() => {
          setResetModalVisible(false);
          setDeepLinkUuid("");
        }}
        onSuccess={() => {
          setResetModalVisible(false);
          setDeepLinkUuid("");
          setResetMailSuccessMessage(null);
          setErrorMessage(null);
          const targetEmail = forgotEmail.trim() || email.trim();
          if (targetEmail) {
            setEmail(targetEmail);
          }
          setPassword("");
          setMode("login");
          showToast(
            "Đặt lại mật khẩu thành công! Vui lòng đăng nhập bằng mật khẩu mới."
          );
        }}
      />

      {__DEV__ && (
        <DevGoogleTokenModal
          visible={devGoogleModalVisible}
          onClose={() => setDevGoogleModalVisible(false)}
          onSubmitIdToken={async (sanitizedIdToken) => {
            await loginWithGoogle(sanitizedIdToken);
            showToast("Đăng nhập Google (DEV ID Token) thành công!");
          }}
        />
      )}
    </View>
  );
}

function AuthWaveBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Top-right decorative soft aqua waves */}
      <Svg
        style={styles.topWaveSvg}
        viewBox="0 0 280 220"
        preserveAspectRatio="none"
      >
        <Path
          d="M95 0 C115 58, 178 72, 214 122 C242 160, 258 196, 280 212 L280 0 Z"
          fill="rgba(188, 228, 230, 0.36)"
        />
        <Path
          d="M155 0 C172 44, 218 62, 245 106 C262 134, 270 158, 280 172 L280 0 Z"
          fill="rgba(133, 206, 209, 0.22)"
        />
      </Svg>

      {/* Bottom decorative layered aqua waves */}
      <Svg
        style={styles.bottomWaveSvg}
        viewBox="0 0 400 115"
        preserveAspectRatio="none"
      >
        <Path
          d="M0 44 C110 14, 250 78, 400 32 L400 115 L0 115 Z"
          fill="rgba(188, 228, 230, 0.38)"
        />
        <Path
          d="M0 70 C135 42, 265 96, 400 62 L400 115 L0 115 Z"
          fill="rgba(133, 206, 209, 0.26)"
        />
      </Svg>
    </View>
  );
}

function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M21.8 12.23c0-.7-.06-1.37-.18-2.02H12v3.82h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.45Z"
        fill="#4285F4"
      />
      <Path
        d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.98-3.46.98-2.66 0-4.91-1.8-5.72-4.21H2.87v2.64A10.2 10.2 0 0 0 12 22Z"
        fill="#34A853"
      />
      <Path
        d="M6.28 13.74a6.13 6.13 0 0 1 0-3.48V7.62H2.87a10.2 10.2 0 0 0 0 9.12l3.41-3Z"
        fill="#FBBC05"
      />
      <Path
        d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.06 2.99 14.75 2 12 2 8.01 2 4.56 4.29 2.87 7.62l3.41 2.64c.81-2.41 3.06-4.21 5.72-4.21Z"
        fill="#EA4335"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screenRoot: {
    flex: 1,
    backgroundColor: RasoraColors.surfaceCanvas,
  },
  safeArea: {
    flex: 1,
    backgroundColor: "transparent",
  },
  topWaveSvg: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 280,
    height: 220,
  },
  bottomWaveSvg: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 115,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  maxWidthWrap: {
    width: "100%",
    maxWidth: 440,
    gap: 16,
  },
  brandHeader: {
    alignItems: "center",
    paddingTop: 18,
    marginBottom: 6,
  },
  portalTitle: {
    marginTop: 20,
    fontSize: 26,
    lineHeight: 33,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
    textAlign: "center",
  },
  portalSubtitle: {
    marginTop: 8,
    fontSize: 14.5,
    lineHeight: 21,
    fontWeight: "500",
    color: RasoraColors.textMuted,
    textAlign: "center",
    maxWidth: 320,
  },
  formCard: {},
  loginCardTitle: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
    marginBottom: 18,
  },
  subHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 4,
  },
  formTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
    marginBottom: 3,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    marginBottom: 8,
  },
  fieldLabelInline: {
    fontSize: 14,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F6FBFB",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D3E4E5",
    paddingHorizontal: 14,
    minHeight: 50,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: RasoraColors.dangerSoft,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.dangerBorder,
    padding: 12,
    marginBottom: 14,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: RasoraColors.danger,
  },
  successBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: RasoraColors.successSoft,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.successBorder,
    padding: 14,
  },
  successBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: RasoraColors.success,
  },
  fieldIcon: {
    marginRight: 10,
  },
  passwordHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 16,
    marginBottom: 8,
  },
  forgotLinkText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: "#0E7C86",
  },
  primarySubmitButton: {
    backgroundColor: RasoraColors.aqua300,
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loginSubmitGap: {
    marginTop: 22,
  },
  primarySubmitText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 18,
  },
  orText: {
    fontSize: 13,
    fontWeight: "500",
    color: RasoraColors.textMuted,
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D3E4E5",
    backgroundColor: RasoraColors.surfaceCard,
    paddingHorizontal: 16,
  },
  googleButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  registerStack: {
    gap: 12,
  },
  outsideFooter: {
    alignItems: "center",
    marginTop: 6,
    gap: 12,
  },
  footerSwitchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  footerPromptText: {
    fontSize: 13.5,
    fontWeight: "500",
    color: RasoraColors.textSecondary,
  },
  footerLinkText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0E7C86",
  },
  copyrightText: {
    fontSize: 12.5,
    fontWeight: "500",
    color: RasoraColors.textMuted,
  },
});
