import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/ras_models.dart';

class RequestSummaryScreen extends StatelessWidget {
  const RequestSummaryScreen({
    super.key,
    required this.requests,
    required this.onCreateRequest,
    required this.onViewDrawing,
  });

  final List<ConsultationRequest> requests;
  final ValueChanged<ConsultationRequest> onCreateRequest;
  final VoidCallback onViewDrawing;

  void _openCreateModal(BuildContext context) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _CreateRequestSheet(onSubmit: onCreateRequest),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Hồ sơ yêu cầu thiết kế RAS',
                    style: textTheme.titleLarge?.copyWith(letterSpacing: 0),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    'Hệ thống tự tính tải lượng NO₂ / NO₃ và đồng bộ PayOS',
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 8),
            ElevatedButton.icon(
              onPressed: () => _openCreateModal(context),
              icon: const Icon(Icons.add_rounded, size: 18),
              label: const Text('Tạo mới'),
            ),
          ],
        ),
        const SizedBox(height: 14),
        ...requests.map(
          (req) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: RasoraCard(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        req.id,
                        style: RasoraTheme.monoStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.brandPrimary,
                        ),
                      ),
                      RasoraStatusBadge(
                        label: req.statusLabel,
                        icon: Icons.check_circle_outline_rounded,
                        tone: RasoraBadgeTone.success,
                        compact: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${req.fishSpecies} · ${req.scaleKg.round()} kg',
                    style: textTheme.titleMedium?.copyWith(letterSpacing: 0),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Diện tích: ${req.areaDimensions} · ${req.waterSource}',
                    style: textTheme.bodySmall,
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 6,
                    children: [
                      RasoraStatusBadge(
                        label: 'NO₂ ~ ${RasoraFormatters.decimal(req.no2EstimateKgDay, fractionDigits: 3)} kg/ngày',
                        icon: Icons.science_outlined,
                        tone: RasoraBadgeTone.info,
                        compact: true,
                      ),
                      RasoraStatusBadge(
                        label: 'NO₃ ~ ${RasoraFormatters.decimal(req.no3EstimateKgDay, fractionDigits: 3)} kg/ngày',
                        icon: Icons.water_outlined,
                        tone: RasoraBadgeTone.aqua,
                        compact: true,
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: RasoraColors.aqua50,
                      borderRadius: BorderRadius.circular(RasoraRadius.md),
                      border: Border.all(color: RasoraColors.borderSubtle),
                    ),
                    child: Text(
                      req.aiTechnicalBrief,
                      style: const TextStyle(
                        fontSize: 12,
                        color: RasoraColors.textSecondary,
                        height: 1.45,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Đã cọc: ${RasoraFormatters.vnd(req.depositPaidVnd)} / ${RasoraFormatters.vnd(req.designFeeVnd)}',
                        style: RasoraTheme.monoStyle(
                          fontSize: 11.5,
                          fontWeight: FontWeight.w700,
                          color: RasoraColors.brandPrimary,
                        ),
                      ),
                      TextButton.icon(
                        onPressed: onViewDrawing,
                        icon: const Icon(Icons.view_in_ar_rounded, size: 16),
                        label: const Text('Mở bản vẽ'),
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
}

class _CreateRequestSheet extends StatefulWidget {
  const _CreateRequestSheet({required this.onSubmit});

  final ValueChanged<ConsultationRequest> onSubmit;

  @override
  State<_CreateRequestSheet> createState() => _CreateRequestSheetState();
}

class _CreateRequestSheetState extends State<_CreateRequestSheet> {
  static const List<String> _speciesOptions = [
    'Cá Chình Bông Nước Ngọt',
    'Cá Lăng Nha Nước Ngọt',
    'Cá Tầm Nước Ngọt',
    'Cá Hồi Vân Nước Ngọt',
  ];

  String _species = _speciesOptions.first;
  double _scaleKg = 450;
  final _areaController = TextEditingController(text: '12m × 10m (120 m²)');
  final _notesController = TextEditingController(text: 'Ưu tiên tự chảy, nguồn điện 1 pha ổn định');

  @override
  void dispose() {
    _areaController.dispose();
    _notesController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final no3 = _scaleKg * 0.0006;
    final no2 = no3 * 0.3;
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;

    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: Container(
        decoration: const BoxDecoration(
          color: RasoraColors.surfaceCard,
          borderRadius: BorderRadius.vertical(top: Radius.circular(RasoraRadius.xl)),
        ),
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Tạo yêu cầu thiết kế mới (0‰)',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0,
                    ),
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: _speciesOptions.map((s) {
                  final active = s == _species;
                  return ChoiceChip(
                    label: Text(s, style: const TextStyle(fontSize: 11.5)),
                    selected: active,
                    selectedColor: RasoraColors.aqua300,
                    onSelected: (_) => setState(() => _species = s),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Sản lượng mục tiêu:', style: TextStyle(fontWeight: FontWeight.w600)),
                  Text(
                    '${_scaleKg.round()} kg',
                    style: RasoraTheme.monoStyle(fontSize: 13, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
              Slider(
                value: _scaleKg,
                min: 100,
                max: 1000,
                divisions: 18,
                activeColor: RasoraColors.brandPrimary,
                onChanged: (v) => setState(() => _scaleKg = v),
              ),
              TextField(
                controller: _areaController,
                decoration: const InputDecoration(labelText: 'Kích thước mặt bằng'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: _notesController,
                decoration: const InputDecoration(labelText: 'Điều kiện đặc thù trang trại'),
              ),
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: RasoraColors.aqua100,
                  borderRadius: BorderRadius.circular(RasoraRadius.md),
                ),
                child: Text(
                  'AI ước tính tải lượng: NO₂ ~ ${RasoraFormatters.decimal(no2, fractionDigits: 3)} kg/ngày · NO₃ ~ ${RasoraFormatters.decimal(no3, fractionDigits: 3)} kg/ngày.',
                  style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
              const SizedBox(height: 14),
              ElevatedButton(
                onPressed: () {
                  widget.onSubmit(
                    ConsultationRequest(
                      id: 'REQ-2026-0${DateTime.now().second % 8 + 2}',
                      customerName: 'Trần Minh Quân',
                      fishSpecies: _species,
                      scaleKg: _scaleKg,
                      areaDimensions: _areaController.text.trim(),
                      budgetVnd: 150000000,
                      waterSource: 'Nước ngọt 100% (0‰)',
                      salinityPpt: 0,
                      specialConditions: _notesController.text.trim(),
                      depositPaidVnd: 1500000,
                      designFeeVnd: 4500000,
                      no2EstimateKgDay: no2,
                      no3EstimateKgDay: no3,
                      aiTechnicalBrief:
                          '${_scaleKg.round()} kg $_species sinh ~${RasoraFormatters.decimal(no3, fractionDigits: 3)} kg NO₃/ngày.',
                      statusLabel: 'Đang chờ Designer nhận',
                      claimedByDesigner: 'Đang phân công',
                      createdAt: 'Vừa tạo',
                    ),
                  );
                  Navigator.of(context).pop();
                },
                child: const Text('Gửi yêu cầu & Cọc PayOS 1.500.000 đ'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
