import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/auth_models.dart';
import '../../../data/models/ras_models.dart';

class DesignerChatPanel extends StatefulWidget {
  const DesignerChatPanel({
    super.key,
    required this.releases,
    required this.activeReleaseId,
    required this.onSelectRelease,
    required this.messages,
    required this.onSendMessage,
  });

  final List<ReleasedVersion> releases;
  final String activeReleaseId;
  final ValueChanged<String> onSelectRelease;
  final List<ChatMessage> messages;
  final ValueChanged<String> onSendMessage;

  @override
  State<DesignerChatPanel> createState() => _DesignerChatPanelState();
}

class _DesignerChatPanelState extends State<DesignerChatPanel> {
  final _chatController = TextEditingController();

  @override
  void dispose() {
    _chatController.dispose();
    super.dispose();
  }

  void _send() {
    final text = _chatController.text.trim();
    if (text.isEmpty) return;
    widget.onSendMessage(text);
    _chatController.clear();
  }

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
              Text(
                'Lịch sử phiên bản bàn giao',
                style: textTheme.titleSmall?.copyWith(
                  fontWeight: FontWeight.w800,
                  color: RasoraColors.textPrimary,
                ),
              ),
              const SizedBox(height: 10),
              ...widget.releases.map((rel) {
                final active = rel.id == widget.activeReleaseId;
                final (String label, RasoraBadgeTone tone, IconData icon) = switch (rel.status) {
                  ReleaseStatus.accepted => ('Đã duyệt', RasoraBadgeTone.success, Icons.check_circle_rounded),
                  ReleaseStatus.revisionRequested => ('Yêu cầu sửa', RasoraBadgeTone.warning, Icons.edit_note_rounded),
                  ReleaseStatus.pendingReview => ('Chờ duyệt', RasoraBadgeTone.aqua, Icons.schedule_rounded),
                };
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: InkWell(
                    onTap: () => widget.onSelectRelease(rel.id),
                    borderRadius: BorderRadius.circular(RasoraRadius.md),
                    child: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: active ? RasoraColors.aqua100.withValues(alpha: 0.7) : RasoraColors.aqua50,
                        borderRadius: BorderRadius.circular(RasoraRadius.md),
                        border: Border.all(
                          color: active ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
                          width: active ? 1.4 : 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  'Bản ${rel.versionTag} · ${rel.releasedAt}',
                                  style: const TextStyle(
                                    fontSize: 12.5,
                                    fontWeight: FontWeight.w800,
                                    color: RasoraColors.textPrimary,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  rel.problemSolvedSummary,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                    fontSize: 11.5,
                                    color: RasoraColors.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          RasoraStatusBadge(
                            label: label,
                            icon: icon,
                            tone: tone,
                            compact: true,
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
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
                  Row(
                    children: [
                      const Icon(Icons.forum_outlined, size: 17, color: RasoraColors.brandPrimary),
                      const SizedBox(width: 6),
                      Text(
                        'Trao đổi với Designer',
                        style: textTheme.titleSmall?.copyWith(
                          fontWeight: FontWeight.w800,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                  Text(
                    'REQ-2026-01',
                    style: RasoraTheme.monoStyle(
                      fontSize: 10.5,
                      color: RasoraColors.brandPrimary,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              ...widget.messages.map((m) {
                final isCustomer = m.senderRole == UserRole.customer;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Column(
                    crossAxisAlignment: isCustomer ? CrossAxisAlignment.end : CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${m.senderName} · ${m.createdAt}',
                        style: const TextStyle(
                          fontSize: 10.5,
                          fontWeight: FontWeight.w700,
                          color: RasoraColors.textMuted,
                        ),
                      ),
                      const SizedBox(height: 3),
                      Container(
                        constraints: const BoxConstraints(maxWidth: 290),
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
                        decoration: BoxDecoration(
                          color: isCustomer ? RasoraColors.aqua300 : RasoraColors.aqua50,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: isCustomer ? RasoraColors.aqua400 : RasoraColors.borderSubtle,
                          ),
                        ),
                        child: Text(
                          m.text,
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: RasoraColors.textPrimary,
                            height: 1.4,
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              }),
              const SizedBox(height: 6),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _chatController,
                      onSubmitted: (_) => _send(),
                      decoration: const InputDecoration(
                        hintText: 'Nhắn tin cho Designer...',
                        contentPadding: EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  ElevatedButton(
                    onPressed: _send,
                    style: ElevatedButton.styleFrom(
                      minimumSize: const Size(52, 48),
                      padding: const EdgeInsets.symmetric(horizontal: 14),
                    ),
                    child: const Icon(Icons.send_rounded, size: 18),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}
