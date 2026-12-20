/**
 * [UI Component] Hộp thoại bảo mật & cập nhật hồ sơ tài khoản được bảo vệ bởi OTP Email
 * Mục đích: Cho phép người dùng cập nhật họ tên/số điện thoại (update-user) sau khi hoàn tất xác thực OTP qua Email.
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
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react-native";
import { isValidBackendPhone, normalizePhoneForBackend } from "@shared";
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

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AccountSecurityModal({
  visible,
  initialTab: _initialTab = "profile",
  profileName,
  profileEmail,
  profilePhone,
  authProvider: _authProvider,
  onProfileUpdated,
  onClose,
}: AccountSecurityModalProps) {
  const { showToast } = useToast();
  const otp = useOtpVerification();

  const [fullName, setFullName] = useState(profileName);
  const [phone, setPhone] = useState(profilePhone);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpSheetVisible, setOtpSheetVisible] = useState(false);

  const pendingProfileRef = useRef<ProfileUpdateResult | null>(null);
  const wasVisibleRef = useRef(false);

  const resetOtpState = otp.resetOtpState;

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      setFullName(profileName);
      setPhone(profilePhone);
      setFormError(null);
      setIsSubmitting(false);
      setOtpSheetVisible(false);
      pendingProfileRef.current = null;
    } else if (!visible && wasVisibleRef.current) {
      setOtpSheetVisible(false);
      pendingProfileRef.current = null;
      setFormError(null);
      setIsSubmitting(false);
      resetOtpState();
    }
    wasVisibleRef.current = visible;
  }, [visible, profileName, profilePhone, resetOtpState]);

  const handleClose = useCallback(() => {
    if (isSubmitting) return;
    setOtpSheetVisible(false);
    pendingProfileRef.current = null;
    onClose();
  }, [isSubmitting, onClose]);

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

  const handleSubmitProfile = useCallback(() => {
    if (isSubmitting) return;
    setFormError(null);
    const validated = validateProfileInputs();
    if (!validated) return;

    if (!otp.isVerified) {
      pendingProfileRef.current = validated;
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

  const handleOtpVerified = useCallback(() => {
    setOtpSheetVisible(false);
    const pending = pendingProfileRef.current;
    pendingProfileRef.current = null;
    if (pending) {
      void executeProfileUpdate(pending);
    }
  }, [executeProfileUpdate]);

  const handleOtpSheetClose = useCallback(() => {
    setOtpSheetVisible(false);
    pendingProfileRef.current = null;
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={handleClose} />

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
                  <Text style={styles.headerTitle}>Cập nhật hồ sơ</Text>
                  <Text style={styles.headerSubtitle}>
                    Bảo mật bằng mã OTP xác thực qua Email
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={handleClose}
                style={styles.closeBtn}
                hitSlop={8}
                accessibilityLabel="Đóng hộp thoại cập nhật hồ sơ"
              >
                <X size={18} color={RasoraColors.textMuted} />
              </Pressable>
            </View>

            <View style={commonStyles.divider} />

            <ScrollView
              contentContainerStyle={styles.body}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Bước 1: Xác thực OTP qua Email */}
              {otp.isVerified ? (
                <View style={styles.verifiedBanner}>
                  <CheckCircle2 size={18} color={RasoraColors.success} />
                  <View style={styles.bannerCopy}>
                    <View style={styles.verifiedTitleRow}>
                      <Text style={styles.verifiedTitle}>Đã xác thực OTP</Text>
                      <Text style={styles.verifiedTimer}>
                        ({formatCountdown(otp.verifiedExpiresIn)})
                      </Text>
                    </View>
                    <Text style={styles.verifiedSubtitle}>
                      Phiên xác thực đã sẵn sàng để lưu thay đổi hồ sơ của bạn.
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
                    trước khi cập nhật thông tin tài khoản.
                  </Text>
                  <Pressable
                    onPress={openOtpSheet}
                    disabled={otp.isSending || otp.isVerifying}
                    style={[
                      commonStyles.outlinedButton,
                      styles.verifyBtn,
                    ]}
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

              <View style={styles.formSection}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.stepPillSecondary}>
                    <Text style={styles.stepPillSecondaryText}>Bước 2</Text>
                  </View>
                  <Text style={styles.sectionHeading}>
                    Thông tin hồ sơ tài khoản
                  </Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={commonStyles.inputLabel}>Email đăng nhập</Text>
                  <View style={[commonStyles.inputWrapper, styles.readOnlyInput]}>
                    <Mail size={16} color={RasoraColors.textMuted} />
                    <Text style={styles.readOnlyText} numberOfLines={1}>
                      {profileEmail}
                    </Text>
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={commonStyles.inputLabel}>Họ và tên</Text>
                  <View style={commonStyles.inputWrapper}>
                    <User size={16} color={RasoraColors.brandPrimary} />
                    <TextInput
                      style={[commonStyles.textInput, styles.inputWithIcon]}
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
                  <Text style={commonStyles.inputLabel}>Số điện thoại</Text>
                  <View style={commonStyles.inputWrapper}>
                    <Phone size={16} color={RasoraColors.brandPrimary} />
                    <TextInput
                      style={[commonStyles.textInput, styles.inputWithIcon]}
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
                  <ActivityIndicator size="small" color={RasoraColors.textPrimary} />
                ) : (
                  <ShieldCheck size={17} color={RasoraColors.textPrimary} />
                )}
                <Text
                  style={[
                    commonStyles.primaryButtonText,
                    isSubmitting && commonStyles.primaryButtonTextDisabled,
                  ]}
                >
                  {isSubmitting
                    ? "Đang cập nhật hồ sơ..."
                    : otp.isVerified
                    ? "Lưu thay đổi hồ sơ"
                    : "Xác thực OTP & Lưu hồ sơ"}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>

        <OtpVerificationSheet
          visible={otpSheetVisible}
          email={profileEmail}
          purposeLabel="Cập nhật hồ sơ tài khoản"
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
    maxHeight: "90%",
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
  body: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 14,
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
  submitBtn: {
    marginTop: 4,
  },
});
