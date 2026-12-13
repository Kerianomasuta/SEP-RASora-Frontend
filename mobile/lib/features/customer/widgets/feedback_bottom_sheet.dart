import 'package:flutter/material.dart';
import '../../../core/theme/rasora_tokens.dart';

class FeedbackBottomSheet extends StatefulWidget {
  const FeedbackBottomSheet({
    super.key,
    required this.versionTag,
    required this.onSubmit,
  });

  final String versionTag;
  final void Function(String category, String message) onSubmit;

  @override
  State<FeedbackBottomSheet> createState() => _FeedbackBottomSheetState();
}

class _FeedbackBottomSheetState extends State<FeedbackBottomSheet> {
  static const List<String> _categories = [
    'Bố trí vị trí bể nuôi',
    'Cao độ đáy & Tự chảy',
    'Công suất lọc vi sinh',
    'Đường ống tuần hoàn',
    'Dự toán đầu tư',
  ];

  String _selectedCategory = _categories.first;
  final _notesController = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _notesController.dispose();
    super.dispose();
  }

  void _handleSubmit() {
    final text = _notesController.text.trim();
    if (text.isEmpty) {
      setState(() => _error = 'Vui lòng mô tả điểm cần chỉnh sửa để Designer xử lý chính xác.');
      return;
    }
    widget.onSubmit(_selectedCategory, text);
    Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewInsetsOf(context).bottom;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.85;
    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: maxHeight),
        child: Container(
          decoration: const BoxDecoration(
            color: RasoraColors.surfaceCard,
            borderRadius: BorderRadius.vertical(top: Radius.circular(RasoraRadius.xl)),
            border: Border(top: BorderSide(color: RasoraColors.borderSubtle)),
          ),
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 24),
          child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Center(
                child: Container(
                  width: 42,
                  height: 4,
                  decoration: BoxDecoration(
                    color: RasoraColors.borderSubtle,
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'Yêu cầu chỉnh sửa Bản ${widget.versionTag}',
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0,
                              ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Designer sẽ cập nhật bản vẽ 2D/3D và chạy lại AI Verifier',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                  IconButton(
                    onPressed: () => Navigator.of(context).pop(),
                    icon: const Icon(Icons.close_rounded),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: _categories.map((cat) {
                  final active = cat == _selectedCategory;
                  return InkWell(
                    onTap: () => setState(() => _selectedCategory = cat),
                    borderRadius: BorderRadius.circular(RasoraRadius.sm),
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                      decoration: BoxDecoration(
                        color: active ? RasoraColors.aqua300 : RasoraColors.aqua50,
                        borderRadius: BorderRadius.circular(RasoraRadius.sm),
                        border: Border.all(
                          color: active ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
                        ),
                      ),
                      child: Text(
                        cat,
                        style: TextStyle(
                          fontSize: 11.5,
                          fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 12),
              TextField(
                key: const Key('feedback_notes_field'),
                controller: _notesController,
                maxLines: 3,
                onChanged: (_) {
                  if (_error != null) setState(() => _error = null);
                },
                decoration: InputDecoration(
                  hintText: 'VD: Dịch bể T-02 sang phải 1m để chừa lối đi bảo trì...',
                  errorText: _error,
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.of(context).pop(),
                      child: const Text('Hủy'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton.icon(
                      key: const Key('feedback_submit_button'),
                      onPressed: _handleSubmit,
                      icon: const Icon(Icons.send_rounded, size: 17),
                      label: const Text('Gửi phản hồi'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    ),
    );
  }
}
