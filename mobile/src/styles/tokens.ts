/**
 * RASora Design System tokens synchronized with
 * `design-system/rasora/MASTER.md` and `web/src/app/globals.css`.
 */
export const RasoraColors = {
  // Aqua Brand Scale
  aqua50: "#F2FAFA", // Page background (--surface-canvas)
  aqua100: "#DDF2F3", // Tinted surfaces (--brand-mint-soft)
  aqua200: "#BCE4E6", // Strong border
  aqua300: "#85CED1", // Aqua Splash primary action
  aqua400: "#68BABE", // Primary action hover / pressed
  aqua500: "#408D93",
  aqua600: "#23747B", // Focus ring
  aqua700: "#185D64", // Brand primary text & links on white
  aqua800: "#164B52", // Secondary heading text
  aqua950: "#0D3036", // Primary text & text on Aqua Splash

  // Semantic Surfaces & Borders
  surfaceCanvas: "#F2FAFA",
  surfaceCard: "#FFFFFF",
  brandMintSoft: "#DDF2F3",
  brandPrimary: "#185D64",
  textPrimary: "#0D3036",
  textSecondary: "#164B52",
  textMuted: "#49656A",
  borderSubtle: "#CBDFE0",
  borderStrong: "#BCE4E6",
  white: "#FFFFFF",

  // Status & Alert Colors (distinct from brand per MASTER.md)
  success: "#059669",
  successSoft: "#ECFDF5",
  successBorder: "#A7F3D0",

  warning: "#B45309",
  warningSoft: "#FFFBEB",
  warningBorder: "#FDE68A",

  danger: "#DC2626",
  dangerSoft: "#FEF2F2",
  dangerBorder: "#FECACA",

  info: "#0284C7",
  infoSoft: "#F0F9FF",

  // Distinct Equipment Category Colors (matching web/src/data/mockData.ts)
  eqTank: "#0284C7",
  eqTankLight: "#0EA5E9",
  eqSettling: "#D97706",
  eqDrumFilter: "#4F46E5",
  eqBiofilter: "#059669",
  eqSump: "#0D9488",
  eqDegassing: "#7C3AED",
  eqUv: "#8B5CF6",
  eqPump: "#EA580C",
  eqAerator: "#06B6D4",

  // Web Three.js 3D Palette
  webBg: "#DFE8E5",
  webConcrete: "#C3CDC8",
  webSeam: "#93A39F",

  // Pipe Colors
  pipeGravity: "#455861",
  pipePressure: "#1F6688",
  pipeAir: "#C3CDD0",
  pipeDrain: "#7A6448",
} as const;

export const RasoraSpacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const RasoraRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const RasoraShadows = {
  sm: {
    shadowColor: "#0D3036",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#0D3036",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: "#0D3036",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
} as const;
