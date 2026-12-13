import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../data/models/ras_models.dart';

/// Embeds the exact Web Three.js `RasScene` engine offline via `webview_flutter`,
/// synchronized two-way with Flutter state (`RasModel`, selection, camera preset, view flags).
class RasoraThreeWebView extends StatefulWidget {
  const RasoraThreeWebView({
    super.key,
    required this.model,
    required this.selectedEquipmentId,
    required this.cameraPreset,
    required this.showWater,
    required this.showFlow,
    required this.showLabels,
    required this.quality,
    required this.onSelectEquipment,
    required this.onUnavailable,
  });

  final RasModel model;
  final String? selectedEquipmentId;
  final String cameraPreset; // 'iso' | 'top' | 'front'
  final bool showWater;
  final bool showFlow;
  final bool showLabels;
  final String quality; // 'high' | 'light'
  final ValueChanged<String> onSelectEquipment;
  final VoidCallback onUnavailable;

  static bool get isSupported => WebViewPlatform.instance != null;

  @override
  State<RasoraThreeWebView> createState() => _RasoraThreeWebViewState();
}

class _RasoraThreeWebViewState extends State<RasoraThreeWebView> {
  WebViewController? _controller;
  bool _bridgeReady = false;
  bool _unavailableNotified = false;

  @override
  void initState() {
    super.initState();
    if (!RasoraThreeWebView.isSupported) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _notifyUnavailable());
      return;
    }

    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setBackgroundColor(const Color(0xFFDFE8E5))
      ..addJavaScriptChannel(
        'RasoraChannel',
        onMessageReceived: _handleJsMessage,
      )
      ..setNavigationDelegate(
        NavigationDelegate(
          onPageFinished: (_) => _pushAllState(),
          onWebResourceError: (_) => _notifyUnavailable(),
        ),
      )
      ..loadFlutterAsset('assets/rasora3d/viewer.html');

    _controller = controller;
  }

  void _notifyUnavailable() {
    if (_unavailableNotified || !mounted) return;
    _unavailableNotified = true;
    widget.onUnavailable();
  }

  void _handleJsMessage(JavaScriptMessage message) {
    try {
      final decoded = jsonDecode(message.message) as Map<String, dynamic>;
      final type = decoded['type'] as String?;
      if (type == 'ready') {
        if (mounted) {
          setState(() => _bridgeReady = true);
        }
        _pushAllState();
      } else if (type == 'select') {
        final id = decoded['id'] as String?;
        if (id != null && id.isNotEmpty && mounted) {
          widget.onSelectEquipment(id);
        }
      } else if (type == 'error') {
        _notifyUnavailable();
      }
    } catch (_) {
      // Ignore malformed bridge payloads
    }
  }

  @override
  void didUpdateWidget(covariant RasoraThreeWebView oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (_controller == null) return;
    if (oldWidget.model.id != widget.model.id ||
        oldWidget.model.equipments.length != widget.model.equipments.length) {
      _pushModel();
    }
    if (oldWidget.showWater != widget.showWater ||
        oldWidget.showFlow != widget.showFlow ||
        oldWidget.showLabels != widget.showLabels ||
        oldWidget.quality != widget.quality) {
      _pushView();
    }
    if (oldWidget.selectedEquipmentId != widget.selectedEquipmentId) {
      _pushSelected();
    }
    if (oldWidget.cameraPreset != widget.cameraPreset) {
      _pushCamera();
    }
  }

  void _pushAllState() {
    _pushModel();
    _pushView();
    _pushSelected();
    _pushCamera();
  }

  void _pushModel() {
    final jsonStr = jsonEncode(widget.model.toWebJson());
    _runJs('window.RasoraBridge && window.RasoraBridge.setModel($jsonStr);');
  }

  void _pushView() {
    final jsonStr = jsonEncode({
      'water': widget.showWater,
      'flow': widget.showFlow,
      'labels': widget.showLabels,
      'quality': widget.quality,
    });
    _runJs('window.RasoraBridge && window.RasoraBridge.setView($jsonStr);');
  }

  void _pushSelected() {
    final arg = widget.selectedEquipmentId == null
        ? 'null'
        : jsonEncode(widget.selectedEquipmentId);
    _runJs('window.RasoraBridge && window.RasoraBridge.setSelected($arg);');
  }

  void _pushCamera() {
    final arg = jsonEncode(widget.cameraPreset);
    _runJs('window.RasoraBridge && window.RasoraBridge.setCamera($arg);');
  }

  void _runJs(String script) {
    _controller?.runJavaScript(script);
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (controller == null) {
      return const SizedBox.shrink();
    }

    return Stack(
      children: [
        Positioned.fill(
          child: WebViewWidget(
            controller: controller,
            gestureRecognizers: const <Factory<OneSequenceGestureRecognizer>>{
              Factory<OneSequenceGestureRecognizer>(EagerGestureRecognizer.new),
            },
          ),
        ),
        if (!_bridgeReady)
          Positioned.fill(
            child: Container(
              color: const Color(0xFFDFE8E5),
              alignment: Alignment.center,
              child: const RasoraGlassSurface(
                padding: EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                borderRadius: RasoraRadius.pill,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    SizedBox(
                      width: 15,
                      height: 15,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: RasoraColors.brandPrimary,
                      ),
                    ),
                    SizedBox(width: 8),
                    Text(
                      'Đang tải mô hình 3D WebGL...',
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        color: RasoraColors.textPrimary,
                      ),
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
