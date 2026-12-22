/**
 * [UI Screen] Màn hình xác thực Cổng Khách hàng RASora Mobile (Đăng nhập Email, Google OAuth2, Đăng ký, Quên/Đặt lại mật khẩu).
 * Tích hợp luồng Google Sign-In 1 chạm, chế độ kiểm thử __DEV__ dán Google ID Token và nhận deep link rasora://reset-password.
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
import Svg, { Circle, Path } from "react-native-svg";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Code2,
  Droplets,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Pointer,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from "lucide-react-native";
import {
  isValidBackendPhone,
  isValidEmail,
  MIN_PASSWORD_CHARS,
  validateNewPassword,
} from "@shared";
import { DevGoogleTokenModal } from "../components/DevGoogleTokenModal";
import { RasoraCard, RasoraGlassSurface } from "../components/RasoraCard";
import { RasoraLogo } from "../components/RasoraLogo";
import {
  parseResetPasswordDeepLink,
  ResetPasswordModal,
} from "../components/ResetPasswordModal";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import {
  ApiError,
  getApiErrorMessage,
  hasMobileRemoteApi,
} from "../services/api";
import { authService, PostRegisterLoginError } from "../services/authService";
import { isGoogleSignInCancelled } from "../services/googleAuthService";
import { DEMO_CUSTOMER } from "../services/mockData";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";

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
  const [email, setEmail] = useState(DEMO_CUSTOMER.email);
  const [password, setPassword] = useState("Password@123");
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
    <SafeAreaView style={commonStyles.screenContainer}>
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
            {/* Brand Hero Card */}
            <View style={styles.heroCard}>
              <Svg
                style={StyleSheet.absoluteFill}
                viewBox="0 0 400 220"
                preserveAspectRatio="xMidYMid slice"
              >
                <Circle
                  cx="345"
                  cy="55"
                  r="58"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth={1.5}
                />
                <Circle
                  cx="345"
                  cy="55"
                  r="102"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth={1.5}
                />
                <Circle
                  cx="345"
                  cy="55"
                  r="148"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth={1.5}
                />
                <Path
                  d="M-20 194 C100 99, 260 62, 420 136"
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={16}
                  strokeLinecap="round"
                />
              </Svg>

              <View style={styles.heroTopRow}>
                <RasoraGlassSurface
                  borderRadius={RasoraRadius.lg}
                  fillAlpha={0.94}
                  style={styles.heroLogoPill}
                >
                  <RasoraLogo size="sm" showSubtitle />
                </RasoraGlassSurface>

                <View style={styles.freshwaterBadge}>
                  <Droplets size={13} color={RasoraColors.textPrimary} />
                  <Text style={styles.freshwaterText}>Nước ngọt 0‰</Text>
                </View>
              </View>

              <Text style={styles.heroHeadline}>
                Xem Bản vẽ 2D/3D & Nghiệm thu RAS
              </Text>
              <Text style={styles.heroSub}>
                Trực quan hóa mặt bằng bể nuôi, kiểm định AI Design Verifier và xác
                nhận đơn thiết bị ngay trên di động.
              </Text>

              <View style={styles.heroChipsRow}>
                <HeroChip
                  icon={<Box size={13} color={RasoraColors.aqua800} />}
                  label="Mô hình 3D"
                />
                <HeroChip
                  icon={<ShieldCheck size={13} color={RasoraColors.aqua800} />}
                  label="AI Verifier 99,2đ"
                />
                <HeroChip
                  icon={<Truck size={13} color={RasoraColors.aqua800} />}
                  label="PayOS & Geohash"
                />
              </View>
            </View>

            {/* Auth Form Card */}
            <RasoraCard
              padding={20}
              borderRadius={RasoraRadius.xl}
              shadowLevel="md"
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
                  <View style={styles.formHeaderRow}>
                    <View style={styles.flex}>
                      <Text style={styles.formTitle}>Chào mừng trở lại</Text>
                      <Text style={commonStyles.mutedText}>
                        Đăng nhập Cổng Khách hàng để xem bản vẽ thiết kế
                      </Text>
                    </View>
                    <StatusBadge
                      label="Customer"
                      icon={<User size={12} color={RasoraColors.brandPrimary} />}
                      compact
                    />
                  </View>

                  {/* Demo Preset Banner */}
                  <Pressable
                    disabled={isBusy}
                    onPress={() => {
                      setEmail(DEMO_CUSTOMER.email);
                      setPassword("Password@123");
                      setErrorMessage(null);
                    }}
                    style={styles.demoBanner}
                  >
                    <Sparkles size={16} color={RasoraColors.brandPrimary} />
                    <Text style={styles.demoBannerText}>
                      Tài khoản mẫu: {DEMO_CUSTOMER.name} (REQ-2026-01)
                    </Text>
                    <Pointer size={15} color={RasoraColors.brandPrimary} />
                  </Pressable>

                  <Text style={commonStyles.inputLabel}>Email đăng nhập</Text>
                  <View style={commonStyles.inputWrapper}>
                    <Mail size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      editable={!isBusy}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="name@rasora.vn"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <View style={styles.passwordHeaderRow}>
                    <Text style={commonStyles.inputLabel}>Mật khẩu</Text>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => switchMode("forgotPassword")}
                    >
                      <Text style={styles.linkText}>Quên mật khẩu?</Text>
                    </Pressable>
                  </View>
                  <View style={commonStyles.inputWrapper}>
                    <Lock size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      editable={!isBusy}
                      secureTextEntry={obscurePassword}
                      onSubmitEditing={handleLogin}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                    <Pressable
                      disabled={isBusy}
                      onPress={() => setObscurePassword((v) => !v)}
                      hitSlop={8}
                    >
                      {obscurePassword ? (
                        <Eye size={18} color={RasoraColors.textMuted} />
                      ) : (
                        <EyeOff size={18} color={RasoraColors.textMuted} />
                      )}
                    </Pressable>
                  </View>

                  <Pressable
                    disabled={isBusy}
                    onPress={handleLogin}
                    style={[
                      commonStyles.primaryButton,
                      isBusy && commonStyles.primaryButtonDisabled,
                      styles.submitGap,
                    ]}
                  >
                    {isSubmitting ? (
                      <>
                        <ActivityIndicator
                          size="small"
                          color={RasoraColors.textPrimary}
                        />
                        <Text style={commonStyles.primaryButtonText}>
                          Đang đăng nhập...
                        </Text>
                      </>
                    ) : (
                      <>
                        <ArrowRight size={18} color={RasoraColors.textPrimary} />
                        <Text style={commonStyles.primaryButtonText}>
                          Đăng nhập xem bản vẽ
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <View style={styles.orRow}>
                    <View style={[commonStyles.divider, styles.flex]} />
                    <Text style={styles.orText}>hoặc tiếp tục với</Text>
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
                          Đăng nhập với Google (OAuth2)
                        </Text>
                      </>
                    )}
                  </Pressable>

                  {__DEV__ && (
                    <Pressable
                      disabled={isBusy}
                      onPress={() => {
                        setErrorMessage(null);
                        setDevGoogleModalVisible(true);
                      }}
                      style={[
                        styles.devTokenButton,
                        isBusy && styles.googleButtonDisabled,
                      ]}
                    >
                      <Code2 size={15} color={RasoraColors.brandPrimary} />
                      <Text style={styles.devTokenButtonText}>
                        [DEV] Dán Google ID Token (OAuth Playground)
                      </Text>
                    </Pressable>
                  )}

                  <View style={[commonStyles.divider, styles.footerDivider]} />
                  <View style={styles.footerSwitchRow}>
                    <Text style={commonStyles.mutedText}>
                      Chưa có tài khoản khách hàng?
                    </Text>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => switchMode("register")}
                    >
                      <Text style={styles.linkText}>Đăng ký ngay</Text>
                    </Pressable>
                  </View>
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
                      <ArrowLeft size={20} color={RasoraColors.brandPrimary} />
                    </Pressable>
                    <View style={styles.flex}>
                      <Text style={styles.formTitle}>Đăng ký Khách hàng</Text>
                      <Text style={commonStyles.mutedText}>
                        {`Tạo tài khoản mới (mật khẩu tối thiểu ${MIN_PASSWORD_CHARS} ký tự)`}
                      </Text>
                    </View>
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <User size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={registerFullName}
                      onChangeText={setRegisterFullName}
                      editable={!isSubmitting}
                      autoCapitalize="words"
                      placeholder="Họ và tên *"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Mail size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={registerEmail}
                      onChangeText={setRegisterEmail}
                      editable={!isSubmitting}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="Email *"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Phone size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={registerPhone}
                      onChangeText={setRegisterPhone}
                      editable={!isSubmitting}
                      keyboardType="phone-pad"
                      placeholder="Số điện thoại (tùy chọn, VD: 0908552119)"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Lock size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={registerPassword}
                      onChangeText={setRegisterPassword}
                      editable={!isSubmitting}
                      secureTextEntry={obscureRegisterPassword}
                      onSubmitEditing={handleRegister}
                      placeholder={`Mật khẩu (tối thiểu ${MIN_PASSWORD_CHARS} ký tự) *`}
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => setObscureRegisterPassword((v) => !v)}
                      hitSlop={8}
                    >
                      {obscureRegisterPassword ? (
                        <Eye size={18} color={RasoraColors.textMuted} />
                      ) : (
                        <EyeOff size={18} color={RasoraColors.textMuted} />
                      )}
                    </Pressable>
                  </View>

                  <Pressable
                    disabled={isSubmitting}
                    onPress={handleRegister}
                    style={[
                      commonStyles.primaryButton,
                      isSubmitting && commonStyles.primaryButtonDisabled,
                    ]}
                  >
                    {isSubmitting ? (
                      <>
                        <ActivityIndicator
                          size="small"
                          color={RasoraColors.textPrimary}
                        />
                        <Text style={commonStyles.primaryButtonText}>
                          Đang tạo tài khoản...
                        </Text>
                      </>
                    ) : (
                      <>
                        <ArrowRight size={18} color={RasoraColors.textPrimary} />
                        <Text style={commonStyles.primaryButtonText}>
                          Đăng ký tài khoản
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <View style={styles.footerSwitchRow}>
                    <Text style={commonStyles.mutedText}>Đã có tài khoản?</Text>
                    <Pressable
                      disabled={isSubmitting}
                      onPress={() => switchMode("login")}
                    >
                      <Text style={styles.linkText}>Đăng nhập ngay</Text>
                    </Pressable>
                  </View>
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
                      <ArrowLeft size={20} color={RasoraColors.brandPrimary} />
                    </Pressable>
                    <View style={styles.flex}>
                      <Text style={styles.formTitle}>Khôi phục mật khẩu</Text>
                      <Text style={commonStyles.mutedText}>
                        Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu
                      </Text>
                    </View>
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Mail size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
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
                      onSubmitEditing={handleRequestPasswordReset}
                      placeholder="Email đã đăng ký"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  {resetMailSuccessMessage && (
                    <View style={styles.successBanner}>
                      <CheckCircle2 size={18} color={RasoraColors.success} />
                      <Text style={styles.successBannerText}>
                        {resetMailSuccessMessage}
                      </Text>
                    </View>
                  )}

                  <Pressable
                    disabled={isSubmitting}
                    onPress={handleRequestPasswordReset}
                    style={[
                      commonStyles.primaryButton,
                      isSubmitting && commonStyles.primaryButtonDisabled,
                    ]}
                  >
                    {isSubmitting ? (
                      <>
                        <ActivityIndicator
                          size="small"
                          color={RasoraColors.textPrimary}
                        />
                        <Text style={commonStyles.primaryButtonText}>
                          Đang gửi yêu cầu...
                        </Text>
                      </>
                    ) : (
                      <>
                        <Send size={17} color={RasoraColors.textPrimary} />
                        <Text style={commonStyles.primaryButtonText}>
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

                  <Pressable
                    disabled={isSubmitting}
                    onPress={() => switchMode("login")}
                    style={styles.centerLink}
                  >
                    <Text style={styles.linkText}>Quay lại Đăng nhập</Text>
                  </Pressable>
                </View>
              )}
            </RasoraCard>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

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
    </SafeAreaView>
  );
}

