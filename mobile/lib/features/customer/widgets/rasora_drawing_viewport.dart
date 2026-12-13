import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../../../core/theme/rasora_theme.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../data/models/ras_models.dart';
import 'rasora_three_webview.dart';

enum DrawingViewMode { threeD, plan2D }

enum ViewportCameraMode { persp, top2d, front }

class _ProjectedPoint {
  const _ProjectedPoint(this.sx, this.sy, this.depth);
  final double sx;
  final double sy;
  final double depth;

  Offset get offset => Offset(sx, sy);
}

class _BlueprintProjector {
  _BlueprintProjector({
    required this.size,
    required this.model,
    required this.cameraMode,
    required this.yawDeg,
    required this.pitchDeg,
    required this.zoom,
    required this.pan2d,
  });

  final Size size;
  final RasModel model;
  final ViewportCameraMode cameraMode;
  final double yawDeg;
  final double pitchDeg;
  final double zoom;
  final Offset pan2d;

  double get halfW => model.floorWidthM / 2;
  double get halfL => model.floorLengthM / 2;

  double get _baseScale {
    if (cameraMode == ViewportCameraMode.top2d) {
      final sx = (size.width - 48) / model.floorWidthM;
      final sy = (size.height - 76) / model.floorLengthM;
      return math.min(sx, sy) * zoom;
    }
    return math.min(size.width / 17.5, size.height / 11.2) * zoom;
  }

  double get scale => _baseScale;

  _ProjectedPoint project(double floorX, double yUp, double floorZ) {
    final x = floorX - halfW;
    final z = floorZ - halfL;

    if (cameraMode == ViewportCameraMode.top2d) {
      final sx = size.width / 2 + x * _baseScale + pan2d.dx;
      final sy = size.height / 2 + z * _baseScale + pan2d.dy;
      return _ProjectedPoint(sx, sy, yUp);
    }

    final radYaw = yawDeg * math.pi / 180;
    final radPitch = pitchDeg * math.pi / 180;

    final rx = x * math.cos(radYaw) - z * math.sin(radYaw);
    final rz = x * math.sin(radYaw) + z * math.cos(radYaw);

    final sx = size.width / 2 + rx * _baseScale;
    final sy = size.height * 0.54 + (rz * math.sin(radPitch) - yUp * math.cos(radPitch)) * _baseScale;
    final depth = rz * math.cos(radPitch) + yUp * math.sin(radPitch);
    return _ProjectedPoint(sx, sy, depth);
  }
}

/// Interactive 2D/3D Customer Blueprint Viewport:
/// - In 3D mode, embeds the exact Web Three.js `RasScene` via `RasoraThreeWebView`
///   when WebView/WebGL is available, and falls back gracefully to a Web-matched
///   3D `CustomPainter` in headless tests or environments without WebGL.
/// - In 2D mode, renders a crisp CAD orthographic blueprint (`1 ô = 1 m`).
class RasoraDrawingViewport extends StatefulWidget {
  const RasoraDrawingViewport({
    super.key,
    required this.model,
    required this.selectedEquipmentId,
    required this.onSelectEquipment,
    this.isFullscreenView = false,
  });

  final RasModel model;
  final String? selectedEquipmentId;
  final ValueChanged<String> onSelectEquipment;
  final bool isFullscreenView;

  @override
  State<RasoraDrawingViewport> createState() => _RasoraDrawingViewportState();
}

