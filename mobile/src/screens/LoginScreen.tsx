import React, { useState } from "react";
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
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Box,
  CheckCircle2,
  Droplets,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  Pointer,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from "lucide-react-native";
import { RasoraCard, RasoraGlassSurface } from "../components/RasoraCard";
import { RasoraLogo } from "../components/RasoraLogo";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { getApiErrorMessage } from "../services/api";
import { DEMO_CUSTOMER } from "../services/mockData";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";
import { isValidEmail, isValidVnPhone } from "../utils/validators";

type AuthMode = "login" | "register" | "forgotPassword";

export function LoginScreen() {
  const { login, loginWithGoogle, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState(DEMO_CUSTOMER.email);
  const [password, setPassword] = useState("Password@123");
  const [obscurePassword, setObscurePassword] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Register state
  const [name, setName] = useState("Trần Minh Quân");
  const [phone, setPhone] = useState("0908552119");
  const [address, setAddress] = useState("Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpVerified, setEmailOtpVerified] = useState(false);
  const [smsOtpSent, setSmsOtpSent] = useState(false);
  const [smsOtpVerified, setSmsOtpVerified] = useState(false);

  // Forgot password state
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetCompleted, setResetCompleted] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMessage(null);
    setResetCompleted(false);
  };

  const handleLogin = async () => {
    if (isSubmitting) return;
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
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || !address.trim() || password.trim().length < 6) {
      setErrorMessage(
        "Vui lòng điền đủ họ tên, địa chỉ trại và mật khẩu tối thiểu 6 ký tự."
      );
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMessage("Email đăng ký chưa hợp lệ.");
      return;
    }
    if (!isValidVnPhone(phone)) {
      setErrorMessage("Số điện thoại cần đủ 10 chữ số bắt đầu bằng 0.");
      return;
    }
    if (!emailOtpVerified || !smsOtpVerified) {
      setErrorMessage(
        "Vui lòng xác thực đủ OTP Email và SMS trước khi hoàn tất."
      );
      return;
    }
    setErrorMessage(null);
    await register({ fullName: name, email, phone, password });
  };

  const canSubmitRegister = emailOtpVerified && smsOtpVerified;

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
                    disabled={isSubmitting}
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
                      editable={!isSubmitting}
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
                      disabled={isSubmitting}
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
                      editable={!isSubmitting}
                      secureTextEntry={obscurePassword}
                      onSubmitEditing={handleLogin}
                      placeholder="Nhập mật khẩu"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                    <Pressable
                      disabled={isSubmitting}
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
                    disabled={isSubmitting}
                    onPress={handleLogin}
                    style={[
                      commonStyles.primaryButton,
                      isSubmitting && commonStyles.primaryButtonDisabled,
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
                    disabled={isSubmitting}
                    onPress={handleGoogleLogin}
                    style={styles.googleButton}
                  >
                    <GoogleMark />
                    <Text style={styles.googleButtonText}>
                      Đăng nhập với Google (OAuth2)
                    </Text>
                  </Pressable>

                  <View style={[commonStyles.divider, styles.footerDivider]} />
                  <View style={styles.footerSwitchRow}>
                    <Text style={commonStyles.mutedText}>
                      Chưa có tài khoản khách hàng?
                    </Text>
                    <Pressable
                      disabled={isSubmitting}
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
                    <Pressable onPress={() => switchMode("login")} hitSlop={8}>
                      <ArrowLeft size={20} color={RasoraColors.brandPrimary} />
                    </Pressable>
                    <View style={styles.flex}>
                      <Text style={styles.formTitle}>Đăng ký Khách hàng</Text>
                      <Text style={commonStyles.mutedText}>
                        Xác thực kép OTP Email & SMS SĐT
                      </Text>
                    </View>
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <User size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Họ và tên"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  {/* Email + OTP */}
                  <View style={styles.otpRow}>
                    <View style={[commonStyles.inputWrapper, styles.flex]}>
                      <Mail size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                      <TextInput
                        value={email}
                        onChangeText={(t) => {
                          setEmail(t);
                          setEmailOtpSent(false);
                          setEmailOtpVerified(false);
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        placeholder="Email"
                        placeholderTextColor={RasoraColors.textMuted}
                        style={commonStyles.textInput}
                      />
                    </View>
                    {emailOtpVerified ? (
                      <StatusBadge
                        label="Email OK"
                        icon={<CheckCircle2 size={12} color={RasoraColors.success} />}
                        tone="success"
                      />
                    ) : (
                      <Pressable
                        onPress={() => {
                          if (!emailOtpSent) setEmailOtpSent(true);
                          else setEmailOtpVerified(true);
                        }}
                        style={[
                          styles.otpBtn,
                          emailOtpSent && styles.otpBtnSent,
                        ]}
                      >
                        <Text style={styles.otpBtnText}>
                          {emailOtpSent ? "Xác nhận 8492" : "Gửi OTP"}
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  {/* Phone + SMS OTP */}
                  <View style={styles.otpRow}>
                    <View style={[commonStyles.inputWrapper, styles.flex]}>
                      <Phone size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                      <TextInput
                        value={phone}
                        onChangeText={(t) => {
                          setPhone(t);
                          setSmsOtpSent(false);
                          setSmsOtpVerified(false);
                        }}
                        keyboardType="phone-pad"
                        placeholder="Số điện thoại"
                        placeholderTextColor={RasoraColors.textMuted}
                        style={commonStyles.textInput}
                      />
                    </View>
                    {smsOtpVerified ? (
                      <StatusBadge
                        label="SMS OK"
                        icon={<CheckCircle2 size={12} color={RasoraColors.success} />}
                        tone="success"
                      />
                    ) : (
                      <Pressable
                        onPress={() => {
                          if (!smsOtpSent) setSmsOtpSent(true);
                          else setSmsOtpVerified(true);
                        }}
                        style={[styles.otpBtn, smsOtpSent && styles.otpBtnSent]}
                      >
                        <Text style={styles.otpBtnText}>
                          {smsOtpSent ? "Xác nhận 3109" : "Gửi SMS"}
                        </Text>
                      </Pressable>
                    )}
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <MapPin size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={address}
                      onChangeText={setAddress}
                      placeholder="Địa chỉ trang trại"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Lock size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      placeholder="Mật khẩu"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  <Pressable
                    disabled={!canSubmitRegister}
                    onPress={handleRegister}
                    style={[
                      commonStyles.primaryButton,
                      !canSubmitRegister && commonStyles.primaryButtonDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        commonStyles.primaryButtonText,
                        !canSubmitRegister && commonStyles.primaryButtonTextDisabled,
                      ]}
                    >
                      {canSubmitRegister
                        ? "Hoàn tất Đăng ký Customer"
                        : "Xác thực đủ OTP Email & SMS để tiếp tục"}
                    </Text>
                  </Pressable>
                </View>
              )}

              {mode === "forgotPassword" && (
                <View style={styles.registerStack}>
                  <View style={styles.subHeaderRow}>
                    <Pressable onPress={() => switchMode("login")} hitSlop={8}>
                      <ArrowLeft size={20} color={RasoraColors.brandPrimary} />
                    </Pressable>
                    <View style={styles.flex}>
                      <Text style={styles.formTitle}>Khôi phục mật khẩu</Text>
                      <Text style={commonStyles.mutedText}>
                        Nhận mã OTP qua Email để đặt lại mật khẩu
                      </Text>
                    </View>
                  </View>

                  <View style={commonStyles.inputWrapper}>
                    <Mail size={18} color={RasoraColors.textMuted} style={styles.fieldIcon} />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="Email đã đăng ký"
                      placeholderTextColor={RasoraColors.textMuted}
                      style={commonStyles.textInput}
                    />
                  </View>

                  {resetCompleted ? (
                    <View style={styles.successBanner}>
                      <CheckCircle2 size={18} color={RasoraColors.success} />
                      <Text style={styles.successBannerText}>
                        Đã đặt lại mật khẩu thành công. Bạn có thể quay lại đăng nhập.
                      </Text>
                    </View>
                  ) : !resetOtpSent ? (
                    <Pressable
                      onPress={() => setResetOtpSent(true)}
                      style={commonStyles.primaryButton}
                    >
                      <Send size={17} color={RasoraColors.textPrimary} />
                      <Text style={commonStyles.primaryButtonText}>
                        Gửi OTP qua Email (Nodemailer)
                      </Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => setResetCompleted(true)}
                      style={commonStyles.primaryButton}
                    >
                      <KeyRound size={17} color={RasoraColors.textPrimary} />
                      <Text style={commonStyles.primaryButtonText}>
                        Xác nhận OTP 6621 & Lưu mật khẩu mới
                      </Text>
                    </Pressable>
                  )}

                  <Pressable onPress={() => switchMode("login")} style={styles.centerLink}>
                    <Text style={styles.linkText}>Quay lại Đăng nhập</Text>
                  </Pressable>
                </View>
              )}
            </RasoraCard>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  otpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  otpBtn: {
    height: 48,
    paddingHorizontal: 12,
    borderRadius: RasoraRadius.md,
    backgroundColor: RasoraColors.aqua100,
    alignItems: "center",
    justifyContent: "center",
  },
  otpBtnSent: {
    backgroundColor: RasoraColors.aqua300,
  },
  otpBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  centerLink: {
    alignItems: "center",
    paddingVertical: 6,
  },
});
