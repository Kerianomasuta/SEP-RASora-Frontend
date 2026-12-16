import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Slider from "@react-native-community/slider";
import { CheckCircle2, Shield, Sparkles } from "lucide-react-native";
import type { AiStressScenario } from "../models";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { formatDecimal } from "../utils/formatters";
import { RasoraCard } from "./RasoraCard";
import { StatusBadge } from "./StatusBadge";

interface SimulationPanelProps {
  biomassKg: number;
  feedPercent: number;
  onBiomassChanged: (val: number) => void;
  onFeedPercentChanged: (val: number) => void;
  simulations: AiStressScenario[];
}

export function SimulationPanel({
  biomassKg,
  feedPercent,
  onBiomassChanged,
  onFeedPercentChanged,
  simulations,
}: SimulationPanelProps) {
  const dailyFeedKg = (biomassKg * feedPercent) / 100;
  const dailyTanGrams = dailyFeedKg * 30;
  const oxygenNeededKgDay = (biomassKg * 300 * 24) / 1_000_000;

  return (
    <View style={styles.stack}>
      <RasoraCard padding={14}>
        <Text style={styles.sectionTitle}>
          Cấu hình nuôi & Tải sinh học (Nước ngọt 0‰)
        </Text>

        <View style={styles.sliderBlock}>
          <View style={styles.sliderHeader}>
            <Text style={styles.sliderLabel}>Sinh khối mục tiêu</Text>
            <Text style={styles.sliderValue}>{Math.round(biomassKg)} kg</Text>
          </View>
          <Slider
            minimumValue={150}
            maximumValue={600}
            step={10}
            value={biomassKg}
            onValueChange={onBiomassChanged}
            minimumTrackTintColor={RasoraColors.brandPrimary}
            maximumTrackTintColor={RasoraColors.aqua100}
            thumbTintColor={RasoraColors.aqua400}
          />
        </View>

        <View style={styles.sliderBlock}>
          <View style={styles.sliderHeader}>
            <Text style={styles.sliderLabel}>Tỷ lệ thức ăn (% sinh khối/ngày)</Text>
            <Text style={styles.sliderValue}>{formatDecimal(feedPercent)}%</Text>
          </View>
          <Slider
            minimumValue={0.8}
            maximumValue={3.5}
            step={0.1}
            value={feedPercent}
            onValueChange={(v) => onFeedPercentChanged(Number(v.toFixed(1)))}
            minimumTrackTintColor={RasoraColors.brandPrimary}
            maximumTrackTintColor={RasoraColors.aqua100}
            thumbTintColor={RasoraColors.aqua400}
          />
        </View>

        <View style={styles.estimateBox}>
          <Text style={styles.estimateTitle}>Kết quả ước tính tức thời:</Text>
          <Text style={styles.estimateLine}>
            • Thức ăn: {formatDecimal(dailyFeedKg)} kg/ngày · TAN-N:{" "}
            {formatDecimal(dailyTanGrams)} g/ngày
          </Text>
          <Text style={styles.estimateSubLine}>
            • Nhu cầu Oxy tiêu chuẩn: {formatDecimal(oxygenNeededKgDay, 2)} kg
            O₂/ngày (AB-01 cấp 5,5 kg/ngày)
          </Text>
        </View>
      </RasoraCard>

      <RasoraCard padding={14}>
        <View style={styles.stressHeader}>
          <View style={styles.stressTitleRow}>
            <Sparkles size={16} color={RasoraColors.brandPrimary} />
            <Text style={styles.sectionTitle}>AI Stress Test (Tình huống sự cố)</Text>
          </View>
          <StatusBadge
            label="Đạt 100%"
            icon={<CheckCircle2 size={12} color={RasoraColors.success} />}
            tone="success"
            compact
          />
        </View>

        <View style={styles.simList}>
          {simulations.map((sim) => {
            const isWarn = sim.statusLabel === "Cần lưu ý";
            return (
              <View key={sim.scenario} style={styles.simCard}>
                <View style={styles.simTopRow}>
                  <Text style={styles.simScenario}>{sim.scenario}</Text>
                  <StatusBadge
                    label={`${sim.statusLabel} · ${sim.recoveryTime}`}
                    icon={
                      <Shield
                        size={11}
                        color={isWarn ? RasoraColors.warning : RasoraColors.success}
                      />
                    }
                    tone={isWarn ? "warning" : "success"}
                    compact
                  />
                </View>
                <Text style={styles.simAction}>{sim.actionTaken}</Text>
              </View>
            );
          })}
        </View>
      </RasoraCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
    flexShrink: 1,
  },
  sliderBlock: {
    marginTop: 12,
  },
  sliderHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  sliderLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: RasoraColors.textSecondary,
  },
  sliderValue: {
    ...monoTextStyle(12.5, "800", RasoraColors.brandPrimary),
  },
  estimateBox: {
    marginTop: 10,
    backgroundColor: "rgba(221, 242, 243, 0.7)",
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    padding: 12,
    gap: 3,
  },
  estimateTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
    marginBottom: 2,
  },
  estimateLine: {
    fontSize: 12,
    color: RasoraColors.textPrimary,
    lineHeight: 17,
  },
  estimateSubLine: {
    fontSize: 12,
    color: RasoraColors.textSecondary,
    lineHeight: 17,
  },
  stressHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  stressTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  simList: {
    gap: 8,
  },
  simCard: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
    gap: 5,
  },
  simTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  simScenario: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  simAction: {
    fontSize: 12,
    color: RasoraColors.textMuted,
    lineHeight: 17,
  },
});
