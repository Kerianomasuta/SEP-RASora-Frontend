import { StyleSheet } from "react-native";
import { RasoraColors, RasoraRadius, RasoraShadows } from "./tokens";

export const commonStyles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: RasoraColors.surfaceCanvas,
  },
  card: {
    backgroundColor: RasoraColors.surfaceCard,
    borderRadius: RasoraRadius.lg,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 16,
    ...RasoraShadows.sm,
  },
  titleLarge: {
    fontSize: 19,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  titleMedium: {
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  titleSmall: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  bodyText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: RasoraColors.textPrimary,
  },
  mutedText: {
    fontSize: 12,
    lineHeight: 17,
    color: RasoraColors.textMuted,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: RasoraColors.textSecondary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: RasoraColors.textPrimary,
    paddingVertical: 11,
  },
  primaryButton: {
    backgroundColor: RasoraColors.aqua300,
    borderRadius: RasoraRadius.md,
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryButtonDisabled: {
    backgroundColor: RasoraColors.borderSubtle,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  primaryButtonTextDisabled: {
    color: RasoraColors.textMuted,
  },
  outlinedButton: {
    backgroundColor: RasoraColors.surfaceCard,
    borderRadius: RasoraRadius.md,
    borderWidth: 1.5,
    borderColor: RasoraColors.brandPrimary,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  outlinedButtonText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
    letterSpacing: 0,
  },
  divider: {
    height: 1,
    backgroundColor: RasoraColors.borderSubtle,
  },
});
