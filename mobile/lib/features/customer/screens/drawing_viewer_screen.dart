import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/ras_models.dart';
import '../widgets/designer_chat_panel.dart';
import '../widgets/feedback_bottom_sheet.dart';
import '../widgets/policy_approval_dialog.dart';
import '../widgets/rasora_drawing_viewport.dart';
import '../widgets/simulation_panel.dart';
import '../widgets/verification_cost_panel.dart';
import '../widgets/zone_pipeline_card.dart';

enum _DrawingSubTab { drawing, simulate, verify, chat }

/// Core Customer Blueprint / Drawing Viewer screen combining:
/// - Release version switcher (A2 vs A1)
/// - Live 2x2 KPI metrics
/// - Interactive 2D/3D Canvas + Equipment Inspector + 3-Zone diagram
/// - Biological Load Simulation & AI Stress Tests
/// - AI Design Verifier & CAPEX/OPEX summary
/// - Designer Chat & Sticky Thumb-Zone Approval Bar
class DrawingViewerScreen extends StatefulWidget {
  const DrawingViewerScreen({
    super.key,
    required this.releases,
    required this.activeRelease,
    required this.messages,
    required this.onSelectRelease,
    required this.onSubmitFeedback,
    required this.onAcceptRelease,
    required this.onSendChatMessage,
    required this.onNavigateToOrders,
  });

  final List<ReleasedVersion> releases;
  final ReleasedVersion activeRelease;
  final List<ChatMessage> messages;
  final ValueChanged<String> onSelectRelease;
  final void Function(String releaseId, String category, String message) onSubmitFeedback;
  final ValueChanged<String> onAcceptRelease;
  final ValueChanged<String> onSendChatMessage;
  final VoidCallback onNavigateToOrders;

  @override
  State<DrawingViewerScreen> createState() => _DrawingViewerScreenState();
}

class _DrawingViewerScreenState extends State<DrawingViewerScreen> {
  _DrawingSubTab _subTab = _DrawingSubTab.drawing;
  late String _selectedEquipmentId;
  late double _biomassKg;
  late double _feedPercent;

  @override
  void initState() {
    super.initState();
    _syncFromRelease();
  }