function HeroChip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.heroChip}>
      {icon}
      <Text style={styles.heroChipText}>{label}</Text>
    </View>
  );
}

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    alignItems: "center",
  },
  maxWidthWrap: {
    width: "100%",
    maxWidth: 460,
    gap: 16,
  },
  heroCard: {
    backgroundColor: RasoraColors.aqua300,
    borderRadius: RasoraRadius.xl,
    borderWidth: 1,
    borderColor: "rgba(104, 186, 190, 0.45)",
    padding: 20,
    overflow: "hidden",
    ...RasoraShadows.md,
  },
  heroTopRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroLogoPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  freshwaterBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.68)",
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.85)",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  freshwaterText: {
    fontSize: 11,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  heroHeadline: {
    marginTop: 18,
    fontSize: 21,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    lineHeight: 27,
    letterSpacing: 0,
  },
  heroSub: {
    marginTop: 6,
    fontSize: 12.5,
    color: "rgba(13, 48, 54, 0.86)",
    lineHeight: 18.5,
    fontWeight: "500",
  },
  heroChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 14,
  },
  heroChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.72)",
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  formCard: {},
  formHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 14,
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
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(221, 242, 243, 0.7)",
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  demoBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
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
    marginTop: 14,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
  },
  submitGap: {
    marginTop: 18,
  },
  orRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 14,
  },
  orText: {
    fontSize: 11.5,
    color: RasoraColors.textMuted,
  },
  googleButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 48,
    borderRadius: RasoraRadius.md,
    borderWidth: 1.5,
    borderColor: RasoraColors.borderSubtle,
    backgroundColor: RasoraColors.surfaceCard,
    paddingHorizontal: 16,
  },
  googleButtonText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  googleButtonDisabled: {
    opacity: 0.6,
  },
  devTokenButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minHeight: 40,
    marginTop: 10,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: RasoraColors.aqua400,
    backgroundColor: RasoraColors.aqua50,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  devTokenButtonText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
  },
  footerDivider: {
    marginTop: 16,
    marginBottom: 12,
  },
  footerSwitchRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  registerStack: {
    gap: 12,
  },
  centerLink: {
    alignItems: "center",
    paddingVertical: 6,
  },
});
