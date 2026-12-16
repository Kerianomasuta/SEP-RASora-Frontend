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
import Slider from "@react-native-community/slider";
import { X } from "lucide-react-native";
import type { ConsultationRequest } from "../models";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { formatDecimal } from "../utils/formatters";

const SPECIES_OPTIONS = [
  "Cá Chình Bông Nước Ngọt",
  "Cá Lăng Nha Nước Ngọt",
  "Cá Tầm Nước Ngọt",
  "Cá Hồi Vân Nước Ngọt",
];

interface CreateRequestModalProps {
  visible: boolean;
  customerName: string;
  onClose: () => void;
  onSubmit: (req: ConsultationRequest) => void;
}

export function CreateRequestModal({
  visible,
  customerName,
  onClose,
  onSubmit,
}: CreateRequestModalProps) {
  const [species, setSpecies] = useState(SPECIES_OPTIONS[0]);
  const [scaleKg, setScaleKg] = useState(450);
  const [area, setArea] = useState("12m × 10m (120 m²)");
  const [notes, setNotes] = useState("Ưu tiên tự chảy, nguồn điện 1 pha ổn định");

  const no3 = scaleKg * 0.0006;
  const no2 = no3 * 0.3;

  const handleSubmit = () => {
    const suffix = (new Date().getSeconds() % 8) + 2;
    onSubmit({
      id: `REQ-2026-0${suffix}`,
      customerName,
      fishSpecies: species,
      scaleKg,
      areaDimensions: area.trim() || "12m × 10m (120 m²)",
      budgetVnd: 150_000_000,
      waterSource: "Nước ngọt 100% (0‰)",
      salinityPpt: 0,
      specialConditions: notes.trim(),
      depositPaidVnd: 1_500_000,
      designFeeVnd: 4_500_000,
      no2EstimateKgDay: no2,
      no3EstimateKgDay: no3,
      aiTechnicalBrief: `${Math.round(scaleKg)} kg ${species} sinh ~${formatDecimal(no3, 3)} kg NO₃/ngày.`,
      statusLabel: "Đang chờ Designer nhận",
      claimedByDesigner: "Đang phân công",
      createdAt: "Vừa tạo",
    });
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
              <Text style={styles.title}>Tạo yêu cầu thiết kế mới (0‰)</Text>
              <Pressable onPress={onClose} hitSlop={8}>
                <X size={20} color={RasoraColors.textPrimary} />
              </Pressable>
            </View>

            <View style={styles.speciesWrap}>
              {SPECIES_OPTIONS.map((item) => {
                const active = item === species;
                return (
                  <Pressable
                    key={item}
                    onPress={() => setSpecies(item)}
                    style={[styles.speciesChip, active && styles.speciesChipActive]}
                  >
                    <Text
                      style={[styles.speciesText, active && styles.speciesTextActive]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Sản lượng mục tiêu:</Text>
              <Text style={styles.sliderValue}>{Math.round(scaleKg)} kg</Text>
            </View>
            <Slider
              minimumValue={100}
              maximumValue={1000}
              step={50}
              value={scaleKg}
              onValueChange={setScaleKg}
              minimumTrackTintColor={RasoraColors.brandPrimary}
              maximumTrackTintColor={RasoraColors.aqua100}
              thumbTintColor={RasoraColors.aqua400}
            />

            <Text style={commonStyles.inputLabel}>Kích thước mặt bằng</Text>
            <TextInput
              value={area}
              onChangeText={setArea}
              style={styles.input}
              placeholderTextColor={RasoraColors.textMuted}
            />

            <Text style={[commonStyles.inputLabel, styles.fieldGap]}>
              Điều kiện đặc thù trang trại
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              style={styles.input}
              placeholderTextColor={RasoraColors.textMuted}
            />

            <View style={styles.estimateBanner}>
              <Text style={styles.estimateText}>
                AI ước tính tải lượng: NO₂ ~ {formatDecimal(no2, 3)} kg/ngày · NO₃ ~{" "}
                {formatDecimal(no3, 3)} kg/ngày.
              </Text>
            </View>

            <Pressable
              onPress={handleSubmit}
              style={[commonStyles.primaryButton, styles.submitBtn]}
            >
              <Text style={commonStyles.primaryButtonText}>
                Gửi yêu cầu & Cọc PayOS 1.500.000 đ
              </Text>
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
    maxHeight: "88%",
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
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  speciesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
  },
  speciesChip: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  speciesChipActive: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.brandPrimary,
  },
  speciesText: {
    fontSize: 11.5,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
  },
  speciesTextActive: {
    fontWeight: "800",
  },
  sliderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2,
  },
  sliderLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
  },
  sliderValue: {
    ...monoTextStyle(13, "800", RasoraColors.textPrimary),
  },
  fieldGap: {
    marginTop: 10,
  },
  input: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13.5,
    color: RasoraColors.textPrimary,
  },
  estimateBanner: {
    marginTop: 12,
    backgroundColor: RasoraColors.aqua100,
    borderRadius: RasoraRadius.md,
    padding: 10,
  },
  estimateText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    lineHeight: 17,
  },
  submitBtn: {
    marginTop: 14,
  },
});
