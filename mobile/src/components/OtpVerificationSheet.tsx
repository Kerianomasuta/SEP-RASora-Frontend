/**
 * [UI Component] Bottom sheet / lớp phủ xác thực mã OTP 6 chữ số qua Email
 * Mục đích: Hỗ trợ hiển thị dạng Modal độc lập hoặc inline overlay (asOverlay) để tránh lồng Modal trên iOS/Android, tích hợp kiểm tra isValidOtpCode, đếm ngược hết hạn/gửi lại và gợi ý mã Demo khi chưa kết nối API.
 */
import React, { useEffect, useRef, useState } from "react";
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
  AlertTriangle,
  Clock,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react-native";
import { isValidOtpCode } from "@shared";
import { hasMobileRemoteApi } from "../services/api";
import { DEMO_OTP_CODE } from "../services/accountSecurityService";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";

const OTP_LENGTH = 6;
const OTP_SLOT_INDICES = [0, 1, 2, 3, 4, 5] as const;

export interface OtpVerificationSheetProps {
  visible: boolean;
  email?: string;
  purposeLabel?: string;
  asOverlay?: boolean;
  isSending: boolean;
  isVerifying: boolean;
  otpSent: boolean;
  otpExpiresIn: number;
  resendCooldown: number;
  error: string | null;
  onSendOtp: () => Promise<boolean>;
  onVerifyOtp: (otp: string) => Promise<boolean>;
  onClearError?: () => void;
  onVerified?: () => void;
  onClose: () => void;
}

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function OtpVerificationSheet({
  visible,
  email,
  purposeLabel,
  asOverlay = false,
  isSending,
  isVerifying,
  otpSent,
  otpExpiresIn,
  resendCooldown,
  error,
  onSendOtp,
  onVerifyOtp,
  onClearError,
  onVerified,
  onClose,
}: OtpVerificationSheetProps): React.JSX.Element | null {
  const [otpCode, setOtpCode] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const isDemoMode = !hasMobileRemoteApi();
  const isBusy = isSending || isVerifying;
  const activeError = localError ?? error;
  const isExpired = otpSent && otpExpiresIn === 0;
  const isSendDisabled = isBusy || resendCooldown > 0;

  useEffect(() => {
    if (!visible) {
      setOtpCode("");
      setLocalError(null);
      setIsFocused(false);
    }
  }, [visible]);

  const handleOtpChange = (rawValue: string) => {
    const digitsOnly = rawValue.replace(/[^0-9]/g, "").slice(0, OTP_LENGTH);
    setOtpCode(digitsOnly);
    if (localError) {
      setLocalError(null);
    }
    if (error) {
      onClearError?.();
    }
  };

  const handleFillDemoCode = () => {
    if (isBusy) return;
    setOtpCode(DEMO_OTP_CODE);
    setLocalError(null);
    onClearError?.();
  };

  const handleSendOtp = async () => {
    if (isSendDisabled) return;
    setLocalError(null);
    onClearError?.();
    const sent = await onSendOtp();
    if (sent) {
      inputRef.current?.focus();
    }
  };

  const handleVerify = async () => {
    if (isBusy) return;
    const normalizedOtp = otpCode.trim();
    if (!isValidOtpCode(normalizedOtp)) {
      setLocalError("Vui lòng nhập đầy đủ 6 chữ số mã OTP hợp lệ.");
      return;
    }

    setLocalError(null);
    onClearError?.();
    const verified = await onVerifyOtp(normalizedOtp);
    if (verified) {
      setOtpCode("");
      setLocalError(null);
      setIsFocused(false);
      onClose();
      onVerified?.();
    }
  };

  const resendButtonLabel =
    resendCooldown > 0
      ? `Gửi lại sau ${resendCooldown}s`
      : otpSent
        ? "Gửi lại mã OTP"
        : "Gửi mã OTP";

  const trimmedEmail = email?.trim();
  const trimmedPurpose = purposeLabel?.trim();
  const subtitleParts: string[] = [];
  if (trimmedPurpose) {
    subtitleParts.push(`Xác nhận thao tác: ${trimmedPurpose}.`);
  }
  if (trimmedEmail) {
    subtitleParts.push(`Mã OTP được gửi tới email ${trimmedEmail}.`);
  }
  const subtitleText =
    subtitleParts.length > 0
      ? subtitleParts.join(" ")
      : "Nhập mã xác thực 6 chữ số đã được gửi tới email tài khoản của bạn.";

  const sheetBody = (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.backdrop}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <View style={styles.iconBadge}>
              <MailCheck size={20} color={RasoraColors.brandPrimary} />
            </View>
            <View style={styles.headerCopy}>
              <Text style={styles.title}>Xác thực mã OTP qua Email</Text>
              <Text style={styles.subtitle}>{subtitleText}</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Đóng xác thực OTP"
            >
              <X size={20} color={RasoraColors.textPrimary} />
            </Pressable>
          </View>

          {isDemoMode && (
            <View style={styles.demoBanner}>
              <View style={styles.demoBannerHeader}>
                <Sparkles size={15} color={RasoraColors.info} />
                <Text style={styles.demoBannerTitle}>Chế độ Demo (chưa kết nối máy chủ)</Text>
              </View>
              <Text style={styles.demoBannerText}>
                Sử dụng mã OTP Demo{" "}
                <Text style={styles.demoCodeInline}>{DEMO_OTP_CODE}</Text> để mô phỏng bước xác
                thực email.
              </Text>
              <Pressable
                onPress={handleFillDemoCode}
                disabled={isBusy}
                style={({ pressed }) => [
                  styles.demoChip,
                  pressed && !isBusy && styles.demoChipPressed,
                  isBusy && styles.disabledOpacity,
                ]}
              >
                <Text style={styles.demoChipText}>Điền mã Demo {DEMO_OTP_CODE}</Text>
              </Pressable>
            </View>
          )}

          {otpSent && otpExpiresIn > 0 && (
            <View style={styles.statusRowInfo}>
              <Clock size={14} color={RasoraColors.brandPrimary} />
              <Text style={styles.statusTextInfo}>
                Mã OTP có hiệu lực trong{" "}
                <Text style={styles.countdownMono}>{formatCountdown(otpExpiresIn)}</Text>
              </Text>
            </View>
          )}

          {isExpired && (
            <View style={styles.statusRowWarning}>
              <AlertTriangle size={14} color={RasoraColors.warning} />
              <Text style={styles.statusTextWarning}>
                Mã OTP đã hết hạn. Vui lòng bấm &ldquo;Gửi lại mã OTP&rdquo; để nhận mã mới.
              </Text>
            </View>
          )}

          <Text style={[commonStyles.inputLabel, styles.otpInputLabel]}>
            Mã xác thực 6 chữ số
          </Text>
          <Pressable
            onPress={() => inputRef.current?.focus()}
            style={styles.otpSlotsContainer}
            accessibilityRole="button"
            accessibilityLabel="Vùng nhập mã OTP 6 chữ số"
          >
            {OTP_SLOT_INDICES.map((index) => {
              const digit = otpCode[index] ?? "";
              const isCurrentSlot =
                isFocused &&
                (index === otpCode.length ||
                  (otpCode.length === OTP_LENGTH && index === OTP_LENGTH - 1));
              const hasValue = digit.length > 0;
              return (
                <View
                  key={index}
                  style={[
                    styles.otpSlot,
                    hasValue && styles.otpSlotFilled,
                    isCurrentSlot && styles.otpSlotActive,
                    Boolean(activeError) && styles.otpSlotError,
                  ]}
                >
                  <Text style={styles.otpDigit}>{digit}</Text>
                </View>
              );
            })}
            <TextInput
              ref={inputRef}
              value={otpCode}
              onChangeText={handleOtpChange}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              keyboardType="number-pad"
              maxLength={OTP_LENGTH}
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              importantForAutofill="yes"
              caretHidden
              selectionColor="transparent"
              editable={!isVerifying}
              style={styles.hiddenOtpInput}
              accessibilityLabel="Nhập mã OTP 6 chữ số"
            />
          </Pressable>

          {activeError && (
            <View style={styles.errorBanner}>
              <AlertTriangle size={15} color={RasoraColors.danger} />
              <Text style={styles.errorText}>{activeError}</Text>
            </View>
          )}

          <View style={styles.resendRow}>
            <Text style={styles.resendHint}>Chưa nhận được email chứa mã?</Text>
            <Pressable
              onPress={handleSendOtp}
              disabled={isSendDisabled}
              style={({ pressed }) => [
                styles.resendBtn,
                pressed && !isSendDisabled && styles.resendBtnPressed,
                isSendDisabled && styles.resendBtnDisabled,
              ]}
            >
              {isSending ? (
                <ActivityIndicator size="small" color={RasoraColors.brandPrimary} />
              ) : (
                <RefreshCw
                  size={13}
                  color={isSendDisabled ? RasoraColors.textMuted : RasoraColors.brandPrimary}
                />
              )}
              <Text
                style={[
                  styles.resendBtnText,
                  isSendDisabled && styles.resendBtnTextDisabled,
                ]}
              >
                {resendButtonLabel}
              </Text>
            </Pressable>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={onClose}
              style={[commonStyles.outlinedButton, styles.actionFlex]}
            >
              <Text style={commonStyles.outlinedButtonText}>Hủy</Text>
            </Pressable>
            <Pressable
              onPress={handleVerify}
              disabled={isBusy}
              style={[
                commonStyles.primaryButton,
                styles.actionFlex,
                isBusy && commonStyles.primaryButtonDisabled,
              ]}
            >
              {isVerifying ? (
                <ActivityIndicator size="small" color={RasoraColors.textMuted} />
              ) : (
                <ShieldCheck
                  size={16}
                  color={isBusy ? RasoraColors.textMuted : RasoraColors.textPrimary}
                />
              )}
              <Text
                style={[
                  commonStyles.primaryButtonText,
                  isBusy && commonStyles.primaryButtonTextDisabled,
                ]}
              >
                {isVerifying ? "Đang xác thực..." : "Xác thực OTP"}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );

  if (asOverlay) {
    if (!visible) {
      return null;
    }
    return <View style={[StyleSheet.absoluteFill, styles.overlayRoot]}>{sheetBody}</View>;
  }

  if (!visible) {
    return (
      <Modal
        visible={false}
        transparent
        animationType="slide"
        onRequestClose={onClose}
      />
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {sheetBody}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    zIndex: 50,
    elevation: 50,
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(13, 48, 54, 0.48)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: RasoraColors.surfaceCard,
    borderTopLeftRadius: RasoraRadius.xl,
    borderTopRightRadius: RasoraRadius.xl,
    borderTopWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "90%",
    ...RasoraShadows.lg,
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: RasoraRadius.pill,
    backgroundColor: RasoraColors.borderSubtle,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: RasoraRadius.md,
    backgroundColor: RasoraColors.brandMintSoft,
    borderWidth: 1,
    borderColor: RasoraColors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  headerCopy: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: RasoraColors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  demoBanner: {
    backgroundColor: RasoraColors.infoSoft,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderStrong,
    padding: 12,
    gap: 6,
    marginBottom: 12,
  },
  demoBannerHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  demoBannerTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: RasoraColors.info,
    letterSpacing: 0,
  },
  demoBannerText: {
    fontSize: 12,
    lineHeight: 17,
    color: RasoraColors.textSecondary,
  },
  demoCodeInline: {
    ...monoTextStyle(12, "800", RasoraColors.textPrimary),
  },
  demoChip: {
    alignSelf: "flex-start",
    marginTop: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RasoraRadius.pill,
    backgroundColor: RasoraColors.surfaceCard,
    borderWidth: 1,
    borderColor: RasoraColors.info,
  },
  demoChipPressed: {
    backgroundColor: RasoraColors.aqua100,
  },
  demoChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.info,
    letterSpacing: 0,
  },
  disabledOpacity: {
    opacity: 0.55,
  },
  statusRowInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  statusTextInfo: {
    flex: 1,
    fontSize: 12.5,
    color: RasoraColors.textSecondary,
  },
  countdownMono: {
    ...monoTextStyle(12.5, "800", RasoraColors.brandPrimary),
  },
  statusRowWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: RasoraColors.warningSoft,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.warningBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  statusTextWarning: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: RasoraColors.warning,
  },
  otpInputLabel: {
    marginBottom: 8,
  },
  otpSlotsContainer: {
    position: "relative",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  otpSlot: {
    flex: 1,
    height: 54,
    borderRadius: RasoraRadius.md,
    borderWidth: 1.5,
    borderColor: RasoraColors.borderSubtle,
    backgroundColor: RasoraColors.aqua50,
    alignItems: "center",
    justifyContent: "center",
  },
  otpSlotFilled: {
    backgroundColor: RasoraColors.surfaceCard,
    borderColor: RasoraColors.borderStrong,
  },
  otpSlotActive: {
    borderColor: RasoraColors.aqua600,
    backgroundColor: RasoraColors.surfaceCard,
  },
  otpSlotError: {
    borderColor: RasoraColors.danger,
  },
  otpDigit: {
    ...monoTextStyle(22, "800", RasoraColors.textPrimary),
  },
  hiddenOtpInput: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.01,
    color: "transparent",
    fontSize: 16,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: RasoraColors.dangerSoft,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.dangerBorder,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "600",
    color: RasoraColors.danger,
  },
  resendRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
    marginBottom: 16,
  },
  resendHint: {
    fontSize: 12,
    color: RasoraColors.textMuted,
  },
  resendBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RasoraRadius.sm,
    backgroundColor: RasoraColors.brandMintSoft,
    borderWidth: 1,
    borderColor: RasoraColors.borderStrong,
  },
  resendBtnPressed: {
    backgroundColor: RasoraColors.aqua200,
  },
  resendBtnDisabled: {
    backgroundColor: RasoraColors.aqua50,
    borderColor: RasoraColors.borderSubtle,
  },
  resendBtnText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
    letterSpacing: 0,
  },
  resendBtnTextDisabled: {
    color: RasoraColors.textMuted,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionFlex: {
    flex: 1,
  },
});
