import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BadgeCheck } from "lucide-react-native";
import type { ZoneSummary } from "../models";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { RasoraCard } from "./RasoraCard";
import { StatusBadge } from "./StatusBadge";

interface ZonePipelineCardProps {
  zones: ZoneSummary[];
}

export function ZonePipelineCard({ zones }: ZonePipelineCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(1);

  if (zones.length === 0) return null;
  const safeIdx = Math.min(Math.max(selectedIndex, 0), zones.length - 1);
  const zone = zones[safeIdx];

  return (
    <RasoraCard padding={14}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Sơ đồ dây chuyền 3 phân khu</Text>
        <StatusBadge
          label="AI Verifier đạt chuẩn"
          icon={<BadgeCheck size={12} color={RasoraColors.success} />}
          tone="success"
          compact
        />
      </View>

      <View style={styles.tabsRow}>
        {zones.map((z, idx) => {
          const active = idx === safeIdx;
          return (
            <Pressable
              key={z.id}
              onPress={() => setSelectedIndex(idx)}
              style={[styles.zoneTab, active && styles.zoneTabActive]}
            >
              <Text
                numberOfLines={1}
                style={[styles.zoneTabTitle, active && styles.zoneTabTitleActive]}
              >
                {z.shortTitle}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.zoneTabSub, active && styles.zoneTabSubActive]}
              >
                {z.shortSub}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.detailBox}>
        <View style={styles.detailHeader}>
          <Text style={styles.detailTitle}>{zone.fullName}</Text>
          <Text style={styles.flowRate}>{zone.flowRate}</Text>
        </View>
        <Text style={styles.capacity}>{zone.capacity}</Text>
        <View style={styles.eqList}>
          {zone.equipments.map((item) => (
            <View key={item} style={styles.eqRow}>
              <View style={styles.bullet} />
              <Text style={styles.eqItem}>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </RasoraCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 10,
  },
  title: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 10,
  },
  zoneTab: {
    flex: 1,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  zoneTabActive: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.brandPrimary,
    borderWidth: 1.4,
  },
  zoneTabTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: RasoraColors.textSecondary,
  },
  zoneTabTitleActive: {
    color: RasoraColors.textPrimary,
  },
  zoneTabSub: {
    ...monoTextStyle(9.5, "600", RasoraColors.textMuted),
    marginTop: 2,
  },
  zoneTabSubActive: {
    color: RasoraColors.aqua800,
  },
  detailBox: {
    backgroundColor: "rgba(221, 242, 243, 0.65)",
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.aqua200,
    padding: 12,
  },
  detailHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  detailTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  flowRate: {
    ...monoTextStyle(10.5, "700", RasoraColors.brandPrimary),
  },
  capacity: {
    fontSize: 11.5,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
    marginTop: 4,
  },
  eqList: {
    marginTop: 6,
    gap: 4,
  },
  eqRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  bullet: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: RasoraColors.brandPrimary,
    marginTop: 6,
  },
  eqItem: {
    flex: 1,
    fontSize: 12,
    color: RasoraColors.textSecondary,
    lineHeight: 17,
  },
});
