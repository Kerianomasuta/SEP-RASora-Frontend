import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/ras_models.dart';

class ZonePipelineCard extends StatefulWidget {
  const ZonePipelineCard({
    super.key,
    required this.zones,
  });

  final List<ZoneSummary> zones;

  @override
  State<ZonePipelineCard> createState() => _ZonePipelineCardState();
}

class _ZonePipelineCardState extends State<ZonePipelineCard> {
  int _selectedIndex = 1;

  @override
  Widget build(BuildContext context) {
    if (widget.zones.isEmpty) return const SizedBox.shrink();
    final safeIdx = _selectedIndex.clamp(0, widget.zones.length - 1);
    final zone = widget.zones[safeIdx];

    return RasoraCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  'Sơ đồ dây chuyền 3 phân khu',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                ),
              ),
              const RasoraStatusBadge(
                label: 'AI Verifier đạt chuẩn',
                icon: Icons.verified_rounded,
                tone: RasoraBadgeTone.success,
                compact: true,
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: List.generate(widget.zones.length, (i) {
              final z = widget.zones[i];
              final active = i == safeIdx;
              return Expanded(
                child: Padding(
                  padding: EdgeInsets.only(right: i == widget.zones.length - 1 ? 0 : 6),
                  child: InkWell(
                    onTap: () => setState(() => _selectedIndex = i),
                    borderRadius: BorderRadius.circular(RasoraRadius.md),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 9),
                      decoration: BoxDecoration(
                        color: active ? RasoraColors.aqua300 : RasoraColors.aqua50,
                        borderRadius: BorderRadius.circular(RasoraRadius.md),
                        border: Border.all(
                          color: active ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
                          width: active ? 1.4 : 1,
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            z.shortTitle,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w800,
                              color: active ? RasoraColors.textPrimary : RasoraColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            z.shortSub,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: RasoraTheme.monoStyle(
                              fontSize: 9.5,
                              fontWeight: FontWeight.w600,
                              color: active ? RasoraColors.aqua800 : RasoraColors.textMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              );
            }),
          ),
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: RasoraColors.aqua100.withValues(alpha: 0.65),
              borderRadius: BorderRadius.circular(RasoraRadius.md),
              border: Border.all(color: RasoraColors.aqua200),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Expanded(
                      child: Text(
                        zone.fullName,
                        style: const TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ),
                    Text(
                      zone.flowRate,
                      style: RasoraTheme.monoStyle(
                        fontSize: 10.5,
                        fontWeight: FontWeight.w700,
                        color: RasoraColors.brandPrimary,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 4),
                Text(
                  zone.capacity,
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w700,
                    color: RasoraColors.brandPrimary,
                  ),
                ),
                const SizedBox(height: 6),
                ...zone.equipments.map(
                  (item) => Padding(
                    padding: const EdgeInsets.only(top: 3),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Padding(
                          padding: EdgeInsets.only(top: 5),
                          child: Icon(Icons.circle, size: 5, color: RasoraColors.brandPrimary),
                        ),
                        const SizedBox(width: 6),
                        Expanded(
                          child: Text(
                            item,
                            style: const TextStyle(
                              fontSize: 12,
                              color: RasoraColors.textSecondary,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