class _RasoraDrawingViewportState extends State<RasoraDrawingViewport>
    with SingleTickerProviderStateMixin {
  DrawingViewMode _viewMode = DrawingViewMode.threeD;
  ViewportCameraMode _cameraMode = ViewportCameraMode.persp;
  String _webCameraPreset = 'iso';
  int _cameraResetNonce = 0;

  double _yawDeg = 34;
  double _pitchDeg = 32;
  double _zoom = 1.0;
  Offset _pan2d = Offset.zero;

  bool _showLabels = true;
  bool _showWater = true;
  bool _showFlow = true;
  bool _showPipes = true;
  String _quality = 'high'; // 'high' (Đẹp) | 'light' (Nhẹ)
  bool _webglUnavailable = false;

  late final AnimationController _flowController;

  bool get _useThreeWebView =>
      _viewMode == DrawingViewMode.threeD &&
      RasoraThreeWebView.isSupported &&
      !_webglUnavailable;

  @override
  void initState() {
    super.initState();
    _flowController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1400),
    )..repeat();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final disableAnimations = MediaQuery.maybeDisableAnimationsOf(context) ?? false;
    if (disableAnimations && _flowController.isAnimating) {
      _flowController.stop();
    } else if (!disableAnimations && _showFlow && !_flowController.isAnimating) {
      _flowController.repeat();
    }
  }

  @override
  void dispose() {
    _flowController.dispose();
    super.dispose();
  }

  void _switchViewMode(DrawingViewMode mode) {
    setState(() {
      _viewMode = mode;
      _pan2d = Offset.zero;
      if (mode == DrawingViewMode.plan2D) {
        _cameraMode = ViewportCameraMode.top2d;
      } else {
        _cameraMode = ViewportCameraMode.persp;
        _webCameraPreset = 'iso';
        _yawDeg = 34;
        _pitchDeg = 32;
        _zoom = 1.0;
      }
    });
  }

  void _setCameraPreset(ViewportCameraMode mode) {
    setState(() {
      _pan2d = Offset.zero;
      if (_useThreeWebView) {
        _cameraMode = mode;
        _webCameraPreset = switch (mode) {
          ViewportCameraMode.persp => 'iso',
          ViewportCameraMode.top2d => 'top',
          ViewportCameraMode.front => 'front',
        };
        _cameraResetNonce++;
        return;
      }

      _cameraMode = mode;
      switch (mode) {
        case ViewportCameraMode.persp:
          _viewMode = DrawingViewMode.threeD;
          _yawDeg = 34;
          _pitchDeg = 32;
          _zoom = 1.0;
        case ViewportCameraMode.top2d:
          _yawDeg = 0;
          _pitchDeg = 90;
          _zoom = 1.0;
        case ViewportCameraMode.front:
          _viewMode = DrawingViewMode.threeD;
          _yawDeg = 0;
          _pitchDeg = 14;
          _zoom = 1.05;
      }
    });
  }

  void _handlePanUpdate(DragUpdateDetails details) {
    setState(() {
      if (_cameraMode == ViewportCameraMode.top2d || _viewMode == DrawingViewMode.plan2D) {
        _pan2d += details.delta;
      } else {
        _yawDeg = (_yawDeg + details.delta.dx * 0.45) % 360;
        _pitchDeg = (_pitchDeg + details.delta.dy * 0.35).clamp(10.0, 86.0);
      }
    });
  }

  void _handleTapCanvas(TapUpDetails details, Size size) {
    final projector = _BlueprintProjector(
      size: size,
      model: widget.model,
      cameraMode: _viewMode == DrawingViewMode.plan2D ? ViewportCameraMode.top2d : _cameraMode,
      yawDeg: _yawDeg,
      pitchDeg: _pitchDeg,
      zoom: _zoom,
      pan2d: _pan2d,
    );

    String? bestId;
    double bestDist = 42.0;
    for (final eq in widget.model.equipments) {
      final center = projector.project(eq.x, eq.height * 0.45, eq.y).offset;
      final dist = (details.localPosition - center).distance;
      if (dist < bestDist) {
        bestDist = dist;
        bestId = eq.id;
      }
    }
    if (bestId != null) {
      widget.onSelectEquipment(bestId);
    }
  }

  void _openFullscreen() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        fullscreenDialog: true,
        builder: (_) => _FullscreenDrawingModal(
          model: widget.model,
          initialSelectedId: widget.selectedEquipmentId,
          onSelectEquipment: widget.onSelectEquipment,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final equipments = widget.model.equipments;
    final selectedEq = equipments.firstWhere(
      (e) => e.id == widget.selectedEquipmentId,
      orElse: () => equipments.first,
    );

    return RasoraCard(
      padding: EdgeInsets.zero,
      borderRadius: RasoraRadius.lg,
      shadows: RasoraShadows.md,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _buildTopToolbar(),
          _buildCanvasArea(),
          _buildEquipmentChipStrip(equipments, selectedEq.id),
          _buildTechnicalInspector(selectedEq),
        ],
      ),
    );
  }

  Widget _buildTopToolbar() {
    final isPlan2D = _viewMode == DrawingViewMode.plan2D;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: const BoxDecoration(
        color: RasoraColors.surfaceCard,
        borderRadius: BorderRadius.vertical(top: Radius.circular(RasoraRadius.lg)),
        border: Border(bottom: BorderSide(color: RasoraColors.borderSubtle)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Container(
                width: 10,
                height: 10,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: RasoraColors.aqua300,
                  border: Border.all(color: RasoraColors.brandPrimary, width: 2),
                ),
              ),
              const SizedBox(width: 6),
              Expanded(
                child: Text(
                  isPlan2D
                      ? 'Mặt bằng 2D · ${widget.model.equipments.length} thiết bị'
                      : 'Mô hình 3D · ${widget.model.equipments.length} thiết bị',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                ),
              ),
              const SizedBox(width: 8),
              // 3D WebGL / Mặt bằng 2D Switcher matching Web ViewDrawingTab
              Container(
                padding: const EdgeInsets.all(3),
                decoration: BoxDecoration(
                  color: RasoraColors.aqua50,
                  borderRadius: BorderRadius.circular(RasoraRadius.sm),
                  border: Border.all(color: RasoraColors.borderSubtle),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    _modeToggleChip(
                      key: const Key('viewport_mode_3d'),
                      label: '3D',
                      icon: Icons.view_in_ar_rounded,
                      active: !isPlan2D,
                      onTap: () => _switchViewMode(DrawingViewMode.threeD),
                    ),
                    const SizedBox(width: 2),
                    _modeToggleChip(
                      key: const Key('viewport_mode_2d'),
                      label: '2D',
                      icon: Icons.layers_rounded,
                      active: isPlan2D,
                      onTap: () => _switchViewMode(DrawingViewMode.plan2D),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                if (!_useThreeWebView && !isPlan2D) ...[
                  _iconToolButton(
                    tooltip: 'Xoay trái',
                    icon: Icons.rotate_left_rounded,
                    onTap: () => setState(() => _yawDeg = (_yawDeg - 20) % 360),
                  ),
                  const SizedBox(width: 6),
                  _iconToolButton(
                    tooltip: 'Xoay phải',
                    icon: Icons.rotate_right_rounded,
                    onTap: () => setState(() => _yawDeg = (_yawDeg + 20) % 360),
                  ),
                  const SizedBox(width: 6),
                ],
                if (!_useThreeWebView) ...[
                  _iconToolButton(
                    tooltip: 'Phóng to',
                    icon: Icons.zoom_in_rounded,
                    onTap: () => setState(() => _zoom = (_zoom + 0.12).clamp(0.75, 1.65)),
                  ),
                  const SizedBox(width: 6),
                  _iconToolButton(
                    tooltip: 'Thu nhỏ',
                    icon: Icons.zoom_out_rounded,
                    onTap: () => setState(() => _zoom = (_zoom - 0.12).clamp(0.75, 1.65)),
                  ),
                  const SizedBox(width: 6),
                ],
                _iconToolButton(
                  tooltip: 'Về góc chuẩn',
                  icon: Icons.home_rounded,
                  onTap: () => _setCameraPreset(
                    isPlan2D ? ViewportCameraMode.top2d : ViewportCameraMode.persp,
                  ),
                ),
                if (!widget.isFullscreenView) ...[
                  const SizedBox(width: 6),
                  _iconToolButton(
                    tooltip: 'Mở toàn màn hình',
                    icon: Icons.fullscreen_rounded,
                    onTap: _openFullscreen,
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _modeToggleChip({
    Key? key,
    required String label,
    required IconData icon,
    required bool active,
    required VoidCallback onTap,
  }) {
    return InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(6),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 180),
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
        decoration: BoxDecoration(
          color: active ? RasoraColors.aqua300 : Colors.transparent,
          borderRadius: BorderRadius.circular(6),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              icon,
              size: 13,
              color: active ? RasoraColors.textPrimary : RasoraColors.textMuted,
            ),
            const SizedBox(width: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w800,
                color: active ? RasoraColors.textPrimary : RasoraColors.textMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _iconToolButton({
    required String tooltip,
    required IconData icon,
    required VoidCallback onTap,
  }) {
    return Tooltip(
      message: tooltip,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(8),
        child: Container(
          width: 30,
          height: 30,
          decoration: BoxDecoration(
            color: RasoraColors.aqua50,
            borderRadius: BorderRadius.circular(8),
            border: Border.all(color: RasoraColors.borderSubtle),
          ),
          child: Icon(icon, size: 16, color: RasoraColors.brandPrimary),
        ),
      ),
    );
  }

  Widget _buildCanvasArea() {
    final double canvasHeight = widget.isFullscreenView ? 460 : 340;
    final isPlan2D = _viewMode == DrawingViewMode.plan2D;

    return SizedBox(
      height: canvasHeight,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final size = Size(constraints.maxWidth, constraints.maxHeight);
          return Stack(
            children: [
              if (_useThreeWebView)
                Positioned.fill(
                  child: RasoraThreeWebView(
                    key: ValueKey('three_webview_${widget.isFullscreenView}_$_cameraResetNonce'),
                    model: widget.model,
                    selectedEquipmentId: widget.selectedEquipmentId,
                    cameraPreset: _webCameraPreset,
                    showWater: _showWater,
                    showFlow: _showFlow,
                    showLabels: _showLabels,
                    quality: _quality,
                    onSelectEquipment: widget.onSelectEquipment,
                    onUnavailable: () {
                      if (mounted) setState(() => _webglUnavailable = true);
                    },
                  ),
                )
              else
                Positioned.fill(
                  child: GestureDetector(
                    onPanUpdate: _handlePanUpdate,
                    onTapUp: (details) => _handleTapCanvas(details, size),
                    child: AnimatedBuilder(
                      animation: _flowController,
                      builder: (context, _) {
                        return CustomPaint(
                          painter: _RasoraBlueprintPainter(
                            model: widget.model,
                            cameraMode: isPlan2D ? ViewportCameraMode.top2d : _cameraMode,
                            yawDeg: _yawDeg,
                            pitchDeg: _pitchDeg,
                            zoom: _zoom,
                            pan2d: _pan2d,
                            selectedId: widget.selectedEquipmentId,
                            showLabels: _showLabels,
                            showWater: _showWater,
                            showFlow: _showFlow,
                            showPipes: _showPipes,
                            flowPhase: _flowController.value,
                          ),
                        );
                      },
                    ),
                  ),
                ),
              // Top-left live indicator matching Web Viewport3D.tsx
              Positioned(
                top: 10,
                left: 10,
                child: IgnorePointer(
                  child: RasoraGlassSurface(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    borderRadius: RasoraRadius.md,
                    fillAlpha: 0.92,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Container(
                              width: 7,
                              height: 7,
                              decoration: const BoxDecoration(
                                shape: BoxShape.circle,
                                color: RasoraColors.aqua600,
                              ),
                            ),
                            const SizedBox(width: 5),
                            Text(
                              isPlan2D ? 'Mặt bằng 2D' : 'LIVE 3D (Nước Ngọt)',
                              style: const TextStyle(
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                color: RasoraColors.textPrimary,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 1),
                        Text(
                          isPlan2D
                              ? 'CAD · 1 ô = 1 m'
                              : 'WebGL · 1 ô = 1 m · ${_showLabels ? "Đang bật nhãn tên" : "Đang ẩn nhãn"}',
                          style: RasoraTheme.monoStyle(
                            fontSize: 9.5,
                            fontWeight: FontWeight.w600,
                            color: RasoraColors.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              // Top-right camera angle pills (3D mode)
              if (!isPlan2D)
                Positioned(
                  top: 8,
                  right: 10,
                  child: RasoraGlassSurface(
                    padding: const EdgeInsets.all(3),
                    borderRadius: RasoraRadius.md,
                    fillAlpha: 0.92,
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        _cameraAngleButton('Phối cảnh', ViewportCameraMode.persp),
                        _cameraAngleButton('Từ trên', ViewportCameraMode.top2d),
                        _cameraAngleButton('Mặt đứng', ViewportCameraMode.front),
                      ],
                    ),
                  ),
                ),
              // Bottom layer toggles pill bar matching Web Viewport3D.tsx
              Positioned(
                bottom: 10,
                left: 10,
                right: 10,
                child: Center(
                  child: RasoraGlassSurface(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
                    borderRadius: RasoraRadius.md,
                    fillAlpha: 0.94,
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _layerTogglePill('Nhãn tên', _showLabels, () {
                            setState(() => _showLabels = !_showLabels);
                          }),
                          const SizedBox(width: 4),
                          _layerTogglePill('Nước', _showWater, () {
                            setState(() => _showWater = !_showWater);
                          }),
                          const SizedBox(width: 4),
                          _layerTogglePill('Dòng chảy', _showFlow, () {
                            setState(() {
                              _showFlow = !_showFlow;
                              if (_showFlow) {
                                _flowController.repeat();
                              } else {
                                _flowController.stop();
                              }
                            });
                          }),
                          if (!_useThreeWebView) ...[
                            const SizedBox(width: 4),
                            _layerTogglePill('Đường ống', _showPipes, () {
                              setState(() => _showPipes = !_showPipes);
                            }),
                          ],
                          if (!isPlan2D) ...[
                            const SizedBox(width: 4),
                            _layerTogglePill(
                              _quality == 'high' ? 'Đẹp' : 'Nhẹ',
                              _quality == 'high',
                              () => setState(
                                () => _quality = _quality == 'high' ? 'light' : 'high',
                              ),
                              key: const Key('viewport_quality_toggle'),
                              icon: Icons.speed_rounded,
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _cameraAngleButton(String label, ViewportCameraMode mode) {
    final active = _cameraMode == mode;
    return InkWell(
      onTap: () => _setCameraPreset(mode),
      borderRadius: BorderRadius.circular(8),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 5),
        decoration: BoxDecoration(
          color: active ? RasoraColors.aqua100 : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 10.5,
            fontWeight: active ? FontWeight.w800 : FontWeight.w600,
            color: active ? RasoraColors.brandPrimary : RasoraColors.textMuted,
          ),
        ),
      ),
    );
  }

  Widget _layerTogglePill(
    String label,
    bool active,
    VoidCallback onTap, {
    Key? key,
    IconData? icon,
  }) {
    return InkWell(
      key: key,
      onTap: onTap,
      borderRadius: BorderRadius.circular(8),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 160),
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
        decoration: BoxDecoration(
          color: active ? RasoraColors.aqua300 : Colors.transparent,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              Icon(
                icon,
                size: 12,
                color: active ? RasoraColors.textPrimary : RasoraColors.textMuted,
              ),
              const SizedBox(width: 4),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: 10.5,
                fontWeight: FontWeight.w700,
                color: active ? RasoraColors.textPrimary : RasoraColors.textMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildEquipmentChipStrip(List<RasEquipment> equipments, String selectedId) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: const BoxDecoration(
        color: RasoraColors.aqua50,
        border: Border(
          top: BorderSide(color: RasoraColors.borderSubtle),
          bottom: BorderSide(color: RasoraColors.borderSubtle),
        ),
      ),
      child: SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(
          children: equipments.map((eq) {
            final isSelected = eq.id == selectedId;
            return Padding(
              padding: const EdgeInsets.only(right: 6),
              child: InkWell(
                key: Key('eq_chip_${eq.code}'),
                onTap: () => widget.onSelectEquipment(eq.id),
                borderRadius: BorderRadius.circular(RasoraRadius.sm),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 160),
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                  decoration: BoxDecoration(
                    color: isSelected ? RasoraColors.aqua300 : RasoraColors.surfaceCard,
                    borderRadius: BorderRadius.circular(RasoraRadius.sm),
                    border: Border.all(
                      color: isSelected ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
                      width: isSelected ? 1.4 : 1,
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 7,
                        height: 7,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: eq.accentColor,
                        ),
                      ),
                      const SizedBox(width: 5),
                      Text(
                        '${eq.code} · ${eq.name}',
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: isSelected ? FontWeight.w800 : FontWeight.w600,
                          color: RasoraColors.textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Widget _buildTechnicalInspector(RasEquipment eq) {
    final waterVol = RasoraFormatters.calcEquipmentWaterVolume(eq);
    return Container(
      key: Key('inspector_${eq.code}'),
      padding: const EdgeInsets.all(12),
      decoration: const BoxDecoration(
        color: RasoraColors.surfaceCard,
        borderRadius: BorderRadius.vertical(bottom: Radius.circular(RasoraRadius.lg)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                decoration: BoxDecoration(
                  color: RasoraColors.aqua300,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  eq.code,
                  style: RasoraTheme.monoStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    color: RasoraColors.textPrimary,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  eq.name,
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                ),
              ),
              Text(
                eq.sku,
                style: RasoraTheme.monoStyle(
                  fontSize: 10.5,
                  fontWeight: FontWeight.w600,
                  color: RasoraColors.brandPrimary,
                ),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            eq.specs,
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: RasoraColors.textSecondary,
                  fontWeight: FontWeight.w500,
                ),
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 10,
            runSpacing: 6,
            children: [
              _inspectorMetric(
                Icons.water_drop_outlined,
                waterVol > 0
                    ? 'Thể tích nước: ${RasoraFormatters.decimal(waterVol, fractionDigits: 2)} m³'
                    : 'Thiết bị khô',
              ),
              _inspectorMetric(
                Icons.vertical_align_bottom_rounded,
                'Cao độ đáy: +${eq.elevation.toStringAsFixed(2)}m',
              ),
              if (eq.powerW > 0)
                _inspectorMetric(
                  Icons.bolt_rounded,
                  'Công suất: ${eq.powerW} W',
                ),
            ],
          ),
          const SizedBox(height: 6),
          Row(
            children: [
              const Icon(Icons.check_circle_rounded, size: 14, color: RasoraColors.success),
              const SizedBox(width: 5),
              Expanded(
                child: Text(
                  eq.flowInfo,
                  style: const TextStyle(
                    fontSize: 11.5,
                    fontWeight: FontWeight.w600,
                    color: RasoraColors.brandPrimary,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _inspectorMetric(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: RasoraColors.aqua50,
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: RasoraColors.borderSubtle),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 12.5, color: RasoraColors.brandPrimary),
          const SizedBox(width: 4),
          Text(
            label,
            style: RasoraTheme.monoStyle(
              fontSize: 10.5,
              fontWeight: FontWeight.w600,
              color: RasoraColors.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _FullscreenDrawingModal extends StatefulWidget {
  const _FullscreenDrawingModal({
    required this.model,
    required this.initialSelectedId,
    required this.onSelectEquipment,
  });

  final RasModel model;
  final String? initialSelectedId;
  final ValueChanged<String> onSelectEquipment;

  @override
  State<_FullscreenDrawingModal> createState() => _FullscreenDrawingModalState();
}

class _FullscreenDrawingModalState extends State<_FullscreenDrawingModal> {
  late String? _selectedId;

  @override
  void initState() {
    super.initState();
    _selectedId = widget.initialSelectedId;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: RasoraColors.surfaceCanvas,
      appBar: AppBar(
        title: Text(widget.model.name, overflow: TextOverflow.ellipsis),
        leading: IconButton(
          icon: const Icon(Icons.close_rounded),
          tooltip: 'Đóng toàn màn hình',
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(12),
          child: RasoraDrawingViewport(
            model: widget.model,
            selectedEquipmentId: _selectedId,
            isFullscreenView: true,
            onSelectEquipment: (id) {
              setState(() => _selectedId = id);
              widget.onSelectEquipment(id);
            },
          ),
        ),
      ),
    );
  }
}

class _RasoraBlueprintPainter extends CustomPainter {
  _RasoraBlueprintPainter({
    required this.model,
    required this.cameraMode,
    required this.yawDeg,
    required this.pitchDeg,
    required this.zoom,
    required this.pan2d,
    required this.selectedId,
    required this.showLabels,
    required this.showWater,
    required this.showFlow,
    required this.showPipes,
    required this.flowPhase,
  });

  final RasModel model;
  final ViewportCameraMode cameraMode;
  final double yawDeg;
  final double pitchDeg;
  final double zoom;
  final Offset pan2d;
  final String? selectedId;
  final bool showLabels;
  final bool showWater;
  final bool showFlow;
  final bool showPipes;
  final double flowPhase;

  static const Color _webBg = Color(0xFFDFE8E5);
  static const Color _webConcrete = Color(0xFFC3CDC8);
  static const Color _webSeam = Color(0xFF93A39F);

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = cameraMode == ViewportCameraMode.top2d ? RasoraColors.aqua50 : _webBg,
    );

    final p = _BlueprintProjector(
      size: size,
      model: model,
      cameraMode: cameraMode,
      yawDeg: yawDeg,
      pitchDeg: pitchDeg,
      zoom: zoom,
      pan2d: pan2d,
    );

    if (cameraMode == ViewportCameraMode.top2d) {
      _paint2DBlueprint(canvas, size, p);
    } else {
      _paint3DIsometric(canvas, size, p);
    }
  }

  void _paint2DBlueprint(Canvas canvas, Size size, _BlueprintProjector p) {
    final topLeft = p.project(0, 0, 0).offset;
    final bottomRight = p.project(model.floorWidthM, 0, model.floorLengthM).offset;
    final floorRect = Rect.fromPoints(topLeft, bottomRight);

    canvas.drawRRect(
      RRect.fromRectAndRadius(floorRect, const Radius.circular(8)),
      Paint()..color = Colors.white,
    );
    canvas.drawRRect(
      RRect.fromRectAndRadius(floorRect, const Radius.circular(8)),
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.6
        ..color = RasoraColors.aqua200,
    );

    final gridPaint = Paint()
      ..color = RasoraColors.aqua100
      ..strokeWidth = 0.9;
    for (double x = 1; x < model.floorWidthM; x += 1) {
      canvas.drawLine(
        p.project(x, 0, 0).offset,
        p.project(x, 0, model.floorLengthM).offset,
        gridPaint,
      );
    }
    for (double z = 1; z < model.floorLengthM; z += 1) {
      canvas.drawLine(
        p.project(0, 0, z).offset,
        p.project(model.floorWidthM, 0, z).offset,
        gridPaint,
      );
    }

    if (showPipes) {
      _paintPipes2D(canvas, p);
    }

    for (final eq in model.equipments) {
      final isSelected = eq.id == selectedId;
      final center = p.project(eq.x, 0, eq.y).offset;
      final wPx = eq.width * p.scale;
      final lPx = eq.length * p.scale;

      final fillColor = _webEquipmentShellColor(eq).withValues(alpha: showWater ? 0.25 : 0.14);
      final strokeColor = isSelected ? RasoraColors.brandPrimary : _webEquipmentShellColor(eq);

      if (eq.shape == EquipmentShape.cylinder ||
          eq.shape == EquipmentShape.coneCylinder ||
          eq.shape == EquipmentShape.tower) {
        final radius = wPx / 2;
        if (isSelected) {
          canvas.drawCircle(
            center,
            radius + 5,
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 2
              ..color = RasoraColors.aqua300,
          );
        }
        canvas.drawCircle(center, radius, Paint()..color = fillColor);
        canvas.drawCircle(
          center,
          radius,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = isSelected ? 2.4 : 1.6
            ..color = strokeColor,
        );
      } else {
        final rect = Rect.fromCenter(center: center, width: wPx, height: lPx);
        if (isSelected) {
          canvas.drawRRect(
            RRect.fromRectAndRadius(rect.inflate(5), const Radius.circular(8)),
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 2
              ..color = RasoraColors.aqua300,
          );
        }
        canvas.drawRRect(
          RRect.fromRectAndRadius(rect, const Radius.circular(6)),
          Paint()..color = fillColor,
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(rect, const Radius.circular(6)),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = isSelected ? 2.4 : 1.6
            ..color = strokeColor,
        );
      }

      if (showLabels) {
        _drawCalloutTag(
          canvas,
          center,
          eq.code,
          eq.shortLabel,
          isSelected: isSelected,
          accent: strokeColor,
        );
      }
    }
  }

  void _paint3DIsometric(Canvas canvas, Size size, _BlueprintProjector p) {
    final w = model.floorWidthM;
    final l = model.floorLengthM;

    final slabTop = [
      p.project(0, 0, 0),
      p.project(w, 0, 0),
      p.project(w, 0, l),
      p.project(0, 0, l),
    ];
    final slabBottom = [
      p.project(0, -0.24, 0),
      p.project(w, -0.24, 0),
      p.project(w, -0.24, l),
      p.project(0, -0.24, l),
    ];

    _drawPoly(
      canvas,
      [slabTop[3].offset, slabTop[2].offset, slabBottom[2].offset, slabBottom[3].offset],
      _webSeam,
    );
    _drawPoly(
      canvas,
      [slabTop[2].offset, slabTop[1].offset, slabBottom[1].offset, slabBottom[2].offset],
      _webConcrete,
    );

    _drawPoly(
      canvas,
      slabTop.map((e) => e.offset).toList(),
      _webConcrete,
      strokeColor: _webSeam,
      strokeWidth: 1.4,
    );

    final gridPaint = Paint()
      ..color = _webSeam.withValues(alpha: 0.6)
      ..strokeWidth = 0.9;
    for (double x = 1; x < w; x += 1) {
      canvas.drawLine(p.project(x, 0.01, 0).offset, p.project(x, 0.01, l).offset, gridPaint);
    }
    for (double z = 1; z < l; z += 1) {
      canvas.drawLine(p.project(0, 0.01, z).offset, p.project(w, 0.01, z).offset, gridPaint);
    }

    if (showPipes) {
      _paintPipes3D(canvas, p);
    }

    final sorted = [...model.equipments]..sort((a, b) {
        final da = p.project(a.x, 0, a.y).depth;
        final db = p.project(b.x, 0, b.y).depth;
        return da.compareTo(db);
      });

    for (final eq in sorted) {
      final isSelected = eq.id == selectedId;
      if (eq.shape == EquipmentShape.cylinder ||
          eq.shape == EquipmentShape.coneCylinder ||
          eq.shape == EquipmentShape.tower) {
        _paintCylinder3D(canvas, p, eq, isSelected);
      } else {
        _paintBox3D(canvas, p, eq, isSelected);
      }
    }

    if (showLabels) {
      for (final eq in sorted) {
        final isSelected = eq.id == selectedId;
        final topCenter = p.project(eq.x, eq.elevation + eq.height, eq.y).offset;
        final anchor = p.project(eq.x, eq.elevation + eq.height + 0.72, eq.y).offset;
        canvas.drawLine(
          topCenter,
          anchor + const Offset(0, 11),
          Paint()
            ..color = RasoraColors.textMuted.withValues(alpha: 0.6)
            ..strokeWidth = 1.0,
        );
        _drawCalloutTag(
          canvas,
          anchor,
          eq.code,
          eq.shortLabel,
          isSelected: isSelected,
          accent: _webEquipmentShellColor(eq),
        );
      }
    }
  }

  Color _webEquipmentShellColor(RasEquipment eq) {
    return switch (eq.type) {
      EquipmentType.roundTank || EquipmentType.rectTank => const Color(0xFF639797),
      EquipmentType.nurseryTank => const Color(0xFF7FB3B8),
      EquipmentType.settlingBasin => const Color(0xFF4F8A86),
      EquipmentType.biofilter => const Color(0xFF347981),
      EquipmentType.pumpSump => const Color(0xFF9AB8AF),
      EquipmentType.degassingTower => const Color(0xFF9AB8AF),
      EquipmentType.drumFilter => const Color(0xFFAEBBC0),
      EquipmentType.waterPump || EquipmentType.aerator => const Color(0xFF0E6169),
      _ => eq.accentColor,
    };
  }

  Color _webPipeColor(PipeType type) {
    return switch (type) {
      PipeType.gravity => const Color(0xFF455861),
      PipeType.pressure => const Color(0xFF1F6688),
      PipeType.air => const Color(0xFFC3CDD0),
      PipeType.drain => const Color(0xFF7A6448),
    };
  }

  void _paintPipes2D(Canvas canvas, _BlueprintProjector p) {
    final map = {for (final eq in model.equipments) eq.id: eq};
    for (final pipe in model.pipes) {
      final from = map[pipe.fromId];
      final to = map[pipe.toId];
      if (from == null || to == null) continue;
      final a = p.project(from.x, 0, from.y).offset;
      final b = p.project(to.x, 0, to.y).offset;
      final mid = Offset(b.dx, a.dy);
      final pipeColor = _webPipeColor(pipe.type);

      final path = Path()
        ..moveTo(a.dx, a.dy)
        ..lineTo(mid.dx, mid.dy)
        ..lineTo(b.dx, b.dy);

      canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3.0
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..color = pipeColor,
      );

      if (showFlow) {
        _drawAnimatedFlowAlongSegments(canvas, [a, mid, b]);
      }
    }
  }

  void _paintPipes3D(Canvas canvas, _BlueprintProjector p) {
    final map = {for (final eq in model.equipments) eq.id: eq};
    for (final pipe in model.pipes) {
      final from = map[pipe.fromId];
      final to = map[pipe.toId];
      if (from == null || to == null) continue;
      final a = p.project(from.x, 0.14, from.y).offset;
      final mid = p.project(to.x, 0.14, from.y).offset;
      final b = p.project(to.x, 0.14, to.y).offset;
      final pipeColor = _webPipeColor(pipe.type);

      final pipePath = Path()
        ..moveTo(a.dx, a.dy)
        ..lineTo(mid.dx, mid.dy)
        ..lineTo(b.dx, b.dy);
      canvas.drawPath(
        pipePath,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3.0
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..color = pipeColor,
      );

      if (showFlow) {
        _drawAnimatedFlowAlongSegments(canvas, [a, mid, b]);
      }
    }
  }

  void _drawAnimatedFlowAlongSegments(Canvas canvas, List<Offset> pts) {
    final dotPaint = Paint()
      ..color = const Color(0xFF8FF0DC)
      ..strokeWidth = 1.6
      ..strokeCap = StrokeCap.round;

    for (int i = 0; i < pts.length - 1; i++) {
      final p0 = pts[i];
      final p1 = pts[i + 1];
      final totalLen = (p1 - p0).distance;
      if (totalLen < 4) continue;
      final dir = (p1 - p0) / totalLen;
      const step = 14.0;
      final offset = flowPhase * step;
      for (double d = offset; d < totalLen - 4; d += step) {
        final start = p0 + dir * d;
        final end = p0 + dir * math.min(d + 5.0, totalLen);
        canvas.drawLine(start, end, dotPaint);
      }
    }
  }

  void _paintCylinder3D(
    Canvas canvas,
    _BlueprintProjector p,
    RasEquipment eq,
    bool isSelected,
  ) {
    const segments = 24;
    final r = eq.width / 2;
    final y0 = eq.elevation;
    final y1 = eq.elevation + eq.height;
    final yWater = eq.elevation + eq.waterLevel;
    final shellColor = _webEquipmentShellColor(eq);

    final bottomPts = <Offset>[];
    final topPts = <Offset>[];
    final waterPts = <Offset>[];

    for (int i = 0; i < segments; i++) {
      final angle = (i / segments) * math.pi * 2;
      final px = eq.x + math.cos(angle) * r;
      final pz = eq.y + math.sin(angle) * r;
      bottomPts.add(p.project(px, y0, pz).offset);
      topPts.add(p.project(px, y1, pz).offset);
      waterPts.add(p.project(px, yWater, pz).offset);
    }

    if (isSelected) {
      final haloPts = List.generate(segments, (i) {
        final a = (i / segments) * math.pi * 2;
        return p.project(eq.x + math.cos(a) * (r + 0.18), 0.02, eq.y + math.sin(a) * (r + 0.18)).offset;
      });
      _drawPoly(
        canvas,
        haloPts,
        Colors.transparent,
        strokeColor: const Color(0xFF2EB89A),
        strokeWidth: 2.2,
      );
    }

    _drawPoly(canvas, bottomPts, const Color(0xFF2D6A6C).withValues(alpha: 0.7));
    _drawPoly(
      canvas,
      topPts,
      const Color(0xFFE0E6DF),
      strokeColor: shellColor,
      strokeWidth: 1.0,
    );

    if (showWater && eq.waterLevel > 0) {
      _drawPoly(
        canvas,
        waterPts,
        const Color(0xFF134D4A).withValues(alpha: 0.8),
        strokeColor: const Color(0xFF8FF0DC),
        strokeWidth: 1.0,
      );
    }

    int minIdx = 0;
    int maxIdx = 0;
    for (int i = 1; i < segments; i++) {
      if (bottomPts[i].dx < bottomPts[minIdx].dx) minIdx = i;
      if (bottomPts[i].dx > bottomPts[maxIdx].dx) maxIdx = i;
    }
    final frontBottom = <Offset>[];
    final frontTop = <Offset>[];
    int idx = minIdx;
    while (true) {
      frontBottom.add(bottomPts[idx]);
      frontTop.insert(0, topPts[idx]);
      if (idx == maxIdx) break;
      idx = (idx + 1) % segments;
    }
    _drawPoly(
      canvas,
      [...frontBottom, ...frontTop],
      shellColor.withValues(alpha: showWater ? 0.75 : 0.9),
      strokeColor: isSelected ? const Color(0xFF2EB89A) : shellColor,
      strokeWidth: isSelected ? 2.0 : 1.2,
    );

    _drawPoly(
      canvas,
      topPts,
      Colors.transparent,
      strokeColor: isSelected ? const Color(0xFF2EB89A) : const Color(0xFFE0E6DF),
      strokeWidth: isSelected ? 2.1 : 1.3,
    );
  }

  void _paintBox3D(
    Canvas canvas,
    _BlueprintProjector p,
    RasEquipment eq,
    bool isSelected,
  ) {
    final wx = eq.width;
    final wz = eq.length;
    final y0 = eq.elevation;
    final y1 = eq.elevation + eq.height;
    final shellColor = _webEquipmentShellColor(eq);

    final p000 = p.project(eq.x - wx / 2, y0, eq.y - wz / 2).offset;
    final p100 = p.project(eq.x + wx / 2, y0, eq.y - wz / 2).offset;
    final p101 = p.project(eq.x + wx / 2, y0, eq.y + wz / 2).offset;
    final p001 = p.project(eq.x - wx / 2, y0, eq.y + wz / 2).offset;

    final p010 = p.project(eq.x - wx / 2, y1, eq.y - wz / 2).offset;
    final p110 = p.project(eq.x + wx / 2, y1, eq.y - wz / 2).offset;
    final p111 = p.project(eq.x + wx / 2, y1, eq.y + wz / 2).offset;
    final p011 = p.project(eq.x - wx / 2, y1, eq.y + wz / 2).offset;

    if (isSelected) {
      final halo = [
        p.project(eq.x - wx / 2 - 0.16, 0.02, eq.y - wz / 2 - 0.16).offset,
        p.project(eq.x + wx / 2 + 0.16, 0.02, eq.y - wz / 2 - 0.16).offset,
        p.project(eq.x + wx / 2 + 0.16, 0.02, eq.y + wz / 2 + 0.16).offset,
        p.project(eq.x - wx / 2 - 0.16, 0.02, eq.y + wz / 2 + 0.16).offset,
      ];
      _drawPoly(
        canvas,
        halo,
        Colors.transparent,
        strokeColor: const Color(0xFF2EB89A),
        strokeWidth: 2.2,
      );
    }

    final stroke = isSelected ? const Color(0xFF2EB89A) : const Color(0xFF25363B);
    final leftColor = shellColor.withValues(alpha: 0.8);
    final rightColor = shellColor;
    final topColor = Color.lerp(shellColor, Colors.white, 0.28)!;

    _drawPoly(canvas, [p001, p101, p111, p011], leftColor, strokeColor: stroke, strokeWidth: 1.0);
    _drawPoly(canvas, [p101, p100, p110, p111], rightColor, strokeColor: stroke, strokeWidth: 1.0);
    _drawPoly(canvas, [p000, p001, p011, p010], leftColor, strokeColor: stroke, strokeWidth: 1.0);
    _drawPoly(
      canvas,
      [p010, p110, p111, p011],
      topColor,
      strokeColor: stroke,
      strokeWidth: isSelected ? 2.0 : 1.2,
    );
  }

  void _drawPoly(
    Canvas canvas,
    List<Offset> pts,
    Color fillColor, {
    Color? strokeColor,
    double strokeWidth = 1.0,
  }) {
    if (pts.isEmpty) return;
    final path = Path()..moveTo(pts.first.dx, pts.first.dy);
    for (int i = 1; i < pts.length; i++) {
      path.lineTo(pts[i].dx, pts[i].dy);
    }
    path.close();

    if (fillColor != Colors.transparent) {
      canvas.drawPath(path, Paint()..color = fillColor);
    }
    if (strokeColor != null) {
      canvas.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = strokeWidth
          ..strokeJoin = StrokeJoin.round
          ..color = strokeColor,
      );
    }
  }

  void _drawCalloutTag(
    Canvas canvas,
    Offset center,
    String code,
    String label, {
    required bool isSelected,
    required Color accent,
  }) {
    final rect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: center, width: 66, height: 26),
      const Radius.circular(6),
    );
    canvas.drawRRect(
      rect.shift(const Offset(0, 1.5)),
      Paint()..color = RasoraColors.textPrimary.withValues(alpha: 0.12),
    );
    canvas.drawRRect(
      rect,
      Paint()..color = isSelected ? RasoraColors.aqua300 : Colors.white.withValues(alpha: 0.96),
    );
    canvas.drawRRect(
      rect,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = isSelected ? 1.6 : 1.0
        ..color = isSelected ? RasoraColors.brandPrimary : RasoraColors.borderSubtle,
    );

    final codePainter = TextPainter(
      text: TextSpan(
        text: code,
        style: TextStyle(
          fontSize: 9.5,
          fontWeight: FontWeight.w800,
          color: isSelected ? RasoraColors.textPrimary : accent,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    codePainter.paint(
      canvas,
      Offset(center.dx - codePainter.width / 2, center.dy - 11),
    );

    final labelPainter = TextPainter(
      text: TextSpan(
        text: label,
        style: const TextStyle(
          fontSize: 7.0,
          fontWeight: FontWeight.w700,
          color: RasoraColors.textMuted,
        ),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    labelPainter.paint(
      canvas,
      Offset(center.dx - labelPainter.width / 2, center.dy + 1),
    );
  }

  @override
  bool shouldRepaint(covariant _RasoraBlueprintPainter oldDelegate) {
    return oldDelegate.model != model ||
        oldDelegate.cameraMode != cameraMode ||
        oldDelegate.yawDeg != yawDeg ||
        oldDelegate.pitchDeg != pitchDeg ||
        oldDelegate.zoom != zoom ||
        oldDelegate.pan2d != pan2d ||
        oldDelegate.selectedId != selectedId ||
        oldDelegate.showLabels != showLabels ||
        oldDelegate.showWater != showWater ||
        oldDelegate.showFlow != showFlow ||
        oldDelegate.showPipes != showPipes ||
        oldDelegate.flowPhase != flowPhase;
  }
}
