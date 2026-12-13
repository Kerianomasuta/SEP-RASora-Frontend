import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/auth_models.dart';
import '../../../data/models/ras_models.dart';

class OrdersBomScreen extends StatelessWidget {
  const OrdersBomScreen({
    super.key,
    required this.session,
    required this.activeRelease,
    required this.orders,
    required this.onPlaceBomOrder,
  });

  final UserSession session;
  final ReleasedVersion activeRelease;
  final List<OrderRecord> orders;
  final VoidCallback onPlaceBomOrder;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final equipments = activeRelease.snapshotModel.equipments;
    final componentsTotal = equipments.fold<int>(0, (sum, e) => sum + e.unitPrice);
    const designFee = 4500000;
    const depositPaid = 1500000;
    const balanceDue = designFee - depositPaid;
    final grandTotal = componentsTotal + balanceDue;
    final canOrder = activeRelease.status == ReleaseStatus.accepted;

    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
      children: [
        Text(
          'Báo giá linh kiện (BOM) · Bản ${activeRelease.versionTag}',
          style: textTheme.titleLarge?.copyWith(letterSpacing: 0),
        ),
        const SizedBox(height: 4),
        Text(
          'Đồng bộ trực tiếp từ bản vẽ kỹ thuật đã xuất và trừ cọc thiết kế PayOS.',
          style: textTheme.bodySmall,
        ),
        const SizedBox(height: 12),
        RasoraCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 6,
                alignment: WrapAlignment.spaceBetween,
                children: [
                  const RasoraStatusBadge(
                    label: 'Kho Củ Chi (4,2 km)',
                    icon: Icons.location_on_outlined,
                    tone: RasoraBadgeTone.aqua,
                    compact: true,
                  ),
                  RasoraStatusBadge(
                    label: canOrder ? 'Bản vẽ đã duyệt' : 'Chờ duyệt bản vẽ',
                    icon: canOrder ? Icons.check_circle_rounded : Icons.lock_outline_rounded,
                    tone: canOrder ? RasoraBadgeTone.success : RasoraBadgeTone.warning,
                    compact: true,
                  ),
                ],
              ),
              const SizedBox(height: 12),
              ...equipments.map(
                (eq) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    children: [
                      Container(
                        width: 30,
                        height: 30,
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          color: eq.accentColor.withValues(alpha: 0.14),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          eq.code,
                          style: RasoraTheme.monoStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w800,
                            color: eq.accentColor,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              eq.name,
                              style: const TextStyle(
                                fontSize: 12.5,
                                fontWeight: FontWeight.w700,
                                color: RasoraColors.textPrimary,
                              ),
                            ),
                            Text(
                              eq.sku,
                              style: RasoraTheme.monoStyle(
                                fontSize: 10.5,
                                color: RasoraColors.textMuted,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        RasoraFormatters.vnd(eq.unitPrice),
                        style: RasoraTheme.monoStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const Divider(height: 20),
              _summaryRow('Tổng thiết bị (${equipments.length} món)', RasoraFormatters.vnd(componentsTotal)),
              const SizedBox(height: 4),
              _summaryRow('Phí thiết kế còn lại (đã trừ cọc 1,5 Tr)', RasoraFormatters.vnd(balanceDue)),
              const SizedBox(height: 6),
              Row(
                children: [
                  const Expanded(
                    child: Text(
                      'Tổng thanh toán PayOS',
                      style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    RasoraFormatters.vnd(grandTotal),
                    style: RasoraTheme.monoStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                      color: RasoraColors.brandPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              ElevatedButton.icon(
                onPressed: canOrder ? onPlaceBomOrder : null,
                icon: const Icon(Icons.payment_rounded, size: 18),
                label: Text(
                  canOrder
                      ? 'Đặt hàng & Thanh toán PayOS'
                      : 'Hãy nghiệm thu Bản ${activeRelease.versionTag} trước khi đặt',
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 18),
        Text(
          'Đơn hàng đang theo dõi (${orders.length})',
          style: textTheme.titleMedium?.copyWith(letterSpacing: 0),
        ),
        const SizedBox(height: 10),
        ...orders.map(
          (o) => Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: RasoraCard(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Text(
                        '${o.id} · Bản ${o.versionTag}',
                        style: RasoraTheme.monoStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.brandPrimary,
                        ),
                      ),
                      RasoraStatusBadge(
                        label: o.shippingStatusLabel,
                        icon: Icons.local_shipping_outlined,
                        tone: RasoraBadgeTone.info,
                        compact: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Text(
                    '${o.nearestWarehouse} · Mã vận đơn ${o.trackingCode}',
                    style: textTheme.bodySmall,
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Giao tới: ${o.address}',
                    style: const TextStyle(fontSize: 12, color: RasoraColors.textSecondary),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          o.paymentStatusLabel,
                          style: const TextStyle(
                            fontSize: 11.5,
                            fontWeight: FontWeight.w700,
                            color: RasoraColors.success,
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        RasoraFormatters.vnd(o.totalAmount),
                        style: RasoraTheme.monoStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }

  Widget _summaryRow(String label, String value) {
    return Row(
      children: [
        Expanded(
          child: Text(label, style: const TextStyle(fontSize: 12, color: RasoraColors.textMuted)),
        ),
        const SizedBox(width: 8),
        Text(
          value,
          style: RasoraTheme.monoStyle(
            fontSize: 12,
            fontWeight: FontWeight.w700,
            color: RasoraColors.textSecondary,
          ),
        ),
      ],
    );
  }
}
