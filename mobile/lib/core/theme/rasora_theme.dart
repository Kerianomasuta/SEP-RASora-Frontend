import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'rasora_tokens.dart';

abstract final class RasoraTheme {
  static ThemeData light() {
    final baseTextTheme = GoogleFonts.plusJakartaSansTextTheme();
    final textTheme = baseTextTheme
        .apply(
          bodyColor: RasoraColors.textPrimary,
          displayColor: RasoraColors.textPrimary,
        )
        .copyWith(
          displaySmall: baseTextTheme.displaySmall?.copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: 0,
            color: RasoraColors.textPrimary,
          ),
          headlineMedium: baseTextTheme.headlineMedium?.copyWith(
            fontWeight: FontWeight.w800,
            letterSpacing: 0,
            color: RasoraColors.textPrimary,
          ),
          headlineSmall: baseTextTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w700,
            letterSpacing: 0,
            color: RasoraColors.textPrimary,
          ),
          titleLarge: baseTextTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w700,
            letterSpacing: 0,
            color: RasoraColors.textPrimary,
          ),
          titleMedium: baseTextTheme.titleMedium?.copyWith(
            fontWeight: FontWeight.w700,
            letterSpacing: 0,
            color: RasoraColors.textPrimary,
          ),
          titleSmall: baseTextTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w600,
            letterSpacing: 0,
            color: RasoraColors.textSecondary,
          ),
          bodyLarge: baseTextTheme.bodyLarge?.copyWith(
            fontSize: 15,
            height: 1.45,
            color: RasoraColors.textPrimary,
          ),
          bodyMedium: baseTextTheme.bodyMedium?.copyWith(
            fontSize: 13.5,
            height: 1.45,
            color: RasoraColors.textPrimary,
          ),
          bodySmall: baseTextTheme.bodySmall?.copyWith(
            fontSize: 12,
            height: 1.4,
            color: RasoraColors.textMuted,
          ),
        );

    final colorScheme = ColorScheme.fromSeed(
      seedColor: RasoraColors.aqua300,
      brightness: Brightness.light,
      primary: RasoraColors.aqua300,
      onPrimary: RasoraColors.textPrimary,
      secondary: RasoraColors.brandPrimary,
      onSecondary: Colors.white,
      surface: RasoraColors.surfaceCard,
      onSurface: RasoraColors.textPrimary,
      error: RasoraColors.danger,
      onError: Colors.white,
      outline: RasoraColors.borderSubtle,
    );

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: RasoraColors.surfaceCanvas,
      textTheme: textTheme,
      dividerTheme: const DividerThemeData(
        color: RasoraColors.borderSubtle,
        thickness: 1,
        space: 1,
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: RasoraColors.surfaceCard,
        foregroundColor: RasoraColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0.5,
        centerTitle: false,
        titleTextStyle: textTheme.titleMedium,
        shape: const Border(
          bottom: BorderSide(color: RasoraColors.borderSubtle, width: 1),
        ),
      ),
      cardTheme: CardThemeData(
        color: RasoraColors.surfaceCard,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.lg),
          side: const BorderSide(color: RasoraColors.borderSubtle, width: 1),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: RasoraColors.aqua50,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        hintStyle: textTheme.bodyMedium?.copyWith(
          color: RasoraColors.textMuted.withValues(alpha: 0.8),
        ),
        labelStyle: textTheme.bodyMedium?.copyWith(
          color: RasoraColors.textSecondary,
          fontWeight: FontWeight.w600,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          borderSide: const BorderSide(color: RasoraColors.borderSubtle, width: 1),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          borderSide: const BorderSide(color: RasoraColors.borderSubtle, width: 1),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          borderSide: const BorderSide(color: RasoraColors.aqua600, width: 2),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          borderSide: const BorderSide(color: RasoraColors.danger, width: 1.5),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          borderSide: const BorderSide(color: RasoraColors.danger, width: 2),
        ),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: RasoraColors.aqua300,
          foregroundColor: RasoraColors.textPrimary,
          disabledBackgroundColor: RasoraColors.borderSubtle,
          disabledForegroundColor: RasoraColors.textMuted,
          elevation: 0,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(RasoraRadius.md),
          ),
          textStyle: textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: RasoraColors.textPrimary,
            letterSpacing: 0,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: RasoraColors.brandPrimary,
          backgroundColor: RasoraColors.surfaceCard,
          minimumSize: const Size(48, 48),
          padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
          side: const BorderSide(color: RasoraColors.brandPrimary, width: 1.5),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(RasoraRadius.md),
          ),
          textStyle: textTheme.titleSmall?.copyWith(
            fontWeight: FontWeight.w700,
            color: RasoraColors.brandPrimary,
            letterSpacing: 0,
          ),
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(
          foregroundColor: RasoraColors.brandPrimary,
          minimumSize: const Size(48, 44),
          textStyle: textTheme.bodyMedium?.copyWith(
            fontWeight: FontWeight.w700,
            color: RasoraColors.brandPrimary,
            letterSpacing: 0,
          ),
        ),
      ),
      bottomNavigationBarTheme: BottomNavigationBarThemeData(
        backgroundColor: RasoraColors.surfaceCard,
        selectedItemColor: RasoraColors.brandPrimary,
        unselectedItemColor: RasoraColors.textMuted,
        type: BottomNavigationBarType.fixed,
        elevation: 0,
        selectedLabelStyle: textTheme.labelSmall?.copyWith(
          fontWeight: FontWeight.w700,
          fontSize: 11.5,
        ),
        unselectedLabelStyle: textTheme.labelSmall?.copyWith(
          fontWeight: FontWeight.w600,
          fontSize: 11.5,
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: RasoraColors.aqua950,
        contentTextStyle: textTheme.bodyMedium?.copyWith(color: Colors.white),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
        ),
      ),
    );
  }

  static TextStyle monoStyle({
    double fontSize = 12,
    FontWeight fontWeight = FontWeight.w600,
    Color color = RasoraColors.textPrimary,
  }) {
    return GoogleFonts.jetBrainsMono(
      fontSize: fontSize,
      fontWeight: fontWeight,
      color: color,
      fontFeatures: const [FontFeature.tabularFigures()],
    );
  }
}
