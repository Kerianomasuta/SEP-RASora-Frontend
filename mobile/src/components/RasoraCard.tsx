import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";

interface RasoraCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  padding?: number;
  borderRadius?: number;
  backgroundColor?: string;
  borderColor?: string;
  shadowLevel?: "none" | "sm" | "md" | "lg";
}

export function RasoraCard({
  children,
  style,
  padding = 16,
  borderRadius = RasoraRadius.lg,
  backgroundColor = RasoraColors.surfaceCard,
  borderColor = RasoraColors.borderSubtle,
  shadowLevel = "sm",
}: RasoraCardProps) {
  const shadowStyle = shadowLevel === "none" ? undefined : RasoraShadows[shadowLevel];
  return (
    <View
      style={[
        styles.cardBase,
        { padding, borderRadius, backgroundColor, borderColor },
        shadowStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}

interface RasoraGlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  fillAlpha?: number;
  borderColor?: string;
}

export function RasoraGlassSurface({
  children,
  style,
  borderRadius = RasoraRadius.md,
  fillAlpha = 0.92,
  borderColor = RasoraColors.borderSubtle,
}: RasoraGlassSurfaceProps) {
  return (
    <View
      style={[
        styles.glassBase,
        {
          borderRadius,
          backgroundColor: `rgba(255, 255, 255, ${fillAlpha})`,
          borderColor,
        },
        RasoraShadows.sm,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cardBase: {
    borderWidth: 1,
  },
  glassBase: {
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
