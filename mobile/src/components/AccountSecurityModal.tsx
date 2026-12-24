/**
 * [UI Component] Hộp thoại bảo mật & hồ sơ tài khoản được bảo vệ bởi OTP Email
 * Mục đích: Cung cấp 2 tab Cập nhật hồ sơ (update-user) và Đổi mật khẩu (change-password), bắt buộc xác thực OTP Email và tự động đăng xuất sau khi đổi mật khẩu thành công.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react-native";
import {
  isValidBackendPhone,
  normalizePhoneForBackend,
  validateNewPassword,
} from "@shared";
import { useAuth } from "../hooks/useAuth";
import { useOtpVerification } from "../hooks/useOtpVerification";
import { useToast } from "../hooks/useToast";
import { accountSecurityService } from "../services/accountSecurityService";
import { getApiErrorMessage } from "../services/api";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";
import { OtpVerificationSheet } from "./OtpVerificationSheet";

export type AccountSecurityTab = "profile" | "password";

export interface ProfileUpdateResult {
  fullName: string;
  phone: string;
}

export interface AccountSecurityModalProps {
  visible: boolean;
  initialTab?: AccountSecurityTab;
  profileName: string;
  profileEmail: string;
  profilePhone: string;
  authProvider: "local" | "google";
  onProfileUpdated: (updated: ProfileUpdateResult) => void;
  onClose: () => void;
}

// TODO: Gọi GET /api/v1/auth/me khi Backend bổ sung endpoint lấy hồ sơ người dùng hiện tại.

type PendingAction =
  | { type: "profile"; payload: ProfileUpdateResult }
  | {
      type: "password";
      payload: { currentPassword: string; newPassword: string };
    };

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AccountSecurityModal({
  visible,
  initialTab = "profile",
  profileName,
  profileEmail,
  profilePhone,
  authProvider,
  onProfileUpdated,
  onClose,
}: AccountSecurityModalProps) {
  const { logout } = useAuth();
  const { showToast } = useToast();
  const otp = useOtpVerification();

  const [activeTab, setActiveTab] = useState<AccountSecurityTab>(initialTab);

  // Profile tab state
  const [fullName, setFullName] = useState(profileName);
  const [phone, setPhone] = useState(profilePhone);

  // Password tab state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Shared state
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpSheetVisible, setOtpSheetVisible] = useState(false);

  const pendingActionRef = useRef<PendingAction | null>(null);
  const wasVisibleRef = useRef(false);

  const resetOtpState = otp.resetOtpState;

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      setActiveTab(initialTab);
      setFullName(profileName);
      setPhone(profilePhone);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setFormError(null);
      setIsSubmitting(false);
      setOtpSheetVisible(false);
      pendingActionRef.current = null;
    } else if (!visible && wasVisibleRef.current) {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setOtpSheetVisible(false);
      pendingActionRef.current = null;
      setFormError(null);
      setIsSubmitting(false);
      resetOtpState();
    }
    wasVisibleRef.current = visible;
  }, [visible, initialTab, profileName, profilePhone, resetOtpState]);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    setOtpSheetVisible(false);
    pendingActionRef.current = null;
    onClose();
  }, [isSubmitting, onClose]);

  const handleSelectTab = useCallback(
    (tab: AccountSecurityTab) => {
      if (isSubmitting || tab === activeTab) return;
      setActiveTab(tab);
      setFormError(null);
      pendingActionRef.current = null;
    },
    [activeTab, isSubmitting]
  );

  const openOtpSheet = useCallback(() => {
    otp.clearError();
    setOtpSheetVisible(true);
    if (!otp.otpSent && otp.resendCooldown === 0 && !otp.isSending) {
      void otp.sendOtp();
    }
  }, [otp]);

  const validateProfileInputs = useCallback((): ProfileUpdateResult | null => {
    const trimmedName = fullName.trim();
    const normalizedPhone = normalizePhoneForBackend(phone);
    const initialName = profileName.trim();
    const initialPhone = normalizePhoneForBackend(profilePhone);

    if (!trimmedName) {
      setFormError("Vui lòng nhập họ và tên.");
      return null;
    }

    if (normalizedPhone.length > 0 && !isValidBackendPhone(normalizedPhone)) {
      setFormError("Số điện thoại không hợp lệ (chỉ gồm chữ số và dấu + ở đầu).");
      return null;
    }

    if (trimmedName === initialName && normalizedPhone === initialPhone) {
      setFormError("Bạn chưa thay đổi thông tin hồ sơ nào.");
      return null;
    }

    return { fullName: trimmedName, phone: normalizedPhone };
  }, [fullName, phone, profileName, profilePhone]);

  const validatePasswordInputs = useCallback((): {
    currentPassword: string;
    newPassword: string;
  } | null => {
    if (!currentPassword) {
      setFormError("Vui lòng nhập mật khẩu hiện tại.");
      return null;
    }

    const passwordRuleError = validateNewPassword(newPassword);
    if (passwordRuleError) {
      setFormError(passwordRuleError);
      return null;
    }

    if (newPassword === currentPassword) {
      setFormError("Mật khẩu mới phải khác mật khẩu hiện tại.");
      return null;
    }

    if (newPassword !== confirmPassword) {
      setFormError("Xác nhận mật khẩu mới không khớp.");
      return null;
    }

    return { currentPassword, newPassword };
  }, [confirmPassword, currentPassword, newPassword]);

  const executeProfileUpdate = useCallback(
    async (payload: ProfileUpdateResult) => {
      setFormError(null);
      setIsSubmitting(true);
      try {
        await accountSecurityService.updateCurrentUser({
          full_name: payload.fullName,
          phone: payload.phone,
        });
        otp.consumeVerification();
        onProfileUpdated(payload);
        showToast("Cập nhật hồ sơ tài khoản thành công.");
        onClose();
      } catch (err) {
        setFormError(getApiErrorMessage(err));
      } finally {
        setIsSubmitting(false);
      }
    },
    [onClose, onProfileUpdated, otp, showToast]
  );

  const executeChangePassword = useCallback(
    async (payload: { currentPassword: string; newPassword: string }) => {
      setFormError(null);
      setIsSubmitting(true);
      try {
        await accountSecurityService.changeCurrentPassword(payload);
        otp.consumeVerification();
        onClose();
        showToast(
          "Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới."
        );
        await Promise.resolve(logout());
      } catch (err) {
        setFormError(getApiErrorMessage(err));
      } finally {
        setIsSubmitting(false);
      }
    },
    [logout, onClose, otp, showToast]
  );

  const handleSubmitProfile = useCallback(() => {
    if (isSubmitting) return;
    setFormError(null);
    const validated = validateProfileInputs();
    if (!validated) return;

    if (!otp.isVerified) {
      pendingActionRef.current = { type: "profile", payload: validated };
      openOtpSheet();
      return;
    }

    void executeProfileUpdate(validated);
  }, [
    executeProfileUpdate,
    isSubmitting,
    openOtpSheet,
    otp.isVerified,
    validateProfileInputs,
  ]);

  const handleSubmitPassword = useCallback(() => {
    if (isSubmitting || authProvider === "google") return;
    setFormError(null);
    const validated = validatePasswordInputs();
    if (!validated) return;

    if (!otp.isVerified) {
      pendingActionRef.current = { type: "password", payload: validated };
      openOtpSheet();
      return;
    }

    void executeChangePassword(validated);
  }, [
    authProvider,
    executeChangePassword,
    isSubmitting,
    openOtpSheet,
    otp.isVerified,
    validatePasswordInputs,
  ]);

  const handleOtpVerified = useCallback(() => {
    setOtpSheetVisible(false);
    const pending = pendingActionRef.current;
    pendingActionRef.current = null;
    if (!pending) return;

    if (pending.type === "profile") {
      void executeProfileUpdate(pending.payload);
    } else {
      void executeChangePassword(pending.payload);
    }
  }, [executeChangePassword, executeProfileUpdate]);

  const handleOtpSheetClose = useCallback(() => {
    setOtpSheetVisible(false);
    pendingActionRef.current = null;
  }, []);

  const isGooglePasswordBlocked =
    activeTab === "password" && authProvider === "google";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={[StyleSheet.absoluteFill, styles.backdrop]}
          onPress={handleClose}
        />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardAvoider}
        >
          <View style={styles.sheet}>
            <View style={styles.grabber} />

            <View style={styles.header}>
              <View style={styles.headerTitleWrap}>
                <View style={styles.headerIcon}>
                  <ShieldCheck size={18} color={RasoraColors.brandPrimary} />
                </View>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.headerTitle}>
                    Bảo mật & Hồ sơ tài khoản
                  </Text>
                  <Text style={styles.headerSubtitle}>
                    Mọi thay đổi nhạy cảm đều yêu cầu xác thực OTP Email
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                style={styles.closeBtn}
                hitSlop={8}
                accessibilityLabel="Đóng hộp thoại bảo mật tài khoản"
              >
                <X size={18} color={RasoraColors.textMuted} />
              </Pressable>
            </View>

            {/* Tab switcher */}
            <View style={styles.tabBarWrap}>
              <View style={styles.tabBar}>
                <Pressable
                  onPress={() => handleSelectTab("profile")}
                  style={[
                    styles.tabItem,
                    activeTab === "profile" && styles.tabItemActive,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === "profile" }}
                >
                  <User
                    size={15}
                    color={
                      activeTab === "profile"
                        ? RasoraColors.textPrimary
                        : RasoraColors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === "profile" && styles.tabTextActive,
                    ]}
                  >
                    Cập nhật hồ sơ
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSelectTab("password")}
                  style={[
                    styles.tabItem,
                    activeTab === "password" && styles.tabItemActive,
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activeTab === "password" }}
                >
                  <KeyRound
                    size={15}
                    color={
                      activeTab === "password"
                        ? RasoraColors.textPrimary
                        : RasoraColors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === "password" && styles.tabTextActive,
                    ]}
                  >
                    Đổi mật khẩu
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={commonStyles.divider} />

            <ScrollView
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {isGooglePasswordBlocked ? (
                <View style={styles.googleNoticeCard}>
                  <View style={styles.googleNoticeIcon}>
                    <Info size={20} color={RasoraColors.info} />
                  </View>
                  <View style={styles.googleNoticeCopy}>
                    <Text style={styles.googleNoticeTitle}>
                      Tài khoản đăng nhập bằng Google OAuth2
                    </Text>
                    <Text style={styles.googleNoticeDesc}>
                      Tài khoản{" "}
                      <Text style={styles.emailHighlight}>{profileEmail}</Text>{" "}
                      sử dụng xác thực Google nên không có mật khẩu nội bộ tại
                      RASora. Để đổi mật khẩu hoặc bảo mật 2 lớp, vui lòng quản
                      lý trực tiếp trong cài đặt Tài khoản Google của bạn.
                    </Text>
                  </View>
                </View>
              ) : (
                <>
                  {/* Bước 1: Xác thực OTP qua Email */}
                  {otp.isVerified ? (
                    <View style={styles.verifiedBanner}>
                      <CheckCircle2 size={18} color={RasoraColors.success} />
                      <View style={styles.bannerCopy}>
                        <View style={styles.verifiedTitleRow}>
                          <Text style={styles.verifiedTitle}>
                            Đã xác thực OTP
                          </Text>
                          <Text style={styles.verifiedTimer}>
                            ({formatCountdown(otp.verifiedExpiresIn)})
                          </Text>
                        </View>
                        <Text style={styles.verifiedSubtitle}>
                          {activeTab === "password"
                            ? "Phiên xác thực đã sẵn sàng để đổi mật khẩu tài khoản."
                            : "Phiên xác thực đã sẵn sàng để lưu thay đổi hồ sơ của bạn."}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.otpPromptCard}>
                      <View style={styles.otpPromptHeader}>
                        <View style={styles.stepPill}>
                          <Text style={styles.stepPillText}>Bước 1</Text>
                        </View>
                        <Text style={styles.otpPromptTitle}>
                          Xác thực OTP qua Email
                        </Text>
                      </View>
                      <Text style={styles.otpPromptDesc}>
                        Hệ thống yêu cầu xác thực mã OTP gửi về{" "}
                        <Text style={styles.emailHighlight}>{profileEmail}</Text>{" "}
                        {activeTab === "password"
                          ? "trước khi đổi mật khẩu."
                          : "trước khi cập nhật thông tin tài khoản."}
                      </Text>
                      <Pressable
                        onPress={openOtpSheet}
                        disabled={otp.isSending || otp.isVerifying}
                        style={[commonStyles.outlinedButton, styles.verifyBtn]}
                      >
                        <Mail size={16} color={RasoraColors.brandPrimary} />
                        <Text style={commonStyles.outlinedButtonText}>
                          {otp.otpSent
                            ? "Nhập mã OTP xác thực"
                            : "Xác thực OTP qua Email"}
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {formError ? (
                    <View style={styles.errorBanner}>
                      <AlertCircle size={16} color={RasoraColors.danger} />
                      <Text style={styles.errorText}>{formError}</Text>
                    </View>
                  ) : null}

                  {activeTab === "profile" ? (
                    <>
                      <View style={styles.formSection}>
                        <View style={styles.sectionHeaderRow}>
                          <View style={styles.stepPillSecondary}>
                            <Text style={styles.stepPillSecondaryText}>
                              Bước 2
                            </Text>
                          </View>
                          <Text style={styles.sectionHeading}>
                            Thông tin hồ sơ tài khoản
                          </Text>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>
                            Email đăng nhập
                          </Text>
                          <View
                            style={[
                              commonStyles.inputWrapper,
                              styles.readOnlyInput,
                            ]}
                          >
                            <Mail size={16} color={RasoraColors.textMuted} />
                            <Text
                              style={styles.readOnlyText}
                              numberOfLines={1}
                            >
                              {profileEmail}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>Họ và tên</Text>
                          <View style={commonStyles.inputWrapper}>
                            <User
                              size={16}
                              color={RasoraColors.brandPrimary}
                            />
                            <TextInput
                              style={[
                                commonStyles.textInput,
                                styles.inputWithIcon,
                              ]}
                              value={fullName}
                              onChangeText={(value) => {
                                setFullName(value);
                                if (formError) setFormError(null);
                              }}
                              placeholder="Nhập họ và tên của bạn"
                              placeholderTextColor={RasoraColors.textMuted}
                              autoCapitalize="words"
                              editable={!isSubmitting}
                              returnKeyType="next"
                            />
                          </View>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>
                            Số điện thoại
                          </Text>
                          <View style={commonStyles.inputWrapper}>
                            <Phone
                              size={16}
                              color={RasoraColors.brandPrimary}
                            />
                            <TextInput
                              style={[
                                commonStyles.textInput,
                                styles.inputWithIcon,
                              ]}
                              value={phone}
                              onChangeText={(value) => {
                                setPhone(value);
                                if (formError) setFormError(null);
                              }}
                              placeholder="Ví dụ: +84901234567 hoặc 0901234567"
                              placeholderTextColor={RasoraColors.textMuted}
                              keyboardType="phone-pad"
                              editable={!isSubmitting}
                              returnKeyType="done"
                            />
                          </View>
                        </View>
                      </View>

                      <Pressable
                        onPress={handleSubmitProfile}
                        disabled={isSubmitting}
                        style={[
                          commonStyles.primaryButton,
                          isSubmitting && commonStyles.primaryButtonDisabled,
                          styles.submitBtn,
                        ]}
                      >
                        {isSubmitting ? (
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.textPrimary}
                          />
                        ) : (
                          <ShieldCheck
                            size={17}
                            color={RasoraColors.textPrimary}
                          />
                        )}
                        <Text
                          style={[
                            commonStyles.primaryButtonText,
                            isSubmitting &&
                              commonStyles.primaryButtonTextDisabled,
                          ]}
                        >
                          {isSubmitting
                            ? "Đang cập nhật hồ sơ..."
                            : otp.isVerified
                            ? "Lưu thay đổi hồ sơ"
                            : "Xác thực OTP & Lưu hồ sơ"}
                        </Text>
                      </Pressable>
                    </>
                  ) : (
                    <>
                      <View style={styles.formSection}>
                        <View style={styles.sectionHeaderRow}>
                          <View style={styles.stepPillSecondary}>
                            <Text style={styles.stepPillSecondaryText}>
                              Bước 2
                            </Text>
                          </View>
                          <Text style={styles.sectionHeading}>
                            Thiết lập mật khẩu mới
                          </Text>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>
                            Mật khẩu hiện tại
                          </Text>
                          <View style={commonStyles.inputWrapper}>
                            <Lock
                              size={16}
                              color={RasoraColors.brandPrimary}
                            />
                            <TextInput
                              style={[
                                commonStyles.textInput,
                                styles.inputWithIcon,
                              ]}
                              value={currentPassword}
                              onChangeText={(value) => {
                                setCurrentPassword(value);
                                if (formError) setFormError(null);
                              }}
                              placeholder="Nhập mật khẩu hiện tại"
                              placeholderTextColor={RasoraColors.textMuted}
                              secureTextEntry={!showCurrentPassword}
                              autoCapitalize="none"
                              autoCorrect={false}
                              editable={!isSubmitting}
                              returnKeyType="next"
                            />
                            <Pressable
                              onPress={() =>
                                setShowCurrentPassword((prev) => !prev)
                              }
                              hitSlop={8}
                              accessibilityLabel={
                                showCurrentPassword
                                  ? "Ẩn mật khẩu hiện tại"
                                  : "Hiện mật khẩu hiện tại"
                              }
                            >
                              {showCurrentPassword ? (
                                <EyeOff
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              ) : (
                                <Eye
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              )}
                            </Pressable>
                          </View>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>
                            Mật khẩu mới
                          </Text>
                          <View style={commonStyles.inputWrapper}>
                            <KeyRound
                              size={16}
                              color={RasoraColors.brandPrimary}
                            />
                            <TextInput
                              style={[
                                commonStyles.textInput,
                                styles.inputWithIcon,
                              ]}
                              value={newPassword}
                              onChangeText={(value) => {
                                setNewPassword(value);
                                if (formError) setFormError(null);
                              }}
                              placeholder="Nhập mật khẩu mới"
                              placeholderTextColor={RasoraColors.textMuted}
                              secureTextEntry={!showNewPassword}
                              autoCapitalize="none"
                              autoCorrect={false}
                              editable={!isSubmitting}
                              returnKeyType="next"
                            />
                            <Pressable
                              onPress={() =>
                                setShowNewPassword((prev) => !prev)
                              }
                              hitSlop={8}
                              accessibilityLabel={
                                showNewPassword
                                  ? "Ẩn mật khẩu mới"
                                  : "Hiện mật khẩu mới"
                              }
                            >
                              {showNewPassword ? (
                                <EyeOff
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              ) : (
                                <Eye
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              )}
                            </Pressable>
                          </View>
                          <Text style={styles.fieldHint}>
                            Từ 8 ký tự đến tối đa 72 byte UTF-8 và phải khác mật
                            khẩu hiện tại.
                          </Text>
                        </View>

                        <View style={styles.fieldGroup}>
                          <Text style={commonStyles.inputLabel}>
                            Xác nhận mật khẩu mới
                          </Text>
                          <View style={commonStyles.inputWrapper}>
                            <KeyRound
                              size={16}
                              color={RasoraColors.brandPrimary}
                            />
                            <TextInput
                              style={[
                                commonStyles.textInput,
                                styles.inputWithIcon,
                              ]}
                              value={confirmPassword}
                              onChangeText={(value) => {
                                setConfirmPassword(value);
                                if (formError) setFormError(null);
                              }}
                              placeholder="Nhập lại mật khẩu mới"
                              placeholderTextColor={RasoraColors.textMuted}
                              secureTextEntry={!showConfirmPassword}
                              autoCapitalize="none"
                              autoCorrect={false}
                              editable={!isSubmitting}
                              returnKeyType="done"
                            />
                            <Pressable
                              onPress={() =>
                                setShowConfirmPassword((prev) => !prev)
                              }
                              hitSlop={8}
                              accessibilityLabel={
                                showConfirmPassword
                                  ? "Ẩn xác nhận mật khẩu mới"
                                  : "Hiện xác nhận mật khẩu mới"
                              }
                            >
                              {showConfirmPassword ? (
                                <EyeOff
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              ) : (
                                <Eye
                                  size={18}
                                  color={RasoraColors.textMuted}
                                />
                              )}
                            </Pressable>
                          </View>
                        </View>

                        <View style={styles.reloginHintBox}>
                          <Info size={15} color={RasoraColors.warning} />
                          <Text style={styles.reloginHintText}>
                            Sau khi đổi mật khẩu thành công, hệ thống sẽ thu hồi
                            toàn bộ phiên đăng nhập cũ và yêu cầu đăng nhập lại.
                          </Text>
                        </View>
                      </View>

                      <Pressable
                        onPress={handleSubmitPassword}
                        disabled={isSubmitting}
                        style={[
                          commonStyles.primaryButton,
                          isSubmitting && commonStyles.primaryButtonDisabled,
                          styles.submitBtn,
                        ]}
                      >
                        {isSubmitting ? (
                          <ActivityIndicator
                            size="small"
                            color={RasoraColors.textPrimary}
                          />
                        ) : (
                          <KeyRound
                            size={17}
                            color={RasoraColors.textPrimary}
                          />
                        )}
                        <Text
                          style={[
                            commonStyles.primaryButtonText,
                            isSubmitting &&
                              commonStyles.primaryButtonTextDisabled,
                          ]}
                        >
                          {isSubmitting
                            ? "Đang đổi mật khẩu..."
                            : otp.isVerified
                            ? "Xác nhận đổi mật khẩu"
                            : "Xác thực OTP & Đổi mật khẩu"}
                        </Text>
                      </Pressable>
                    </>
                  )}
                </>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>

        <OtpVerificationSheet
          visible={otpSheetVisible}
          email={profileEmail}
          purposeLabel={
            activeTab === "password"
              ? "Đổi mật khẩu tài khoản"
              : "Cập nhật hồ sơ tài khoản"
          }
          asOverlay={true}
          isSending={otp.isSending}
          isVerifying={otp.isVerifying}
          otpSent={otp.otpSent}
          otpExpiresIn={otp.otpExpiresIn}
          resendCooldown={otp.resendCooldown}
          error={otp.error}
          onSendOtp={otp.sendOtp}
          onVerifyOtp={otp.verifyOtp}
          onClearError={otp.clearError}
          onVerified={handleOtpVerified}
          onClose={handleOtpSheetClose}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    backgroundColor: "rgba(13, 48, 54, 0.48)",
  },
  keyboardAvoider: {
    maxHeight: "92%",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: RasoraColors.surfaceCard,
    borderTopLeftRadius: RasoraRadius.xl,
    borderTopRightRadius: RasoraRadius.xl,
    paddingBottom: Platform.OS === "ios" ? 28 : 18,
    maxHeight: "100%",
    ...RasoraShadows.lg,
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: RasoraColors.borderStrong,
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 12,
  },
  headerTitleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: RasoraColors.brandMintSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTextWrap: {
    flex: 1,
    gap: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  headerSubtitle: {
    fontSize: 12,
    color: RasoraColors.textMuted,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: RasoraColors.aqua50,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  tabBarWrap: {
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: RasoraColors.aqua50,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    borderRadius: RasoraRadius.md,
    padding: 4,
    gap: 4,
  },
  tabItem: {
    flex: 1,
    minHeight: 38,
    borderRadius: RasoraRadius.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  tabItemActive: {
    backgroundColor: RasoraColors.aqua300,
    ...RasoraShadows.sm,
  },
  tabText: {
    fontSize: 13,
    fontWeight: "700",
    color: RasoraColors.textMuted,
    letterSpacing: 0,
  },
  tabTextActive: {
    color: RasoraColors.textPrimary,
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 14,
  },
  googleNoticeCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    backgroundColor: RasoraColors.infoSoft,
    borderWidth: 1,
    borderColor: RasoraColors.borderStrong,
    borderRadius: RasoraRadius.md,
    padding: 14,
  },
  googleNoticeIcon: {
    marginTop: 2,
  },
  googleNoticeCopy: {
    flex: 1,
    gap: 4,
  },
  googleNoticeTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  googleNoticeDesc: {
    fontSize: 12.5,
    lineHeight: 18.5,
    color: RasoraColors.textSecondary,
  },
  verifiedBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: RasoraColors.successSoft,
    borderWidth: 1,
    borderColor: RasoraColors.successBorder,
    borderRadius: RasoraRadius.md,
    padding: 12,
  },
  bannerCopy: {
    flex: 1,
    gap: 2,
  },
  verifiedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flexWrap: "wrap",
  },
  verifiedTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.success,
    letterSpacing: 0,
  },
  verifiedTimer: {
    ...monoTextStyle(12.5, "700", RasoraColors.success),
  },
  verifiedSubtitle: {
    fontSize: 12,
    lineHeight: 17,
    color: RasoraColors.textSecondary,
  },
  otpPromptCard: {
    backgroundColor: RasoraColors.aqua50,
    borderWidth: 1,
    borderColor: RasoraColors.borderStrong,
    borderRadius: RasoraRadius.md,
    padding: 12,
    gap: 8,
  },
  otpPromptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepPill: {
    backgroundColor: RasoraColors.aqua300,
    borderRadius: RasoraRadius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stepPillText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  otpPromptTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  otpPromptDesc: {
    fontSize: 12,
    lineHeight: 17.5,
    color: RasoraColors.textMuted,
  },
  emailHighlight: {
    fontWeight: "700",
    color: RasoraColors.textSecondary,
  },
  verifyBtn: {
    minHeight: 42,
    paddingVertical: 9,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: RasoraColors.dangerSoft,
    borderWidth: 1,
    borderColor: RasoraColors.dangerBorder,
    borderRadius: RasoraRadius.md,
    padding: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: RasoraColors.danger,
    fontWeight: "500",
  },
  formSection: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepPillSecondary: {
    backgroundColor: RasoraColors.brandMintSoft,
    borderRadius: RasoraRadius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stepPillSecondaryText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
  },
  sectionHeading: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  fieldGroup: {
    gap: 0,
  },
  readOnlyInput: {
    backgroundColor: RasoraColors.brandMintSoft,
    borderColor: RasoraColors.borderSubtle,
    gap: 8,
  },
  readOnlyText: {
    flex: 1,
    fontSize: 13.5,
    color: RasoraColors.textMuted,
    fontWeight: "500",
  },
  inputWithIcon: {
    marginLeft: 8,
  },
  fieldHint: {
    fontSize: 11.5,
    lineHeight: 16,
    color: RasoraColors.textMuted,
    marginTop: 5,
  },
  reloginHintBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: RasoraColors.warningSoft,
    borderWidth: 1,
    borderColor: RasoraColors.warningBorder,
    borderRadius: RasoraRadius.md,
    padding: 10,
  },
  reloginHintText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: RasoraColors.warning,
  },
  submitBtn: {
    marginTop: 4,
  },
});
