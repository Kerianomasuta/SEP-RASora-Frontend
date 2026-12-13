import 'package:flutter/material.dart';
import '../theme/rasora_tokens.dart';

enum RasoraBadgeTone { aqua, success, warning, danger, info, neutral }

/// Status pill pairing a vector icon + text label (never color-only per MASTER.md).
class RasoraStatusBadge extends StatelessWidget {
  const RasoraStatusBadge({
    super.key,
    required this.label,
    required this.icon,
    this.tone = RasoraBadgeTone.aqua,
    this.compact = false,
  });

  final String label;
  final IconData icon;
  final RasoraBadgeTone tone;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final (Color bg, Color fg, Color border) = switch (tone) {
      RasoraBadgeTone.aqua => (
          RasoraColors.aqua100,
          RasoraColors.brandPrimary,
          RasoraColors.aqua200,
        ),
      RasoraBadgeTone.success => (
          RasoraColors.successSoft,
          RasoraColors.success,
          RasoraColors.successBorder,
        ),
      RasoraBadgeTone.warning => (
          RasoraColors.warningSoft,
          RasoraColors.warning,
          RasoraColors.warningBorder,
        ),
      RasoraBadgeTone.danger => (
          RasoraColors.dangerSoft,
          RasoraColors.danger,
          RasoraColors.dangerBorder,
        ),
      RasoraBadgeTone.info => (
          RasoraColors.infoSoft,
          RasoraColors.info,
          RasoraColors.aqua200,
        ),
      RasoraBadgeTone.neutral => (
          RasoraColors.aqua50,
          RasoraColors.textMuted,
          RasoraColors.borderSubtle,
        ),
    };

    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: compact ? 8 : 10,
        vertical: compact ? 4 : 5,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(RasoraRadius.pill),
        border: Border.all(color: border, width: 1),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: compact ? 12 : 14, color: fg),
          const SizedBox(width: 4),
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: fg,
                    fontWeight: FontWeight.w700,
                    fontSize: compact ? 10.5 : 11.5,
                    letterSpacing: 0,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}
