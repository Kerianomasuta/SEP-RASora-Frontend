/**
 * [UI Component] Modal dành riêng cho môi trường phát triển (__DEV__) để dán Google ID Token thủ công.
 * Giúp kiểm thử trực tiếp POST /api/v1/auth/google/mobile (cả token thật từ OAuth 2.0 Playground lẫn token sai/hết hạn để test lỗi 401).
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
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  KeyRound,
  Send,
  X,
} from "lucide-react-native";
import { getApiErrorMessage } from "../services/api";
import {
  extractGoogleIdTokenProfile,
  sanitizeManualGoogleIdToken,
} from "../services/googleAuthService";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

export interface DevGoogleTokenModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmitIdToken: (sanitizedIdToken: string) => Promise<void>;
}

export function DevGoogleTokenModal({
  visible,
  onClose,
  onSubmitIdToken,
}: DevGoogleTokenModalProps) {
  const [rawToken, setRawToken] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const wasVisibleRef = useRef(false);

  useEffect(() => {
    if (visible && !wasVisibleRef.current) {
      setErrorMessage(null);
    }
    wasVisibleRef.current = visible;
  }, [visible]);

  const sanitizedToken = useMemo(
    () => sanitizeManualGoogleIdToken(rawToken),
    [rawToken],
  );

  const detectedProfile = useMemo(
    () => extractGoogleIdTokenProfile(sanitizedToken),
    [sanitizedToken],
  );

  if (!__DEV__) {
    return null;
  }

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!sanitizedToken) {
      setErrorMessage("Vui lòng dán chuỗi Google ID Token cần kiểm thử.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await onSubmitIdToken(sanitizedToken);
      setRawToken("");
      onClose();
    } catch (err) {
      setErrorMessage(
        getApiErrorMessage(
          err,
          "Xác thực Google ID Token thất bại. Vui lòng kiểm tra phản hồi từ Backend.",
        ),
      );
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
              <View style={styles.titleRow}>
                <View style={styles.devPill}>
                  <Code2 size={13} color={RasoraColors.brandPrimary} />
                  <Text style={styles.devPillText}>__DEV__</Text>
                </View>
                <Text style={styles.title}>Kiểm thử Google ID Token</Text>
              </View>
              <Pressable
                disabled={isSubmitting}
                onPress={handleClose}
                hitSlop={8}
                accessibilityLabel="Đóng hộp thoại kiểm thử Google ID Token"
              >
                <X size={20} color={RasoraColors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.guideBox}>
              <Text style={styles.guideTitle}>
                Hướng dẫn lấy id_token từ Google OAuth 2.0 Playground:
              </Text>
              <Text style={styles.guideStep}>
                1. Mở developers.google.com/oauthplayground → biểu tượng bánh
                răng (⚙) → bật &quot;Use your own OAuth credentials&quot; và
                nhập Web Client ID + Secret trùng với GOOGLE_CLIENT_ID của
                Backend.
              </Text>
              <Text style={styles.guideStep}>
                2. Nhập scope: openid email profile → Authorize APIs → Exchange
                authorization code for tokens → sao chép giá trị id_token.
              </Text>
              <Text style={styles.guideStep}>
                3. Có thể dán chuỗi bất kỳ hoặc token hết hạn để kiểm thử phản
                hồi 401 từ POST /api/v1/auth/google/mobile.
              </Text>
            </View>

            {errorMessage && (
              <View style={styles.errorBanner}>
                <AlertCircle size={18} color={RasoraColors.danger} />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            )}

            <View style={styles.labelRow}>
              <Text style={commonStyles.inputLabel}>
                Chuỗi Google ID Token (idToken)
              </Text>
              {rawToken.length > 0 && !isSubmitting && (
                <Pressable
                  onPress={() => {
                    setRawToken("");
                    setErrorMessage(null);
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.clearLink}>Xóa nhanh</Text>
                </Pressable>
              )}
            </View>

            <View style={styles.textAreaWrapper}>
              <KeyRound
                size={17}
                color={RasoraColors.textMuted}
                style={styles.fieldIcon}
              />
              <TextInput
                value={rawToken}
                onChangeText={(text) => {
                  setRawToken(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                editable={!isSubmitting}
                multiline
                numberOfLines={4}
                autoCapitalize="none"
                autoCorrect={false}
                textAlignVertical="top"
                placeholder="eyJhbGciOiJSUzI1NiIsImtpZCI6... (tự động gỡ 'Bearer ' và dấu ngoặc kép)"
                placeholderTextColor={RasoraColors.textMuted}
                style={styles.tokenTextArea}
              />
            </View>

            {detectedProfile.email && (
              <View style={styles.detectedRow}>
                <CheckCircle2 size={14} color={RasoraColors.success} />
                <Text style={styles.detectedText} numberOfLines={1}>
                  Phát hiện payload JWT:{" "}
                  <Text style={styles.detectedEmail}>
                    {detectedProfile.email}
                  </Text>
                  {detectedProfile.name ? ` (${detectedProfile.name})` : ""}
                </Text>
              </View>
            )}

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
                    Đang gửi tới /auth/google/mobile...
                  </Text>
                </>
              ) : (
                <>
                  <Send size={16} color={RasoraColors.textPrimary} />
                  <Text style={commonStyles.primaryButtonText}>
                    Gửi idToken đăng nhập Google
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
    gap: 8,
    marginBottom: 10,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  devPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: RasoraColors.brandMintSoft,
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  devPillText: {
    ...monoTextStyle(10.5, "800", RasoraColors.brandPrimary),
  },
  title: {
    fontSize: 16.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
    flexShrink: 1,
  },
  guideBox: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    padding: 12,
    gap: 5,
    marginBottom: 14,
  },
  guideTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
    marginBottom: 2,
  },
  guideStep: {
    fontSize: 11.5,
    lineHeight: 16.5,
    color: RasoraColors.textSecondary,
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
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  clearLink: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
    marginBottom: 6,
  },
  textAreaWrapper: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 104,
  },
  fieldIcon: {
    marginRight: 10,
    marginTop: 3,
  },
  tokenTextArea: {
    flex: 1,
    minHeight: 84,
    ...monoTextStyle(12, "500", RasoraColors.textPrimary),
    paddingVertical: 0,
  },
  detectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 2,
  },
  detectedText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: RasoraColors.success,
  },
  detectedEmail: {
    ...monoTextStyle(11.5, "700", RasoraColors.success),
  },
  submitBtn: {
    marginTop: 16,
  },
});
