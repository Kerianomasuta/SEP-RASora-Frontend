import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:rasora_mobile/app.dart';
import 'package:rasora_mobile/data/mock/rasora_mock_data.dart';

Future<void> _pumpFrames(WidgetTester tester, {int count = 10}) async {
  for (int i = 0; i < count; i++) {
    await tester.pump(const Duration(milliseconds: 50));
  }
}

Future<void> _dismissSnackBars(WidgetTester tester) async {
  ScaffoldMessenger.of(tester.element(find.byType(Scaffold).last)).clearSnackBars();
  await _pumpFrames(tester, count: 6);
}

void main() {
  setUpAll(() {
    GoogleFonts.config.allowRuntimeFetching = false;
  });

  test('RasModel.toWebJson matches Web Three.js RasScene schema & biofilter round shape', () {
    final model = RasoraMockData.initialReleases.first.snapshotModel;
    final json = model.toWebJson();

    expect(json['floorWidthM'], 14);
    expect(json['floorLengthM'], 9);

    final equipments = json['equipments'] as List<dynamic>;
    expect(equipments.length, 9);

    final bio = equipments.cast<Map<String, dynamic>>().firstWhere((e) => e['id'] == 'eq-bio-1');
    expect(bio['type'], 'biofilter');
    expect(bio['sku'], 'SKU-BIO-K1');

    final pipes = json['pipes'] as List<dynamic>;
    expect(pipes.length, 11);
    expect((pipes.first as Map<String, dynamic>)['type'], 'gravity');
  });

  testWidgets('Login screen displays branding, fields, Google OAuth2 and Register switch', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(const RasoraApp());
    await tester.pumpAndSettle();

    expect(find.text('Chào mừng trở lại'), findsOneWidget);
    expect(find.byKey(const Key('login_email_field')), findsOneWidget);
    expect(find.byKey(const Key('login_password_field')), findsOneWidget);
    expect(find.byKey(const Key('login_submit_button')), findsOneWidget);
    expect(find.byKey(const Key('login_google_button')), findsOneWidget);

    await tester.ensureVisible(find.byKey(const Key('switch_to_register_button')));
    await tester.tap(find.byKey(const Key('switch_to_register_button')));
    await tester.pumpAndSettle();

    expect(find.text('Đăng ký Khách hàng'), findsOneWidget);
    expect(find.text('Xác thực kép OTP Email & SMS SĐT'), findsOneWidget);
  });

  testWidgets('Logging in opens Customer Drawing Viewer with 3D/2D switch, quality toggle, Web-synced inspector, versions, feedback & logout', (tester) async {
    await tester.binding.setSurfaceSize(const Size(390, 844));
    addTearDown(() => tester.binding.setSurfaceSize(null));

    await tester.pumpWidget(const RasoraApp());
    await tester.pumpAndSettle();

    await tester.ensureVisible(find.byKey(const Key('login_submit_button')));
    await tester.tap(find.byKey(const Key('login_submit_button')));
    await _pumpFrames(tester);

    // Verify Drawing Viewer is the default landing tab with synced Web codes
    expect(find.text('Mô hình 3D · 9 thiết bị'), findsOneWidget);
    expect(find.text('LIVE 3D (Nước Ngọt)'), findsOneWidget);
    expect(find.byKey(const Key('inspector_T-01')), findsOneWidget);

    // Toggle Đẹp / Nhẹ quality pill (synced with Web Viewport3D)
    expect(find.text('Đẹp'), findsOneWidget);
    await tester.ensureVisible(find.byKey(const Key('viewport_quality_toggle')));
    await tester.tap(find.byKey(const Key('viewport_quality_toggle')));
    await _pumpFrames(tester, count: 4);
    expect(find.text('Nhẹ'), findsOneWidget);

    // Switch to 2D blueprint mode
    await tester.ensureVisible(find.byKey(const Key('viewport_mode_2d')));
    await tester.tap(find.byKey(const Key('viewport_mode_2d')));
    await _pumpFrames(tester, count: 5);
    expect(find.text('Mặt bằng 2D · 9 thiết bị'), findsOneWidget);

    // Select Biofilter BF-01 from the equipment chip bar
    await tester.ensureVisible(find.byKey(const Key('eq_chip_BF-01')));
    await tester.tap(find.byKey(const Key('eq_chip_BF-01')));
    await _pumpFrames(tester, count: 4);
    expect(find.byKey(const Key('inspector_BF-01')), findsOneWidget);
    expect(find.text('SKU-BIO-K1'), findsOneWidget);

    // Switch between release versions (A1 -> A2)
    await tester.ensureVisible(find.byKey(const Key('release_pill_A1')));
    await tester.tap(find.byKey(const Key('release_pill_A1')));
    await _pumpFrames(tester, count: 5);
    expect(find.text('REQ-01 • Bản phác thảo đầu (A1)'), findsOneWidget);

    await tester.ensureVisible(find.byKey(const Key('release_pill_A2')));
    await tester.tap(find.byKey(const Key('release_pill_A2')));
    await _pumpFrames(tester, count: 5);
    expect(find.text('REQ-01 • Cá Chình Bông Nước Ngọt (A2)'), findsOneWidget);

    // Open Feedback Bottom Sheet and submit revision request
    await tester.tap(find.byKey(const Key('action_request_changes')));
    await _pumpFrames(tester);
    expect(find.text('Yêu cầu chỉnh sửa Bản A2'), findsOneWidget);

    await tester.enterText(
      find.byKey(const Key('feedback_notes_field')),
      'Dịch bể T-02 sang phải 0.5m để chừa lối đi kiểm tra.',
    );
    await _pumpFrames(tester, count: 4);
    await tester.ensureVisible(find.byKey(const Key('feedback_submit_button')));
    await _pumpFrames(tester, count: 4);
    await tester.tap(find.byKey(const Key('feedback_submit_button')));
    await _pumpFrames(tester);
    expect(find.text('Yêu cầu chỉnh sửa'), findsWidgets);

    // Dismiss SnackBar before tapping bottom-positioned controls
    await _dismissSnackBars(tester);

    // Open Policy Approval dialog, scroll terms to bottom, accept and navigate to Orders BOM
    await tester.tap(find.byKey(const Key('action_approve_drawing')));
    await _pumpFrames(tester);
    expect(find.text('Điều khoản & Nghiệm thu Bản A2'), findsOneWidget);

    await tester.drag(find.byKey(const Key('policy_scroll_view')), const Offset(0, -1000));
    await _pumpFrames(tester, count: 4);
    await tester.ensureVisible(find.byType(Checkbox));
    await tester.tap(find.byType(Checkbox));
    await _pumpFrames(tester, count: 4);
    await tester.ensureVisible(find.byKey(const Key('policy_confirm_button')));
    await tester.tap(find.byKey(const Key('policy_confirm_button')));
    await _pumpFrames(tester);

    expect(find.text('Báo giá linh kiện (BOM) · Bản A2'), findsOneWidget);
    await _dismissSnackBars(tester);

    // Navigate to Account tab and log out back to LoginScreen
    await tester.tap(find.text('Tài khoản'));
    await _pumpFrames(tester);
    expect(find.text('Thông báo thời gian thực'), findsOneWidget);
    await tester.drag(find.byType(ListView).last, const Offset(0, -400));
    await _pumpFrames(tester, count: 4);
    await tester.ensureVisible(find.byKey(const Key('logout_button')));
    await tester.tap(find.byKey(const Key('logout_button')));
    await _pumpFrames(tester);

    expect(find.text('Chào mừng trở lại'), findsOneWidget);
  });
}
