import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../theme/rasora_tokens.dart';

enum RasoraLogoSize { sm, md, lg }

/// Vector RASora Holo Prism Droplet + 3D Cube logo synchronized with
/// `web/src/components/common/RasoraLogo.tsx`.
class RasoraLogo extends StatelessWidget {
  const RasoraLogo({
    super.key,
    this.size = RasoraLogoSize.md,
    this.showSubtitle = false,
    this.showDot = true,
  });

  final RasoraLogoSize size;
  final bool showSubtitle;
  final bool showDot;

  @override
  Widget build(BuildContext context) {
    final double iconSize = switch (size) {
      RasoraLogoSize.sm => 34,
      RasoraLogoSize.md => 42,
      RasoraLogoSize.lg => 52,
    };
    final double titleFontSize = switch (size) {
      RasoraLogoSize.sm => 18,
      RasoraLogoSize.md => 22,
      RasoraLogoSize.lg => 29,
    };

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        SizedBox(
          width: iconSize,
          height: iconSize,
          child: CustomPaint(
            painter: _RasoraPrismPainter(),
          ),
        ),
        const SizedBox(width: 10),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  'RAS',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: titleFontSize,
                    fontWeight: FontWeight.w800,
                    color: RasoraColors.textPrimary,
                    letterSpacing: 0,
                    height: 1.05,
                  ),
                ),
                ShaderMask(
                  shaderCallback: (bounds) => const LinearGradient(
                    colors: [
                      Color(0xFF00898F),
                      Color(0xFF00B8C9),
                      Color(0xFF0284C7),
                      Color(0xFF00BFA5),
                    ],
                  ).createShader(bounds),
                  child: Text(
                    'ora',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: titleFontSize,
                      fontWeight: FontWeight.w800,
                      color: Colors.white,
                      letterSpacing: 0,
                      height: 1.05,
                    ),
                  ),
                ),
                if (showDot)
                  Text(
                    '.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: titleFontSize,
                      fontWeight: FontWeight.w800,
                      color: const Color(0xFF00B4C6),
                      height: 1.05,
                    ),
                  ),
              ],
            ),
            if (showSubtitle) ...[
              const SizedBox(height: 3),
              Text(
                'RECIRCULATING AQUA 3D',
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 9.5,
                  fontWeight: FontWeight.w700,
                  color: RasoraColors.brandPrimary,
                  letterSpacing: 1.3,
                ),
              ),
            ],
          ],
        ),
      ],
    );
  }
}

