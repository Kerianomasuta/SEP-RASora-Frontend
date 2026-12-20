import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useToast } from "../hooks/useToast";
import { RasoraColors, RasoraRadius, RasoraShadows } from "../styles/tokens";

export function ToastBanner() {
  const { message, hideToast } = useToast();
  const insets = useSafeAreaInsets();

  if (!message) return null;

  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: Math.max(insets.bottom, 16) + 64 }]}>
      <Pressable onPress={hideToast} style={styles.banner}>
        <Text style={styles.text}>{message}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: "absolute",
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: "center",
  },
  banner: {
    backgroundColor: RasoraColors.aqua950,
    borderRadius: RasoraRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    width: "100%",
    maxWidth: 460,
    ...RasoraShadows.lg,
  },
  text: {
    color: RasoraColors.white,
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
});
