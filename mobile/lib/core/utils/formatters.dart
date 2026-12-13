import 'dart:math' as math;
import 'package:intl/intl.dart';
import '../../data/models/ras_models.dart';

abstract final class RasoraFormatters {
  static final NumberFormat _vndFormat = NumberFormat.decimalPattern('vi_VN');

  static String vnd(num amount) => '${_vndFormat.format(amount.round())} đ';

  static String millionVnd(num amount) {
    final millions = amount / 1000000;
    if (millions == millions.roundToDouble()) {
      return '${millions.toInt()} Triệu';
    }
    return '${millions.toStringAsFixed(1).replaceAll('.', ',')} Triệu';
  }

  static String decimal(num value, {int fractionDigits = 1}) {
    return value.toStringAsFixed(fractionDigits).replaceAll('.', ',');
  }

  static bool isValidVnPhone(String phone) {
    final cleaned = phone.replaceAll(RegExp(r'[\s.\-]'), '');
    return RegExp(r'^0[35789]\d{8}$').hasMatch(cleaned);
  }

  static bool isValidEmail(String email) {
    return RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email.trim());
  }

  /// Matches `calcEquipmentWaterVolume` in `web/src/lib/rasEngine.ts`.
  static double calcEquipmentWaterVolume(RasEquipment eq) {
    if (eq.waterLevel <= 0) return 0;
    switch (eq.shape) {
      case EquipmentShape.cylinder:
      case EquipmentShape.drum:
        final r = eq.width / 2;
        return math.pi * r * r * eq.waterLevel;
      case EquipmentShape.coneCylinder:
        final r = eq.width / 2;
        return math.pi * r * r * eq.waterLevel * 0.82;
      case EquipmentShape.box:
      case EquipmentShape.tower:
      case EquipmentShape.pump:
        return eq.width * eq.length * eq.waterLevel;
    }
  }
}
