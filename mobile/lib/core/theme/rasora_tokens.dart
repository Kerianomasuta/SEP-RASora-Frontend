import 'package:flutter/material.dart';

/// RASora Design System color tokens synchronized with
/// `design-system/rasora/MASTER.md` and `web/src/app/globals.css`.
abstract final class RasoraColors {
  // Aqua Brand Scale
  static const Color aqua50 = Color(0xFFF2FAFA); // Page background (--surface-canvas)
  static const Color aqua100 = Color(0xFFDDF2F3); // Tinted surfaces (--brand-mint-soft)
  static const Color aqua200 = Color(0xFFBCE4E6); // Strong border
  static const Color aqua300 = Color(0xFF85CED1); // Aqua Splash primary action
  static const Color aqua400 = Color(0xFF68BABE); // Primary action hover / pressed
  static const Color aqua500 = Color(0xFF408D93);
  static const Color aqua600 = Color(0xFF23747B); // Keyboard focus ring
  static const Color aqua700 = Color(0xFF185D64); // Brand primary text & links on white
  static const Color aqua800 = Color(0xFF164B52); // Secondary heading text
  static const Color aqua950 = Color(0xFF0D3036); // Primary text & text on Aqua Splash

  // Semantic Surfaces & Borders
  static const Color surfaceCanvas = aqua50;
  static const Color surfaceCard = Color(0xFFFFFFFF);
  static const Color brandMintSoft = aqua100;
  static const Color brandPrimary = aqua700;
  static const Color textPrimary = aqua950;
  static const Color textSecondary = aqua800;
  static const Color textMuted = Color(0xFF49656A);
  static const Color borderSubtle = Color(0xFFCBDFE0);
  static const Color borderStrong = aqua200;

  // Status & Alert Colors (distinct from brand per MASTER.md)
  static const Color success = Color(0xFF059669);
  static const Color successSoft = Color(0xFFECFDF5);
  static const Color successBorder = Color(0xFFA7F3D0);

  static const Color warning = Color(0xFFB45309);
  static const Color warningSoft = Color(0xFFFFFBEB);
  static const Color warningBorder = Color(0xFFFDE68A);

  static const Color danger = Color(0xFFDC2626);
  static const Color dangerSoft = Color(0xFFFEF2F2);
  static const Color dangerBorder = Color(0xFFFECACA);

  static const Color info = Color(0xFF0284C7);
  static const Color infoSoft = Color(0xFFF0F9FF);

  // Distinct Equipment Category Colors (matching web/src/data/mockData.ts)
  static const Color eqTank = Color(0xFF0284C7);
  static const Color eqTankLight = Color(0xFF0EA5E9);
  static const Color eqSettling = Color(0xFFD97706);
  static const Color eqDrumFilter = Color(0xFF4F46E5);
  static const Color eqBiofilter = Color(0xFF059669);
  static const Color eqSump = Color(0xFF0D9488);
  static const Color eqDegassing = Color(0xFF7C3AED);
  static const Color eqUv = Color(0xFF8B5CF6);
  static const Color eqPump = Color(0xFFEA580C);
  static const Color eqAerator = Color(0xFF06B6D4);

  // Pipe Colors
  static const Color pipeGravity = Color(0xFF0284C7);
  static const Color pipePressure = Color(0xFF0D9488);
  static const Color pipeAir = Color(0xFF06B6D4);
  static const Color pipeDrain = Color(0xFF64748B);
}

abstract final class RasoraSpacing {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 16;
  static const double lg = 24;
  static const double xl = 32;
  static const double xxl = 48;
}

abstract final class RasoraRadius {
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 24;
  static const double pill = 999;
}

abstract final class RasoraShadows {
  static const List<BoxShadow> sm = [
    BoxShadow(
      color: Color(0x0D0D3036),
      blurRadius: 4,
      offset: Offset(0, 1),
    ),
  ];

  static const List<BoxShadow> md = [
    BoxShadow(
      color: Color(0x140D3036),
      blurRadius: 14,
      offset: Offset(0, 4),
    ),
  ];

  static const List<BoxShadow> lg = [
    BoxShadow(
      color: Color(0x1A0D3036),
      blurRadius: 22,
      offset: Offset(0, 10),
    ),
  ];
}
