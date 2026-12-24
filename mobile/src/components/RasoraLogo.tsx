/**
 * [UI Component] Vector RASora Holo Prism Droplet + 3D Cube logo synchronized with
 * `web/src/components/common/RasoraLogo.tsx`.
 */
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from "react-native-svg";
import { MONO_FONT_FAMILY } from "../styles/theme";
import { RasoraColors } from "../styles/tokens";

export type RasoraLogoSize = "sm" | "md" | "lg" | "xl";

interface RasoraLogoProps {
  size?: RasoraLogoSize;
  showSubtitle?: boolean;
  showDot?: boolean;
}

export function RasoraLogo({
  size = "md",
  showSubtitle = false,
  showDot = true,
}: RasoraLogoProps) {
  const iconSize =
    size === "sm" ? 34 : size === "md" ? 42 : size === "lg" ? 52 : 64;
  const titleFontSize =
    size === "sm" ? 18 : size === "md" ? 22 : size === "lg" ? 28 : 34;
  const rowGap = size === "xl" ? 12 : 10;

  return (
    <View style={[styles.row, { gap: rowGap }]}>
      <Svg width={iconSize} height={iconSize} viewBox="0 0 64 64">
        <Defs>
          <RadialGradient id="dropletGrad" cx="45%" cy="32%" r="72%">
            <Stop offset="0%" stopColor="#0E5563" />
            <Stop offset="55%" stopColor="#0A3944" />
            <Stop offset="100%" stopColor="#051C23" />
          </RadialGradient>
          <RadialGradient id="auraGrad" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#5EFCE8" stopOpacity={0.45} />
            <Stop offset="60%" stopColor="#0EA5E9" stopOpacity={0.16} />
            <Stop offset="100%" stopColor="#5EFCE8" stopOpacity={0} />
          </RadialGradient>
          <LinearGradient id="leftArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#0A4F5C" />
            <Stop offset="55%" stopColor="#00BFA5" />
            <Stop offset="100%" stopColor="#22E6D8" />
          </LinearGradient>
          <LinearGradient id="rightArcGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <Stop offset="0%" stopColor="#29B6F6" />
            <Stop offset="55%" stopColor="#0284C7" />
            <Stop offset="100%" stopColor="#083D4C" />
          </LinearGradient>
          <LinearGradient id="cubeTopGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <Stop offset="0%" stopColor="#FFFFFF" />
            <Stop offset="55%" stopColor="#80FFFA" />
            <Stop offset="100%" stopColor="#38BDF8" />
          </LinearGradient>
          <LinearGradient id="cubeLeftGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <Stop offset="0%" stopColor="#26E8DC" />
            <Stop offset="100%" stopColor="#0C6E78" />
          </LinearGradient>
          <LinearGradient id="cubeRightGrad" x1="50%" y1="0%" x2="50%" y2="100%">
            <Stop offset="0%" stopColor="#0EA5E9" />
            <Stop offset="100%" stopColor="#073D57" />
          </LinearGradient>
        </Defs>

        {/* Droplet Cavity */}
        <Path
          d="M32 8 C23.5 15.5 14.5 26 14.5 37 C14.5 47.8 22.4 55.5 32 55.5 C41.6 55.5 49.5 47.8 49.5 37 C49.5 26 40.5 15.5 32 8 Z"
          fill="url(#dropletGrad)"
        />
        <Circle cx="32" cy="34" r="18" fill="url(#auraGrad)" />

        {/* Left Recirculating Energy Arc */}
        <Path
          d="M27 56 C14 51 10 36 17 22 C20 16 25 11 29 7"
          fill="none"
          stroke="url(#leftArcGrad)"
          strokeWidth={5.2}
          strokeLinecap="round"
        />
        <Path d="M21.5 10.2 L30.8 4.4 L31.4 13.8 Z" fill="#00D4C8" />

        {/* Right Recirculating Energy Arc */}
        <Path
          d="M35 8 C42 14 48 22 49.5 32 C51 44 43 54 32 56"
          fill="none"
          stroke="url(#rightArcGrad)"
          strokeWidth={5.2}
          strokeLinecap="round"
        />
        <Path d="M36.2 51.2 L28 56 L36.2 60.8 Z" fill="#0284C7" />

        {/* Faceted 3D Cube */}
        <Path d="M32 27 L43 33 L32 39 L21 33 Z" fill="url(#cubeTopGrad)" />
        <Path d="M21 33 L32 39 L32 50.5 L21 44.5 Z" fill="url(#cubeLeftGrad)" />
        <Path d="M32 39 L43 33 L43 44.5 L32 50.5 Z" fill="url(#cubeRightGrad)" />

        {/* Crystal Edge Reflections */}
        <Path
          d="M21 33 L32 39 L43 33"
          fill="none"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth={1.4}
        />
        <Line
          x1="32"
          y1="39"
          x2="32"
          y2="50.5"
          stroke="rgba(165,255,249,0.92)"
          strokeWidth={1.3}
        />

        {/* 4-point Crystal Sparkle */}
        <Path
          d="M32 13 L33.7 18.3 L39 20 L33.7 21.7 L32 27 L30.3 21.7 L25 20 L30.3 18.3 Z"
          fill="#FFFFFF"
        />
        <Circle cx="32" cy="20" r="1.8" fill="#80FFFA" />
      </Svg>

      <View style={styles.textCol}>
        <View style={styles.wordmarkRow}>
          <Text style={[styles.wordmarkPrimary, { fontSize: titleFontSize }]}>RAS</Text>
          <Text style={[styles.wordmarkAccent, { fontSize: titleFontSize }]}>ora</Text>
          {showDot && (
            <Text style={[styles.wordmarkDot, { fontSize: titleFontSize }]}>.</Text>
          )}
        </View>
        {showSubtitle && (
          <Text
            style={[
              styles.subtitle,
              size === "xl" && styles.subtitleXl,
            ]}
          >
            RECIRCULATING AQUA 3D
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  textCol: {
    justifyContent: "center",
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  wordmarkPrimary: {
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  wordmarkAccent: {
    fontWeight: "800",
    color: "#0098A6",
    letterSpacing: 0,
  },
  wordmarkDot: {
    fontWeight: "800",
    color: "#00B4C6",
  },
  subtitle: {
    marginTop: 2,
    fontFamily: MONO_FONT_FAMILY,
    fontSize: 9,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
    letterSpacing: 1.1,
  },
  subtitleXl: {
    marginTop: 3,
    fontSize: 10.5,
    letterSpacing: 1.35,
  },
});
