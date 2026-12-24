/**
 * [UI Component] Modal đặt lại mật khẩu mới từ deep link rasora://reset-password?uuid=... hoặc dán thủ công URL/UUID v4.
 * Hỗ trợ trích xuất UUID v4, kiểm tra mật khẩu mới qua @rasora/shared và gọi authService.resetPassword.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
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
import * as Linking from "expo-linking";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Sparkles,
  X,
} from "lucide-react-native";
import {
  isValidUuidV4,
  MIN_PASSWORD_CHARS,
  validateNewPassword,
} from "@shared";
import {
  ApiError,
  getApiErrorMessage,
  hasMobileRemoteApi,
} from "../services/api";
import { authService } from "../services/authService";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

export const DEMO_RESET_UUID = "550e8400-e29b-41d4-a716-446655440000";

const UUID_PARAM_REGEX = /[?&]uuid=([^&#\s]+)/i;
const EMBEDDED_UUID_V4_REGEX =
  /([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/i;

function readUuidQueryParam(
  queryParams: Record<string, string | string[] | undefined> | null | undefined,
): string {
  const raw = queryParams?.uuid;
  if (typeof raw === "string") {
    return raw.trim();
  }
  if (Array.isArray(raw) && typeof raw[0] === "string") {
    return raw[0].trim();
  }
  return "";
}

function safeDecodeURIComponent(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function extractResetUuidFromInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  if (isValidUuidV4(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = Linking.parse(trimmed);
    const paramUuid = readUuidQueryParam(parsed.queryParams);
    if (paramUuid) {
      return paramUuid;
    }
  } catch {
    // Fallback to regex parsing below when input is not a standard URL
  }

  const queryMatch = trimmed.match(UUID_PARAM_REGEX);
  if (queryMatch?.[1]) {
    return safeDecodeURIComponent(queryMatch[1]).trim();
  }

  const embeddedMatch = trimmed.match(EMBEDDED_UUID_V4_REGEX);
  if (embeddedMatch?.[1]) {
    return embeddedMatch[1];
  }

  return trimmed;
}

export function parseResetPasswordDeepLink(url: string): {
  matched: boolean;
  uuid: string;
} {
  if (!url || !url.trim()) {
    return { matched: false, uuid: "" };
  }

  try {
    const parsed = Linking.parse(url.trim());
    const normalizedRoute = [parsed.hostname, parsed.path]
      .filter(Boolean)
      .join("/")
      .replace(/^\/+|\/+$/g, "")
      .toLowerCase();

    const isResetRoute =
      normalizedRoute === "reset-password" ||
      normalizedRoute.endsWith("/reset-password");
    if (!isResetRoute) {
      return { matched: false, uuid: "" };
    }

    let uuid = readUuidQueryParam(parsed.queryParams);
    if (!uuid) {
      const match = url.match(UUID_PARAM_REGEX);
      if (match?.[1]) {
        uuid = safeDecodeURIComponent(match[1]).trim();
      }
    }

    return { matched: true, uuid };
  } catch {
    return { matched: false, uuid: "" };
  }
}

export interface ResetPasswordModalProps {
  visible: boolean;
  initialUuid?: string;
  emailHint?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function ResetPasswordModal({
  visible,
  initialUuid = "",
  emailHint,
  onClose,
  onSuccess,
}: ResetPasswordModalProps) {
  const [tokenInput, setTokenInput] = useState(initialUuid);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [obscureNewPassword, setObscureNewPassword] = useState(true);
  const [obscureConfirmPassword, setObscureConfirmPassword] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const wasVisibleRef = useRef(false);

  useEffect(() => {
    const cleanedInitial = initialUuid.trim();
    if (visible && !wasVisibleRef.current) {
      setTokenInput(cleanedInitial);
      setNewPassword("");
      setConfirmPassword("");
      setObscureNewPassword(true);
      setObscureConfirmPassword(true);
      setErrorMessage(null);
    } else if (visible && cleanedInitial) {
      setTokenInput(cleanedInitial);
      setErrorMessage(null);
    }
    wasVisibleRef.current = visible;
  }, [visible, initialUuid]);

  const resolvedUuid = useMemo(
    () => extractResetUuidFromInput(tokenInput),
    [tokenInput],
  );
  const hasValidUuid = isValidUuidV4(resolvedUuid);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (!resolvedUuid) {
      setErrorMessage(
        "Vui lòng dán liên kết đặt lại mật khẩu hoặc mã UUID v4 từ email.",
      );
      return;
    }
    if (!isValidUuidV4(resolvedUuid)) {
      setErrorMessage(
        "Liên kết hoặc mã UUID không đúng định dạng UUID v4. Vui lòng kiểm tra lại email.",
      );
      return;
    }

    const passwordError = validateNewPassword(newPassword);
    if (passwordError) {
      setErrorMessage(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp với mật khẩu mới.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await authService.resetPassword(resolvedUuid, newPassword);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setErrorMessage(
          "Tài khoản này đăng nhập bằng Google nên không dùng mật khẩu nội bộ (Lỗi 403). Vui lòng đăng nhập bằng Google.",
        );
      } else {
        setErrorMessage(
          getApiErrorMessage(
            err,
            "Không thể đặt lại mật khẩu. Vui lòng kiểm tra lại liên kết và thử lại.",
          ),
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.headerRow}>
              <Text style={styles.title}>Đặt lại mật khẩu mới</Text>
              <Pressable
                disabled={isSubmitting}
                onPress={handleClose}
                hitSlop={8}
                accessibilityLabel="Đóng"
              >
                <X size={20} color={RasoraColors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.descriptionWrap}>
              {emailHint?.trim() ? (
                <Text style={styles.emailHintText}>
                  Tài khoản:{" "}
                  <Text style={styles.emailHintValue}>{emailHint.trim()}</Text>
                </Text>
              ) : null}
              <Text style={commonStyles.mutedText}>
                Dán toàn bộ liên kết hoặc mã UUID v4 từ email và nhập mật khẩu
                mới.
              </Text>
            </View>

            {!hasMobileRemoteApi() && (
              <Pressable
                disabled={isSubmitting}
                onPress={() => {
                  setTokenInput(`rasora://reset-password?uuid=${DEMO_RESET_UUID}`);
                  setErrorMessage(null);
                }}
                style={styles.demoBanner}
              >
                <Sparkles size={15} color={RasoraColors.brandPrimary} />
                <Text style={styles.demoBannerText}>
                  Chế độ Demo: Điền nhanh liên kết mẫu rasora://reset-password
                </Text>
              </Pressable>
            )}

            {errorMessage && (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={RasoraColors.danger} />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            )}

            <Text style={commonStyles.inputLabel}>
              Liên kết hoặc mã UUID từ email
            </Text>
            <View style={commonStyles.inputWrapper}>
              <KeyRound
                size={18}
                color={RasoraColors.textMuted}
                style={styles.fieldIcon}
              />
              <TextInput
                value={tokenInput}
                onChangeText={setTokenInput}
                editable={!isSubmitting}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="rasora://reset-password?uuid=... hoặc UUID v4"
                placeholderTextColor={RasoraColors.textMuted}
                style={commonStyles.textInput}
              />
              {tokenInput.length > 0 && !isSubmitting && (
                <Pressable onPress={() => setTokenInput("")} hitSlop={8}>
                  <X size={16} color={RasoraColors.textMuted} />
                </Pressable>
              )}
            </View>

            {tokenInput.trim().length > 0 && hasValidUuid && (
              <View style={styles.uuidValidRow}>
                <CheckCircle2 size={14} color={RasoraColors.success} />
                <Text style={styles.uuidValidText} numberOfLines={1}>
                  Đã nhận diện UUID hợp lệ:{" "}
                  <Text style={styles.uuidValidCode}>{resolvedUuid}</Text>
                </Text>
              </View>
            )}

            <Text style={[commonStyles.inputLabel, styles.fieldGap]}>
              Mật khẩu mới
            </Text>
            <View style={commonStyles.inputWrapper}>
              <Lock
                size={18}
                color={RasoraColors.textMuted}
                style={styles.fieldIcon}
              />
              <TextInput
                value={newPassword}
                onChangeText={setNewPassword}
                editable={!isSubmitting}
                secureTextEntry={obscureNewPassword}
                autoCapitalize="none"
                placeholder={`Tối thiểu ${MIN_PASSWORD_CHARS} ký tự`}
                placeholderTextColor={RasoraColors.textMuted}
                style={commonStyles.textInput}
              />
              <Pressable
                disabled={isSubmitting}
                onPress={() => setObscureNewPassword((v) => !v)}
                hitSlop={8}
              >
                {obscureNewPassword ? (
                  <Eye size={18} color={RasoraColors.textMuted} />
                ) : (
                  <EyeOff size={18} color={RasoraColors.textMuted} />
                )}
              </Pressable>
            </View>

            <Text style={[commonStyles.inputLabel, styles.fieldGap]}>
              Xác nhận mật khẩu mới
            </Text>
            <View style={commonStyles.inputWrapper}>
              <Lock
                size={18}
                color={RasoraColors.textMuted}
                style={styles.fieldIcon}
              />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                editable={!isSubmitting}
                secureTextEntry={obscureConfirmPassword}
                autoCapitalize="none"
                onSubmitEditing={handleSubmit}
                placeholder="Nhập lại mật khẩu mới"
                placeholderTextColor={RasoraColors.textMuted}
                style={commonStyles.textInput}
              />
              <Pressable
                disabled={isSubmitting}
                onPress={() => setObscureConfirmPassword((v) => !v)}
                hitSlop={8}
              >
                {obscureConfirmPassword ? (
                  <Eye size={18} color={RasoraColors.textMuted} />
                ) : (
                  <EyeOff size={18} color={RasoraColors.textMuted} />
                )}
              </Pressable>
            </View>

            <Pressable
              disabled={isSubmitting}
              onPress={handleSubmit}
              style={[
                commonStyles.primaryButton,
                isSubmitting && commonStyles.primaryButtonDisabled,
                styles.submitBtn,
              ]}
            >
              {isSubmitting ? (
                <>
                  <ActivityIndicator
                    size="small"
                    color={RasoraColors.textPrimary}
                  />
                  <Text style={commonStyles.primaryButtonText}>
                    Đang cập nhật mật khẩu...
                  </Text>
                </>
              ) : (
                <>
                  <KeyRound size={17} color={RasoraColors.textPrimary} />
                  <Text style={commonStyles.primaryButtonText}>
                    Xác nhận đặt lại mật khẩu
                  </Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(13, 48, 54, 0.42)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: RasoraColors.surfaceCard,
    borderTopLeftRadius: RasoraRadius.xl,
    borderTopRightRadius: RasoraRadius.xl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "90%",
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: RasoraColors.borderSubtle,
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    fontSize: 17,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  descriptionWrap: {
    gap: 4,
    marginBottom: 14,
  },
  emailHintText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: RasoraColors.textSecondary,
  },
  emailHintValue: {
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
  },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(221, 242, 243, 0.75)",
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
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
    marginBottom: 12,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "600",
    color: RasoraColors.danger,
  },
  fieldIcon: {
    marginRight: 10,
  },
  fieldGap: {
    marginTop: 12,
  },
  uuidValidRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 6,
    paddingHorizontal: 2,
  },
  uuidValidText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: RasoraColors.success,
  },
  uuidValidCode: {
    ...monoTextStyle(11, "700", RasoraColors.success),
  },
  submitBtn: {
    marginTop: 18,
  },
});
