import React, { useEffect, useState } from "react";
import {
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Check, CheckCircle2, FileText, X } from "lucide-react-native";
import type { ReleasedVersion } from "../models";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

interface PolicyApprovalModalProps {
  visible: boolean;
  release: ReleasedVersion;
  biomassKg: number;
  onClose: () => void;
  onConfirmApprove: () => void;
}

export function PolicyApprovalModal({
  visible,
  release,
  biomassKg,
  onClose,
  onConfirmApprove,
}: PolicyApprovalModalProps) {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    if (visible) {
      setHasScrolledToBottom(false);
      setAccepted(false);
    }
  }, [visible]);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (
      contentSize.height <= layoutMeasurement.height + 4 ||
      layoutMeasurement.height + contentOffset.y >= contentSize.height - 14
    ) {
      if (!hasScrolledToBottom) setHasScrolledToBottom(true);
    }
  };

  const handleConfirm = () => {
    if (!accepted) return;
    onClose();
    onConfirmApprove();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.dialog}>
          <View style={styles.headerRow}>
            <FileText size={20} color={RasoraColors.brandPrimary} />
            <Text style={styles.title}>
              Điều khoản & Nghiệm thu Bản {release.versionTag}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={RasoraColors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.scrollBox}>
            <ScrollView
              onScroll={handleScroll}
              scrollEventThrottle={16}
              onContentSizeChange={(_, contentHeight) => {
                if (contentHeight <= 160) setHasScrolledToBottom(true);
              }}
              showsVerticalScrollIndicator
            >
              <Text style={styles.clauseTitle}>
                1. Xác nhận thông số mô hình 2D/3D RASora
              </Text>
              <Text style={styles.clauseBody}>
                Hệ thống nước ngọt 0‰ gồm {release.snapshotModel.equipments.length} thiết
                bị và {release.snapshotModel.pipes.length} tuyến ống đã được AI Design
                Verifier kiểm định đạt {release.aiScore}/100.
              </Text>

              <Text style={styles.clauseTitle}>
                2. Cam kết vận hành đúng tải sinh học
              </Text>
              <Text style={styles.clauseBody}>
                Khách hàng cam kết vận hành trong ngưỡng sinh khối thiết kế (
                {Math.round(biomassKg)} kg), duy trì bảo trì định kỳ lọc trống Drum
                Filter DF-01 và giá thể vi sinh MBBR BF-01.
              </Text>

              <Text style={styles.clauseTitle}>
                3. Chuyển tiếp sang Báo giá & Đặt hàng BOM
              </Text>
              <Text style={styles.clauseBody}>
                Sau khi nghiệm thu, hệ thống tự động trừ tiền cọc thiết kế đã thanh toán
                qua PayOS vào đơn hàng thiết bị.
              </Text>
            </ScrollView>
          </View>

          <Pressable
            onPress={() => {
              if (hasScrolledToBottom) setAccepted((v) => !v);
            }}
            style={styles.checkboxRow}
          >
            <View
              style={[
                styles.checkbox,
                accepted && styles.checkboxChecked,
                !hasScrolledToBottom && styles.checkboxDisabled,
              ]}
            >
              {accepted && <Check size={14} color={RasoraColors.white} strokeWidth={3} />}
            </View>
            <Text
              style={[
                styles.checkboxLabel,
                !hasScrolledToBottom && styles.checkboxLabelMuted,
              ]}
            >
              Tôi đã đọc kỹ thông số kỹ thuật bản vẽ và đồng ý nghiệm thu để đặt hàng
              thiết bị.
            </Text>
          </Pressable>

          {!hasScrolledToBottom && (
            <Text style={styles.scrollHint}>
              Cuộn xuống cuối khung điều khoản để mở khóa ô xác nhận.
            </Text>
          )}

          <Pressable
            disabled={!accepted}
            onPress={handleConfirm}
            style={[
              commonStyles.primaryButton,
              !accepted && commonStyles.primaryButtonDisabled,
              styles.confirmBtn,
            ]}
          >
            <CheckCircle2
              size={18}
              color={accepted ? RasoraColors.textPrimary : RasoraColors.textMuted}
            />
            <Text
              style={[
                commonStyles.primaryButtonText,
                !accepted && commonStyles.primaryButtonTextDisabled,
              ]}
            >
              Xác nhận nghiệm thu & Xem BOM
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(13, 48, 54, 0.48)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  dialog: {
    backgroundColor: RasoraColors.surfaceCard,
    borderRadius: RasoraRadius.xl,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 20,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  scrollBox: {
    height: 168,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
    marginBottom: 12,
  },
  clauseTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    marginBottom: 4,
    marginTop: 6,
  },
  clauseBody: {
    fontSize: 12,
    color: RasoraColors.textSecondary,
    lineHeight: 17.5,
    marginBottom: 6,
  },
  checkboxRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 6,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: RasoraColors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: RasoraColors.brandPrimary,
  },
  checkboxDisabled: {
    borderColor: RasoraColors.borderSubtle,
    backgroundColor: RasoraColors.aqua50,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
    lineHeight: 17,
  },
  checkboxLabelMuted: {
    color: RasoraColors.textMuted,
  },
  scrollHint: {
    fontSize: 11,
    fontWeight: "600",
    color: RasoraColors.warning,
    marginBottom: 8,
  },
  confirmBtn: {
    marginTop: 6,
  },
});
