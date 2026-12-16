import React, { useState } from "react";
import {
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
import { Send, X } from "lucide-react-native";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

const CATEGORIES = [
  "Bố trí vị trí bể nuôi",
  "Cao độ đáy & Tự chảy",
  "Công suất lọc vi sinh",
  "Đường ống tuần hoàn",
  "Dự toán đầu tư",
];

interface FeedbackBottomSheetProps {
  visible: boolean;
  versionTag: string;
  onClose: () => void;
  onSubmit: (category: string, message: string) => void;
}

export function FeedbackBottomSheet({
  visible,
  versionTag,
  onClose,
  onSubmit,
}: FeedbackBottomSheetProps) {
  const [selectedCategory, setSelectedCategory] = useState(CATEGORIES[0]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = () => {
    const trimmed = notes.trim();
    if (!trimmed) {
      setError("Vui lòng mô tả điểm cần chỉnh sửa để Designer xử lý chính xác.");
      return;
    }
    onSubmit(selectedCategory, trimmed);
    setNotes("");
    setError(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={styles.headerRow}>
              <View style={styles.headerCopy}>
                <Text style={styles.title}>Yêu cầu chỉnh sửa Bản {versionTag}</Text>
                <Text style={styles.subtitle}>
                  Designer sẽ cập nhật bản vẽ 2D/3D và chạy lại AI Verifier
                </Text>
              </View>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <X size={20} color={RasoraColors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => {
                const active = cat === selectedCategory;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setSelectedCategory(cat)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={notes}
              onChangeText={(t) => {
                setNotes(t);
                if (error) setError(null);
              }}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              placeholder="VD: Dịch bể T-02 sang phải 1m để chừa lối đi bảo trì..."
              placeholderTextColor={RasoraColors.textMuted}
              style={[styles.notesInput, error ? styles.notesInputError : undefined]}
            />
            {error && <Text style={styles.errorText}>{error}</Text>}

            <View style={styles.actionsRow}>
              <Pressable onPress={onClose} style={[commonStyles.outlinedButton, styles.actionFlex]}>
                <Text style={commonStyles.outlinedButtonText}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                style={[commonStyles.primaryButton, styles.actionFlex]}
              >
                <Send size={16} color={RasoraColors.textPrimary} />
                <Text style={commonStyles.primaryButtonText}>Gửi phản hồi</Text>
              </Pressable>
            </View>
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
    borderTopWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "85%",
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: RasoraColors.borderSubtle,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  subtitle: {
    fontSize: 12,
    color: RasoraColors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  chip: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  chipActive: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.brandPrimary,
  },
  chipText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
  },
  chipTextActive: {
    fontWeight: "800",
  },
  notesInput: {
    minHeight: 88,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
    fontSize: 13.5,
    color: RasoraColors.textPrimary,
  },
  notesInputError: {
    borderColor: RasoraColors.danger,
  },
  errorText: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: "600",
    color: RasoraColors.danger,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  actionFlex: {
    flex: 1,
  },
});
