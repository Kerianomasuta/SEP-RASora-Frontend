import 'dart:ui';
import 'package:flutter/material.dart';
import '../theme/rasora_tokens.dart';

/// Standard elevated card following `MASTER.md` light surface rules.
class RasoraCard extends StatelessWidget {
  const RasoraCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(RasoraSpacing.md),
    this.borderRadius = RasoraRadius.lg,
    this.backgroundColor = RasoraColors.surfaceCard,
    this.borderColor = RasoraColors.borderSubtle,
    this.shadows = RasoraShadows.sm,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;
  final Color backgroundColor;
  final Color borderColor;
  final List<BoxShadow> shadows;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: padding,
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(borderRadius),
        border: Border.all(color: borderColor, width: 1),
        boxShadow: shadows,
      ),
      child: child,
    );
  }
}

/// Frosted glass container implementing `MASTER.md` Glassmorphism direction
/// (backdrop blur 12px, subtle border, light tint) for canvas overlays & bottom bars.
class RasoraGlassSurface extends StatelessWidget {
  const RasoraGlassSurface({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    this.borderRadius = RasoraRadius.md,
    this.fillAlpha = 0.90,
    this.borderColor = RasoraColors.borderSubtle,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final double borderRadius;
  final double fillAlpha;
  final Color borderColor;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 12, sigmaY: 12),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: fillAlpha),
            borderRadius: BorderRadius.circular(borderRadius),
            border: Border.all(color: borderColor, width: 1),
            boxShadow: RasoraShadows.sm,
          ),
          child: child,
        ),
      ),
    );
  }
}