class _RasoraPrismPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 64.0;
    canvas.save();
    canvas.scale(s, s);

    // Droplet Cavity
    final dropletPath = Path()
      ..moveTo(32, 8)
      ..cubicTo(23.5, 15.5, 14.5, 26, 14.5, 37)
      ..cubicTo(14.5, 47.8, 22.4, 55.5, 32, 55.5)
      ..cubicTo(41.6, 55.5, 49.5, 47.8, 49.5, 37)
      ..cubicTo(49.5, 26, 40.5, 15.5, 32, 8)
      ..close();

    final dropletPaint = Paint()
      ..shader = const RadialGradient(
        center: Alignment(-0.1, -0.35),
        radius: 0.72,
        colors: [
          Color(0xFF0E5563),
          Color(0xFF0A3944),
          Color(0xFF051C23),
        ],
        stops: [0.0, 0.55, 1.0],
      ).createShader(const Rect.fromLTWH(14.5, 8, 35, 47.5));
    canvas.drawPath(dropletPath, dropletPaint);

    // Inner Aqua Aura
    final auraPaint = Paint()
      ..shader = RadialGradient(
        colors: [
          const Color(0xFF5EFCE8).withValues(alpha: 0.45),
          const Color(0xFF0EA5E9).withValues(alpha: 0.16),
          const Color(0xFF5EFCE8).withValues(alpha: 0),
        ],
      ).createShader(Rect.fromCircle(center: const Offset(32, 34), radius: 18));
    canvas.drawCircle(const Offset(32, 34), 18, auraPaint);

    // Left Recirculating Energy Arc
    final leftArcPath = Path()
      ..moveTo(27, 56)
      ..cubicTo(14, 51, 10, 36, 17, 22)
      ..cubicTo(20, 16, 25, 11, 29, 7);
    final leftArcPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5.2
      ..strokeCap = StrokeCap.round
      ..shader = const LinearGradient(
        begin: Alignment.bottomLeft,
        end: Alignment.topRight,
        colors: [
          Color(0xFF0A4F5C),
          Color(0xFF00BFA5),
          Color(0xFF22E6D8),
        ],
      ).createShader(const Rect.fromLTWH(10, 7, 22, 49));
    canvas.drawPath(leftArcPath, leftArcPaint);

    // Left arrow tip
    final leftArrow = Path()
      ..moveTo(21.5, 10.2)
      ..lineTo(30.8, 4.4)
      ..lineTo(31.4, 13.8)
      ..close();
    canvas.drawPath(leftArrow, Paint()..color = const Color(0xFF00D4C8));

    // Right Recirculating Energy Arc
    final rightArcPath = Path()
      ..moveTo(35, 8)
      ..cubicTo(42, 14, 48, 22, 49.5, 32)
      ..cubicTo(51, 44, 43, 54, 32, 56);
    final rightArcPaint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 5.2
      ..strokeCap = StrokeCap.round
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Color(0xFF29B6F6),
          Color(0xFF0284C7),
          Color(0xFF083D4C),
        ],
      ).createShader(const Rect.fromLTWH(32, 8, 19, 48));
    canvas.drawPath(rightArcPath, rightArcPaint);

    final rightArrow = Path()
      ..moveTo(36.2, 51.2)
      ..lineTo(28, 56)
      ..lineTo(36.2, 60.8)
      ..close();
    canvas.drawPath(rightArrow, Paint()..color = const Color(0xFF0284C7));

    // Faceted 3D Cube Top
    final cubeTop = Path()
      ..moveTo(32, 27)
      ..lineTo(43, 33)
      ..lineTo(32, 39)
      ..lineTo(21, 33)
      ..close();
    canvas.drawPath(
      cubeTop,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFFFFFFFF), Color(0xFF80FFFA), Color(0xFF38BDF8)],
        ).createShader(const Rect.fromLTWH(21, 27, 22, 12)),
    );

    // Cube Left
    final cubeLeft = Path()
      ..moveTo(21, 33)
      ..lineTo(32, 39)
      ..lineTo(32, 50.5)
      ..lineTo(21, 44.5)
      ..close();
    canvas.drawPath(
      cubeLeft,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF26E8DC), Color(0xFF0C6E78)],
        ).createShader(const Rect.fromLTWH(21, 33, 11, 17.5)),
    );

    // Cube Right
    final cubeRight = Path()
      ..moveTo(32, 39)
      ..lineTo(43, 33)
      ..lineTo(43, 44.5)
      ..lineTo(32, 50.5)
      ..close();
    canvas.drawPath(
      cubeRight,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF0EA5E9), Color(0xFF073D57)],
        ).createShader(const Rect.fromLTWH(32, 33, 11, 17.5)),
    );

    // Crystal Edge Reflections
    canvas.drawPath(
      Path()
        ..moveTo(21, 33)
        ..lineTo(32, 39)
        ..lineTo(43, 33),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4
        ..color = Colors.white.withValues(alpha: 0.95),
    );
    canvas.drawLine(
      const Offset(32, 39),
      const Offset(32, 50.5),
      Paint()
        ..strokeWidth = 1.3
        ..color = const Color(0xFFA5FFF9).withValues(alpha: 0.92),
    );

    // 4-point Crystal Sparkle
    final sparkle = Path()
      ..moveTo(32, 13)
      ..lineTo(33.7, 18.3)
      ..lineTo(39, 20)
      ..lineTo(33.7, 21.7)
      ..lineTo(32, 27)
      ..lineTo(30.3, 21.7)
      ..lineTo(25, 20)
      ..lineTo(30.3, 18.3)
      ..close();
    canvas.drawPath(sparkle, Paint()..color = Colors.white);
    canvas.drawCircle(const Offset(32, 20), 1.8, Paint()..color = const Color(0xFF80FFFA));

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
