import { Platform, TextStyle } from "react-native";
import { DefaultTheme, Theme } from "@react-navigation/native";
import { RasoraColors } from "./tokens";

export const MONO_FONT_FAMILY = Platform.select({
  ios: "Menlo",
  android: "monospace",
  default: "monospace",
});

export const RasoraNavigationTheme: Theme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: RasoraColors.brandPrimary,
    background: RasoraColors.surfaceCanvas,
    card: RasoraColors.surfaceCard,
    text: RasoraColors.textPrimary,
    border: RasoraColors.borderSubtle,
    notification: RasoraColors.brandPrimary,
  },
};

export function monoTextStyle(
  fontSize = 12,
  fontWeight: TextStyle["fontWeight"] = "700",
  color: string = RasoraColors.textPrimary
): TextStyle {
  return {
    fontFamily: MONO_FONT_FAMILY,
    fontSize,
    fontWeight,
    color,
    fontVariant: ["tabular-nums"],
  };
}
