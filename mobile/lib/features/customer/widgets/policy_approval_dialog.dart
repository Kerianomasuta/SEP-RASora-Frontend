import 'package:flutter/material.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../data/models/ras_models.dart';

class PolicyApprovalDialog extends StatefulWidget {
  const PolicyApprovalDialog({
    super.key,
    required this.release,
    required this.biomassKg,
    required this.onConfirmApprove,
  });

  final ReleasedVersion release;
  final double biomassKg;
  final VoidCallback onConfirmApprove;

  @override
  State<PolicyApprovalDialog> createState() => _PolicyApprovalDialogState();
}

class _PolicyApprovalDialogState extends State<PolicyApprovalDialog> {
  final _scrollController = ScrollController();
  bool _hasScrolledToBottom = false;
  bool _accepted = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_checkScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) => _checkScroll());
  }

  void _checkScroll() {
    if (!_scrollController.hasClients) return;
    final pos = _scrollController.position;
    if (pos.maxScrollExtent <= 0 || pos.pixels >= pos.maxScrollExtent - 12) {
      if (!_hasScrolledToBottom) {
        setState(() => _hasScrolledToBottom = true);
      }
    }
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Dialog(
      backgroundColor: RasoraColors.surfaceCard,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(RasoraRadius.xl),
        side: const BorderSide(color: RasoraColors.borderSubtle),
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const Icon(Icons.description_outlined, color: RasoraColors.brandPrimary, size: 20),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Điều khoản & Nghiệm thu Bản ${widget.release.versionTag}',
                    style: textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0,
                    ),
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Container(
              height: 165,
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: RasoraColors.aqua50,
                borderRadius: BorderRadius.circular(RasoraRadius.md),
                border: Border.all(color: RasoraColors.borderSubtle),
              ),
              child: Scrollbar(
                controller: _scrollController,
                thumbVisibility: true,
                child: SingleChildScrollView(
                  key: const Key('policy_scroll_view'),
                  controller: _scrollController,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        '1. Xác nhận thông số mô hình 2D/3D RASora',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Hệ thống nước ngọt 0‰ gồm ${widget.release.snapshotModel.equipments.length} thiết bị và ${widget.release.snapshotModel.pipes.length} tuyến ống đã được AI Design Verifier kiểm định đạt ${widget.release.aiScore}/100.',
                        style: const TextStyle(fontSize: 12, color: RasoraColors.textSecondary, height: 1.45),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        '2. Cam kết vận hành đúng tải sinh học',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        'Khách hàng cam kết vận hành trong ngưỡng sinh khối thiết kế (${widget.biomassKg.round()} kg), duy trì bảo trì định kỳ lọc trống Drum Filter DF-01 và giá thể vi sinh MBBR BF-01.',
                        style: const TextStyle(fontSize: 12, color: RasoraColors.textSecondary, height: 1.45),
                      ),
                      const SizedBox(height: 10),
                      const Text(
                        '3. Chuyển tiếp sang Báo giá & Đặt hàng BOM',
                        style: TextStyle(
                          fontSize: 12.5,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Sau khi nghiệm thu, hệ thống tự động trừ tiền cọc thiết kế đã thanh toán qua PayOS vào đơn hàng thiết bị.',
                        style: TextStyle(fontSize: 12, color: RasoraColors.textSecondary, height: 1.45),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            InkWell(
              onTap: _hasScrolledToBottom ? () => setState(() => _accepted = !_accepted) : null,
              borderRadius: BorderRadius.circular(RasoraRadius.sm),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Checkbox(
                    value: _accepted,
                    activeColor: RasoraColors.brandPrimary,
                    onChanged: _hasScrolledToBottom
                        ? (v) => setState(() => _accepted = v ?? false)
                        : null,
                  ),
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text(
                        'Tôi đã đọc kỹ thông số kỹ thuật bản vẽ và đồng ý nghiệm thu để đặt hàng thiết bị.',
                        style: TextStyle(
                          fontSize: 12,
                          color: _hasScrolledToBottom ? RasoraColors.textPrimary : RasoraColors.textMuted,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            if (!_hasScrolledToBottom)
              const Padding(
                padding: EdgeInsets.only(left: 12, bottom: 8),
                child: Text(
                  'Cuộn xuống cuối khung điều khoản để mở khóa ô xác nhận.',
                  style: TextStyle(
                    fontSize: 11,
                    color: RasoraColors.warning,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            const SizedBox(height: 8),
            ElevatedButton.icon(
              key: const Key('policy_confirm_button'),
              onPressed: _accepted
                  ? () {
                      Navigator.of(context).pop();
                      widget.onConfirmApprove();
                    }
                  : null,
              icon: const Icon(Icons.check_circle_rounded, size: 18),
              label: const Text('Xác nhận nghiệm thu & Xem BOM'),
            ),
          ],
        ),
      ),
    );
  }
}