  @override
  void didUpdateWidget(covariant DrawingViewerScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.activeRelease.id != widget.activeRelease.id) {
      _syncFromRelease();
    }
  }

  void _syncFromRelease() {
    final equipments = widget.activeRelease.snapshotModel.equipments;
    _selectedEquipmentId = equipments.isNotEmpty ? equipments.first.id : '';
    _biomassKg = widget.activeRelease.snapshotModel.fishLoad.targetBiomassKg;
    _feedPercent = widget.activeRelease.snapshotModel.fishLoad.feedRatePct;
  }

  double get _totalTankWaterVolumeM3 {
    double total = 0;
    for (final eq in widget.activeRelease.snapshotModel.equipments) {
      if (eq.category == EquipmentCategory.tank && eq.type != EquipmentType.pumpSump) {
        total += RasoraFormatters.calcEquipmentWaterVolume(eq);
      }
    }
    return total > 0 ? total : 14.2;
  }

  void _openFeedbackSheet() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => FeedbackBottomSheet(
        versionTag: widget.activeRelease.versionTag,
        onSubmit: (category, message) {
          widget.onSubmitFeedback(widget.activeRelease.id, category, message);
        },
      ),
    );
  }

  void _openPolicyApproval() {
    showDialog<void>(
      context: context,
      builder: (_) => PolicyApprovalDialog(
        release: widget.activeRelease,
        biomassKg: _biomassKg,
        onConfirmApprove: () {
          widget.onAcceptRelease(widget.activeRelease.id);
          widget.onNavigateToOrders();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final release = widget.activeRelease;
    final tankVol = _totalTankWaterVolumeM3;
    final density = _biomassKg / tankVol;
    final dailyFeed = (_biomassKg * _feedPercent) / 100;
    final dailyTanGrams = dailyFeed * 30;

    return Column(
      children: [
        Expanded(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(14, 12, 14, 20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                _buildReleaseHeader(release),
                const SizedBox(height: 12),
                _buildKpiGrid(
                  tankVol: tankVol,
                  density: density,
                  dailyFeed: dailyFeed,
                  dailyTanGrams: dailyTanGrams,
                  aiScore: release.aiScore,
                ),
                const SizedBox(height: 14),
                _buildSubTabBar(),
                const SizedBox(height: 12),
                AnimatedSwitcher(
                  duration: const Duration(milliseconds: 200),
                  child: switch (_subTab) {
                    _DrawingSubTab.drawing => Column(
                        key: ValueKey('tab_drawing_${release.id}'),
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          RasoraDrawingViewport(
                            model: release.snapshotModel,
                            selectedEquipmentId: _selectedEquipmentId,
                            onSelectEquipment: (id) => setState(() => _selectedEquipmentId = id),
                          ),
                          const SizedBox(height: 12),
                          ZonePipelineCard(zones: release.zones),
                        ],
                      ),
                    _DrawingSubTab.simulate => SimulationPanel(
                        key: const ValueKey('tab_simulate'),
                        biomassKg: _biomassKg,
                        feedPercent: _feedPercent,
                        onBiomassChanged: (v) => setState(() => _biomassKg = v),
                        onFeedPercentChanged: (v) => setState(() => _feedPercent = v),
                        simulations: release.simulations,
                      ),
                    _DrawingSubTab.verify => VerificationCostPanel(
                        key: const ValueKey('tab_verify'),
                        release: release,
                        onViewBomOrders: widget.onNavigateToOrders,
                      ),
                    _DrawingSubTab.chat => DesignerChatPanel(
                        key: const ValueKey('tab_chat'),
                        releases: widget.releases,
                        activeReleaseId: release.id,
                        onSelectRelease: widget.onSelectRelease,
                        messages: widget.messages,
                        onSendMessage: widget.onSendChatMessage,
                      ),
                  },
                ),
              ],
            ),
          ),
        ),
        _buildStickyActionBar(release),
      ],
    );
  }

  Widget _buildReleaseHeader(ReleasedVersion release) {
    final (String statusLabel, RasoraBadgeTone tone, IconData icon) = switch (release.status) {
      ReleaseStatus.accepted => ('Đã nghiệm thu', RasoraBadgeTone.success, Icons.check_circle_rounded),
      ReleaseStatus.revisionRequested => ('Yêu cầu chỉnh sửa', RasoraBadgeTone.warning, Icons.edit_note_rounded),
      ReleaseStatus.pendingReview => ('Chờ khách hàng duyệt', RasoraBadgeTone.aqua, Icons.schedule_rounded),
    };

    return RasoraCard(
      padding: const EdgeInsets.all(14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      release.snapshotModel.name,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0,
                          ),
                    ),
                    const SizedBox(height: 3),
                    Text(
                      'Designer: ${release.designerName}',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              RasoraStatusBadge(
                label: statusLabel,
                icon: icon,
                tone: tone,
                compact: true,
              ),
            ],
          ),
          const SizedBox(height: 10),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: widget.releases.map((rel) {
                final active = rel.id == release.id;
                return Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: InkWell(
                    key: Key('release_pill_${rel.versionTag}'),
                    onTap: () => widget.onSelectRelease(rel.id),
                    borderRadius: BorderRadius.circular(RasoraRadius.pill),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 180),
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                      decoration: BoxDecoration(
                        color: active ? RasoraColors.aqua300 : RasoraColors.aqua50,
                        borderRadius: BorderRadius.circular(RasoraRadius.pill),
                        border: Border.all(
                          color: active ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
                          width: active ? 1.4 : 1,
                        ),
                      ),
                      child: Text(
                        'Bản ${rel.versionTag} (${rel.snapshotModel.equipments.length} thiết bị)',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildKpiGrid({
    required double tankVol,
    required double density,
    required double dailyFeed,
    required double dailyTanGrams,
    required double aiScore,
  }) {
    return Column(
      children: [
        Row(
          children: [
            Expanded(
              child: _kpiTile(
                value: '${RasoraFormatters.decimal(tankVol)} m³',
                label: 'Tổng thể tích bể nuôi',
                accent: RasoraColors.textPrimary,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _kpiTile(
                value: '${_biomassKg.round()} kg',
                label: 'Mật độ ${RasoraFormatters.decimal(density)} kg/m³',
                accent: RasoraColors.textPrimary,
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: _kpiTile(
                value: '20 m³/h',
                label: 'AI đạt ${RasoraFormatters.decimal(aiScore)}/100',
                accent: RasoraColors.success,
              ),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: _kpiTile(
                value: '${RasoraFormatters.decimal(dailyTanGrams)} g/ngày',
                label: '${RasoraFormatters.decimal(dailyFeed)} kg thức ăn/ngày',
                accent: RasoraColors.textPrimary,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _kpiTile({
    required String value,
    required String label,
    required Color accent,
  }) {
    return RasoraCard(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      borderRadius: RasoraRadius.md,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            value,
            style: RasoraTheme.monoStyle(
              fontSize: 15,
              fontWeight: FontWeight.w800,
              color: RasoraColors.textPrimary,
            ),
          ),
          const SizedBox(height: 2),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: accent == RasoraColors.success ? RasoraColors.success : RasoraColors.textMuted,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSubTabBar() {
    const tabs = [
      (_DrawingSubTab.drawing, '01 · Bản vẽ'),
      (_DrawingSubTab.simulate, '02 · Mô phỏng'),
      (_DrawingSubTab.verify, '03 · Kiểm định'),
      (_DrawingSubTab.chat, '04 · Trao đổi'),
    ];
    return Container(
      decoration: const BoxDecoration(
        border: Border(bottom: BorderSide(color: RasoraColors.borderSubtle)),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: tabs.map((entry) {
            final (tab, label) = entry;
            final active = _subTab == tab;
            return InkWell(
              onTap: () => setState(() => _subTab = tab),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                decoration: BoxDecoration(
                  border: Border(
                    bottom: BorderSide(
                      color: active ? RasoraColors.brandPrimary : Colors.transparent,
                      width: 2.5,
                    ),
                  ),
                ),
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 12.5,
                    fontWeight: active ? FontWeight.w800 : FontWeight.w600,
                    color: active ? RasoraColors.brandPrimary : RasoraColors.textMuted,
                    letterSpacing: 0,
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildStickyActionBar(ReleasedVersion release) {
    final isAccepted = release.status == ReleaseStatus.accepted;
    return RasoraGlassSurface(
      borderRadius: 0,
      fillAlpha: 0.94,
      padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
      child: Row(
        children: [
          Expanded(
            child: OutlinedButton.icon(
              key: const Key('action_request_changes'),
              onPressed: _openFeedbackSheet,
              icon: const Icon(Icons.edit_note_rounded, size: 18),
              label: const Text('Yêu cầu sửa'),
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: ElevatedButton.icon(
              key: const Key('action_approve_drawing'),
              onPressed: isAccepted ? widget.onNavigateToOrders : _openPolicyApproval,
              icon: Icon(
                isAccepted ? Icons.shopping_bag_outlined : Icons.check_circle_outline_rounded,
                size: 18,
              ),
              label: Text(isAccepted ? 'Xem đơn BOM' : 'Đồng ý bản vẽ'),
            ),
          ),
        ],
      ),
    );
  }
}
