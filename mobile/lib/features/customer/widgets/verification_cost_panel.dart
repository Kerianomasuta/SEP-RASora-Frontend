import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/ras_models.dart';

class VerificationCostPanel extends StatelessWidget {
  const VerificationCostPanel({
    super.key,
    required this.release,
    required this.onViewBomOrders,
  });

  final ReleasedVersion release;
  final VoidCallback onViewBomOrders;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        RasoraCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Text(
                      'Chứng nhận AI Design Verifier',
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                    ),
                  ),
                  RasoraStatusBadge(
                    label: '${RasoraFormatters.decimal(release.aiScore)} / 100',
                    icon: Icons.verified_user_rounded,
                    tone: RasoraBadgeTone.success,
                    compact: true,
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Kỹ sư thiết kế: ${release.designerName}',
                style: textTheme.bodySmall?.copyWith(
                  fontWeight: FontWeight.w700,
                  color: RasoraColors.brandPrimary,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                release.problemSolvedSummary,
                style: textTheme.bodyMedium?.copyWith(fontSize: 13),
              ),
              const SizedBox(height: 6),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: RasoraColors.aqua50,
                  borderRadius: BorderRadius.circular(RasoraRadius.md),
                  border: Border.all(color: RasoraColors.borderSubtle),
                ),
                child: Text(
                  release.qualitySummary,
                  style: const TextStyle(
                    fontSize: 12,
                    color: RasoraColors.textSecondary,
                    fontWeight: FontWeight.w600,
                  ),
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
                children: [
                  const Icon(Icons.trending_down_rounded, size: 18, color: RasoraColors.brandPrimary),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Dự toán đầu tư (CAPEX) & Vận hành (OPEX)',
                      style: textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _metricBox(
                      title: 'Dự toán CAPEX',
                      value: RasoraFormatters.millionVnd(release.estimatedCapexVnd),
                      sub: 'Tiết kiệm ${RasoraFormatters.millionVnd(release.savedCapexVnd)}',
                      subColor: RasoraColors.success,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _metricBox(
                      title: 'Vận hành OPEX',
                      value: '${RasoraFormatters.decimal(release.monthlyOpexVnd / 1000000)} Tr/tháng',
                      sub: release.powerEfficiencyNote,
                      subColor: RasoraColors.brandPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: onViewBomOrders,
                icon: const Icon(Icons.inventory_2_outlined, size: 17),
                label: Text(
                  'Xem danh mục ${release.snapshotModel.equipments.length} vật tư BOM & Đặt hàng',
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _metricBox({
    required String title,
    required String value,
    required String sub,
    required Color subColor,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: RasoraColors.aqua50,
        borderRadius: BorderRadius.circular(RasoraRadius.md),
        border: Border.all(color: RasoraColors.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(fontSize: 11.5, color: RasoraColors.textMuted),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: RasoraTheme.monoStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: RasoraColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            sub,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: subColor,
            ),
          ),
        ],
      ),
    );
  }
}
