import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Package, ShieldCheck, TrendingDown } from "lucide-react-native";
import type { ReleasedVersion } from "../models";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { formatDecimal, formatMillionVnd } from "../utils/formatters";
import { RasoraCard } from "./RasoraCard";
import { StatusBadge } from "./StatusBadge";

interface VerificationCostPanelProps {
  release: ReleasedVersion;
  onViewBomOrders: () => void;
}

export function VerificationCostPanel({
  release,
  onViewBomOrders,
}: VerificationCostPanelProps) {
  return (
    <View style={styles.stack}>
      <RasoraCard padding={14}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Chứng nhận AI Design Verifier</Text>
          <StatusBadge
            label={`${formatDecimal(release.aiScore)} / 100`}
            icon={<ShieldCheck size={12} color={RasoraColors.success} />}
            tone="success"
            compact
          />
        </View>

        <Text style={styles.designerLine}>Kỹ sư thiết kế: {release.designerName}</Text>
        <Text style={styles.summaryText}>{release.problemSolvedSummary}</Text>

        <View style={styles.qualityBox}>
          <Text style={styles.qualityText}>{release.qualitySummary}</Text>
        </View>
      </RasoraCard>

      <RasoraCard padding={14}>
        <View style={styles.costHeaderRow}>
          <TrendingDown size={17} color={RasoraColors.brandPrimary} />
          <Text style={styles.sectionTitle}>
            Dự toán đầu tư (CAPEX) & Vận hành (OPEX)
          </Text>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricTitle}>Dự toán CAPEX</Text>
            <Text style={styles.metricValue}>
              {formatMillionVnd(release.estimatedCapexVnd)}
            </Text>
            <Text style={[styles.metricSub, { color: RasoraColors.success }]}>
              Tiết kiệm {formatMillionVnd(release.savedCapexVnd)}
            </Text>
          </View>

          <View style={styles.metricBox}>
            <Text style={styles.metricTitle}>Vận hành OPEX</Text>
            <Text style={styles.metricValue}>
              {formatDecimal(release.monthlyOpexVnd / 1_000_000)} Tr/tháng
            </Text>
            <Text style={[styles.metricSub, { color: RasoraColors.brandPrimary }]}>
              {release.powerEfficiencyNote}
            </Text>
          </View>
        </View>

        <Pressable onPress={onViewBomOrders} style={[commonStyles.outlinedButton, styles.bomBtn]}>
          <Package size={16} color={RasoraColors.brandPrimary} />
          <Text style={commonStyles.outlinedButtonText} numberOfLines={1}>
            Xem danh mục {release.snapshotModel.equipments.length} vật tư BOM & Đặt hàng
          </Text>
        </Pressable>
      </RasoraCard>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  costHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  designerLine: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
  },
  summaryText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 19,
    color: RasoraColors.textPrimary,
  },
  qualityBox: {
    marginTop: 8,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 10,
  },
  qualityText: {
    fontSize: 12,
    fontWeight: "600",
    color: RasoraColors.textSecondary,
    lineHeight: 17,
  },
  metricsRow: {
    flexDirection: "row",
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
    gap: 4,
  },
  metricTitle: {
    fontSize: 11.5,
    color: RasoraColors.textMuted,
  },
  metricValue: {
    ...monoTextStyle(15, "800", RasoraColors.textPrimary),
  },
  metricSub: {
    fontSize: 11,
    fontWeight: "600",
    lineHeight: 15,
  },
  bomBtn: {
    marginTop: 12,
  },
});
