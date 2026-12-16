import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

export type BadgeTone = "aqua" | "success" | "warning" | "danger" | "info" | "neutral";

interface StatusBadgeProps {
  label: string;
  icon?: React.ReactNode;
  tone?: BadgeTone;
  compact?: boolean;
}

const TONE_MAP: Record<BadgeTone, { bg: string; fg: string; border: string }> = {
  aqua: {
    bg: RasoraColors.aqua100,
    fg: RasoraColors.brandPrimary,
    border: RasoraColors.aqua200,
  },
  success: {
    bg: RasoraColors.successSoft,
    fg: RasoraColors.success,
    border: RasoraColors.successBorder,
  },
  warning: {
    bg: RasoraColors.warningSoft,
    fg: RasoraColors.warning,
    border: RasoraColors.warningBorder,
  },
  danger: {
    bg: RasoraColors.dangerSoft,
    fg: RasoraColors.danger,
    border: RasoraColors.dangerBorder,
  },
  info: {
    bg: RasoraColors.infoSoft,
    fg: RasoraColors.info,
    border: RasoraColors.aqua200,
  },
  neutral: {
    bg: RasoraColors.aqua50,
    fg: RasoraColors.textMuted,
    border: RasoraColors.borderSubtle,
  },
};

export function getBadgeForeground(tone: BadgeTone = "aqua"): string {
  return TONE_MAP[tone].fg;
}

export function StatusBadge({
  label,
  icon,
  tone = "aqua",
  compact = false,
}: StatusBadgeProps) {
  const palette = TONE_MAP[tone];

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          paddingHorizontal: compact ? 8 : 10,
          paddingVertical: compact ? 4 : 5,
        },
      ]}
    >
      {icon ? <View style={styles.iconWrap}>{icon}</View> : null}
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            color: palette.fg,
            fontSize: compact ? 10.5 : 11.5,
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  iconWrap: {
    marginRight: 4,
  },
  label: {
    fontWeight: "700",
    letterSpacing: 0,
    flexShrink: 1,
  },
});
