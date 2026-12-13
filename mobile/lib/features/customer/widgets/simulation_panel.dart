import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/ras_models.dart';

class SimulationPanel extends StatelessWidget {
  const SimulationPanel({
    super.key,
    required this.biomassKg,
    required this.feedPercent,
    required this.onBiomassChanged,
    required this.onFeedPercentChanged,
    required this.simulations,
  });

  final double biomassKg;
  final double feedPercent;
  final ValueChanged<double> onBiomassChanged;
  final ValueChanged<double> onFeedPercentChanged;
  final List<AiStressScenario> simulations;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final dailyFeedKg = (biomassKg * feedPercent) / 100;
    final dailyTanGrams = dailyFeedKg * 30;
    final oxygenNeededKgDay = (biomassKg * 300 * 24) / 1000000;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RasoraCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Cấu hình nuôi & Tải sinh học (Nước ngọt 0‰)',
                style: textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: RasoraColors.textPrimary,
                ),
              ),
              const SizedBox(height: 12),
              _sliderRow(
                context,
                label: 'Sinh khối mục tiêu',
                valueText: '${biomassKg.round()} kg',
                value: biomassKg,
                min: 150,
                max: 600,
                divisions: 45,
                onChanged: onBiomassChanged,
              ),
              const SizedBox(height: 8),
              _sliderRow(
                context,
                label: 'Tỷ lệ thức ăn (% sinh khối/ngày)',
                valueText: '${RasoraFormatters.decimal(feedPercent)}%',
                value: feedPercent,
                min: 0.8,
                max: 3.5,
                divisions: 27,
                onChanged: onFeedPercentChanged,
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: RasoraColors.aqua100.withValues(alpha: 0.7),
                  borderRadius: BorderRadius.circular(RasoraRadius.md),
                  border: Border.all(color: RasoraColors.aqua200),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Kết quả ước tính tức thời:',
                      style: textTheme.labelMedium?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.brandPrimary,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      '• Thức ăn: ${RasoraFormatters.decimal(dailyFeedKg)} kg/ngày  ·  TAN-N: ${RasoraFormatters.decimal(dailyTanGrams)} g/ngày',
                      style: const TextStyle(fontSize: 12, color: RasoraColors.textPrimary),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '• Nhu cầu Oxy tiêu chuẩn: ${RasoraFormatters.decimal(oxygenNeededKgDay, fractionDigits: 2)} kg O₂/ngày (AB-01 cấp 5,5 kg/ngày)',
                      style: const TextStyle(fontSize: 12, color: RasoraColors.textSecondary),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        RasoraCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Row(
                      children: [
                        const Icon(Icons.auto_awesome_rounded, size: 17, color: RasoraColors.brandPrimary),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            'AI Stress Test (Tình huống sự cố)',
                            style: textTheme.titleSmall?.copyWith(
                              fontWeight: FontWeight.w800,
                              color: RasoraColors.textPrimary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const RasoraStatusBadge(
                    label: 'Đạt 100%',
                    icon: Icons.check_circle_rounded,
                    tone: RasoraBadgeTone.success,
                    compact: true,
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ...simulations.map(
                (sim) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: RasoraColors.aqua50,
                      borderRadius: BorderRadius.circular(RasoraRadius.md),
                      border: Border.all(color: RasoraColors.borderSubtle),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Expanded(
                              child: Text(
                                sim.scenario,
                                style: const TextStyle(
                                  fontSize: 12.5,
                                  fontWeight: FontWeight.w700,
                                  color: RasoraColors.textPrimary,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            RasoraStatusBadge(
                              label: '${sim.statusLabel} · ${sim.recoveryTime}',
                              icon: Icons.shield_outlined,
                              tone: sim.statusLabel == 'Cần lưu ý'
                                  ? RasoraBadgeTone.warning
                                  : RasoraBadgeTone.success,
                              compact: true,
                            ),
                          ],
                        ),
                        const SizedBox(height: 5),
                        Text(
                          sim.actionTaken,
                          style: const TextStyle(
                            fontSize: 12,
                            color: RasoraColors.textMuted,
                            height: 1.4,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _sliderRow(
    BuildContext context, {
    required String label,
    required String valueText,
    required double value,
    required double min,
    required double max,
    required int divisions,
    required ValueChanged<double> onChanged,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              label,
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    fontWeight: FontWeight.w600,
                    color: RasoraColors.textSecondary,
                  ),
            ),
            Text(
              valueText,
              style: RasoraTheme.monoStyle(
                fontSize: 12.5,
                fontWeight: FontWeight.w800,
                color: RasoraColors.brandPrimary,
              ),
            ),
          ],
        ),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            activeTrackColor: RasoraColors.brandPrimary,
            inactiveTrackColor: RasoraColors.aqua100,
            thumbColor: RasoraColors.aqua300,
            overlayColor: RasoraColors.aqua300.withValues(alpha: 0.25),
          ),
          child: Slider(
            value: value.clamp(min, max),
            min: min,
            max: max,
            divisions: divisions,
            onChanged: onChanged,
          ),
        ),
      ],
    );
  }
}
