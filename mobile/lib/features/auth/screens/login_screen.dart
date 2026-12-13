import 'package:flutter/material.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/rasora_logo.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/mock/rasora_mock_data.dart';
import '../../../data/models/auth_models.dart';

enum _AuthMode { login, register, forgotPassword }

class LoginScreen extends StatefulWidget {
  const LoginScreen({
    super.key,
    required this.onAuthenticated,
  });

  final ValueChanged<UserSession> onAuthenticated;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  _AuthMode _mode = _AuthMode.login;

  // Login controllers
  final _emailController = TextEditingController(text: RasoraMockData.demoCustomer.email);
  final _passwordController = TextEditingController(text: 'Password@123');
  bool _obscurePassword = true;
  String? _errorMessage;

  // Register controllers
  final _nameController = TextEditingController(text: 'Trần Minh Quân');
  final _phoneController = TextEditingController(text: '0908552119');
  final _addressController = TextEditingController(text: 'Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM');
  bool _emailOtpSent = false;
  bool _emailOtpVerified = false;
  bool _smsOtpSent = false;
  bool _smsOtpVerified = false;

  // Forgot password state
  bool _resetOtpSent = false;
  bool _resetCompleted = false;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    _nameController.dispose();
    _phoneController.dispose();
    _addressController.dispose();
    super.dispose();
  }

  void _switchMode(_AuthMode mode) {
    setState(() {
      _mode = mode;
      _errorMessage = null;
      _resetCompleted = false;
    });
  }

  void _submitLogin() {
    final email = _emailController.text.trim();
    final password = _passwordController.text;
    if (!RasoraFormatters.isValidEmail(email)) {
      setState(() => _errorMessage = 'Email chưa đúng định dạng. Vui lòng kiểm tra lại.');
      return;
    }
    if (password.trim().isEmpty) {
      setState(() => _errorMessage = 'Vui lòng nhập mật khẩu để tiếp tục.');
      return;
    }

    final isDemo = email.toLowerCase() == RasoraMockData.demoCustomer.email.toLowerCase();
    widget.onAuthenticated(
      UserSession(
        id: isDemo ? RasoraMockData.demoCustomer.id : 'USR-LOCAL',
        name: isDemo ? RasoraMockData.demoCustomer.name : email.split('@').first,
        email: email,
        phone: RasoraMockData.demoCustomer.phone,
        address: RasoraMockData.demoCustomer.address,
        role: UserRole.customer,
        authProvider: AuthProviderType.local,
      ),
    );
  }

  void _submitGoogleLogin() {
    widget.onAuthenticated(RasoraMockData.demoCustomer);
  }

  void _submitRegister() {
    final name = _nameController.text.trim();
    final email = _emailController.text.trim();
    final phone = _phoneController.text.trim();
    final address = _addressController.text.trim();
    final password = _passwordController.text;

    if (name.isEmpty || address.isEmpty || password.trim().length < 6) {
      setState(() => _errorMessage = 'Vui lòng điền đủ họ tên, địa chỉ trại và mật khẩu tối thiểu 6 ký tự.');
      return;
    }
    if (!RasoraFormatters.isValidEmail(email)) {
      setState(() => _errorMessage = 'Email đăng ký chưa hợp lệ.');
      return;
    }
    if (!RasoraFormatters.isValidVnPhone(phone)) {
      setState(() => _errorMessage = 'Số điện thoại cần đủ 10 chữ số bắt đầu bằng 0.');
      return;
    }
    if (!_emailOtpVerified || !_smsOtpVerified) {
      setState(() => _errorMessage = 'Vui lòng xác thực đủ OTP Email và SMS trước khi hoàn tất.');
      return;
    }

    widget.onAuthenticated(
      UserSession(
        id: 'USR-NEW',
        name: name,
        email: email,
        phone: phone,
        address: address,
        role: UserRole.customer,
        authProvider: AuthProviderType.local,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Scaffold(
      backgroundColor: RasoraColors.surfaceCanvas,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 28),
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 460),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _buildBrandHeroCard(textTheme),
                  const SizedBox(height: 16),
                  RasoraCard(
                    padding: const EdgeInsets.all(20),
                    borderRadius: RasoraRadius.xl,
                    shadows: RasoraShadows.md,
                    child: AnimatedSwitcher(
                      duration: const Duration(milliseconds: 220),
                      switchInCurve: Curves.easeOutCubic,
                      switchOutCurve: Curves.easeInCubic,
                      child: switch (_mode) {
                        _AuthMode.login => _buildLoginForm(textTheme),
                        _AuthMode.register => _buildRegisterForm(textTheme),
                        _AuthMode.forgotPassword => _buildForgotPasswordForm(textTheme),
                      },
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildBrandHeroCard(TextTheme textTheme) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(RasoraRadius.xl),
      child: Container(
        decoration: BoxDecoration(
          color: RasoraColors.aqua300,
          borderRadius: BorderRadius.circular(RasoraRadius.xl),
          border: Border.all(color: RasoraColors.aqua400.withValues(alpha: 0.45)),
          boxShadow: RasoraShadows.md,
        ),
        child: Stack(
          children: [
            Positioned.fill(
              child: CustomPaint(
                painter: _AquaWaveBackdropPainter(),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    alignment: WrapAlignment.spaceBetween,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      const RasoraGlassSurface(
                        padding: EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                        borderRadius: RasoraRadius.lg,
                        fillAlpha: 0.94,
                        child: RasoraLogo(size: RasoraLogoSize.sm, showSubtitle: true),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.65),
                          borderRadius: BorderRadius.circular(RasoraRadius.pill),
                          border: Border.all(color: Colors.white.withValues(alpha: 0.85)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            const Icon(
                              Icons.water_drop_rounded,
                              size: 13,
                              color: RasoraColors.textPrimary,
                            ),
                            const SizedBox(width: 4),
                            Text(
                              'Nước ngọt 0‰',
                              style: textTheme.labelSmall?.copyWith(
                                color: RasoraColors.textPrimary,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'Xem Bản vẽ 2D/3D & Nghiệm thu RAS',
                    style: textTheme.headlineSmall?.copyWith(
                      color: RasoraColors.textPrimary,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0,
                      height: 1.25,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    'Trực quan hóa mặt bằng bể nuôi, kiểm định AI Design Verifier và xác nhận đơn thiết bị ngay trên di động.',
                    style: textTheme.bodySmall?.copyWith(
                      color: RasoraColors.textPrimary.withValues(alpha: 0.86),
                      fontWeight: FontWeight.w500,
                      height: 1.45,
                    ),
                  ),
                  const SizedBox(height: 14),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      _heroFeatureChip(Icons.view_in_ar_rounded, 'Mô hình 3D'),
                      _heroFeatureChip(Icons.verified_user_rounded, 'AI Verifier 99,2đ'),
                      _heroFeatureChip(Icons.local_shipping_rounded, 'PayOS & Geohash'),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _heroFeatureChip(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(RasoraRadius.pill),
        border: Border.all(color: Colors.white.withValues(alpha: 0.9)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 14, color: RasoraColors.aqua800),
          const SizedBox(width: 5),
          Text(
            label,
            style: const TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: RasoraColors.textPrimary,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildErrorBanner() {
    if (_errorMessage == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: RasoraColors.dangerSoft,
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          border: Border.all(color: RasoraColors.dangerBorder),
        ),
        child: Row(
          children: [
            const Icon(Icons.error_outline_rounded, size: 18, color: RasoraColors.danger),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                _errorMessage!,
                style: const TextStyle(
                  fontSize: 12.5,
                  fontWeight: FontWeight.w600,
                  color: RasoraColors.danger,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLoginForm(TextTheme textTheme) {
    return Column(
      key: const ValueKey('auth_login'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Chào mừng trở lại',
                    style: textTheme.headlineSmall?.copyWith(
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Đăng nhập Cổng Khách hàng để xem bản vẽ thiết kế',
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            const RasoraStatusBadge(
              label: 'Customer',
              icon: Icons.person_outline_rounded,
              compact: true,
            ),
          ],
        ),
        const SizedBox(height: 14),
        // Quick demo preset banner
        InkWell(
          borderRadius: BorderRadius.circular(RasoraRadius.md),
          onTap: () {
            setState(() {
              _emailController.text = RasoraMockData.demoCustomer.email;
              _passwordController.text = 'Password@123';
              _errorMessage = null;
            });
          },
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(
              color: RasoraColors.aqua100.withValues(alpha: 0.7),
              borderRadius: BorderRadius.circular(RasoraRadius.md),
              border: Border.all(color: RasoraColors.aqua200),
            ),
            child: Row(
              children: [
                const Icon(Icons.auto_awesome_rounded, size: 16, color: RasoraColors.brandPrimary),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Tài khoản mẫu: ${RasoraMockData.demoCustomer.name} (REQ-2026-01)',
                    style: textTheme.bodySmall?.copyWith(
                      color: RasoraColors.brandPrimary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                const Icon(Icons.touch_app_rounded, size: 15, color: RasoraColors.brandPrimary),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        _buildErrorBanner(),
        Text('Email đăng nhập', style: textTheme.titleSmall?.copyWith(fontSize: 13)),
        const SizedBox(height: 6),
        TextField(
          key: const Key('login_email_field'),
          controller: _emailController,
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          decoration: const InputDecoration(
            hintText: 'name@rasora.vn',
            prefixIcon: Icon(Icons.mail_outline_rounded, color: RasoraColors.textMuted),
          ),
        ),
        const SizedBox(height: 14),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('Mật khẩu', style: textTheme.titleSmall?.copyWith(fontSize: 13)),
            TextButton(
              onPressed: () => _switchMode(_AuthMode.forgotPassword),
              style: TextButton.styleFrom(
                minimumSize: const Size(48, 36),
                padding: const EdgeInsets.symmetric(horizontal: 6),
              ),
              child: const Text('Quên mật khẩu?'),
            ),
          ],
        ),
        TextField(
          key: const Key('login_password_field'),
          controller: _passwordController,
          obscureText: _obscurePassword,
          onSubmitted: (_) => _submitLogin(),
          decoration: InputDecoration(
            hintText: 'Nhập mật khẩu',
            prefixIcon: const Icon(Icons.lock_outline_rounded, color: RasoraColors.textMuted),
            suffixIcon: IconButton(
              tooltip: _obscurePassword ? 'Hiện mật khẩu' : 'Ẩn mật khẩu',
              onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
              icon: Icon(
                _obscurePassword ? Icons.visibility_outlined : Icons.visibility_off_outlined,
                color: RasoraColors.textMuted,
              ),
            ),
          ),
        ),
        const SizedBox(height: 18),
        ElevatedButton.icon(
          key: const Key('login_submit_button'),
          onPressed: _submitLogin,
          icon: const Icon(Icons.arrow_forward_rounded, size: 18),
          label: const Text('Đăng nhập xem bản vẽ'),
        ),
        const SizedBox(height: 14),
        Row(
          children: [
            const Expanded(child: Divider()),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Text(
                'hoặc tiếp tục với',
                style: textTheme.bodySmall?.copyWith(fontSize: 11.5),
              ),
            ),
            const Expanded(child: Divider()),
          ],
        ),
        const SizedBox(height: 14),
        OutlinedButton(
          key: const Key('login_google_button'),
          onPressed: _submitGoogleLogin,
          style: OutlinedButton.styleFrom(
            side: const BorderSide(color: RasoraColors.borderSubtle, width: 1.5),
            foregroundColor: RasoraColors.textPrimary,
            backgroundColor: RasoraColors.surfaceCard,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SizedBox(
                width: 18,
                height: 18,
                child: CustomPaint(painter: _GoogleMarkPainter()),
              ),
              const SizedBox(width: 10),
              const Flexible(
                child: Text(
                  'Đăng nhập với Google (OAuth2)',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        const Divider(),
        const SizedBox(height: 8),
        Wrap(
          alignment: WrapAlignment.center,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text('Chưa có tài khoản khách hàng?', style: textTheme.bodySmall),
            TextButton(
              key: const Key('switch_to_register_button'),
              onPressed: () => _switchMode(_AuthMode.register),
              child: const Text('Đăng ký ngay'),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildRegisterForm(TextTheme textTheme) {
    final canSubmit = _emailOtpVerified && _smsOtpVerified;
    return Column(
      key: const ValueKey('auth_register'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: () => _switchMode(_AuthMode.login),
              icon: const Icon(Icons.arrow_back_rounded, color: RasoraColors.brandPrimary),
              tooltip: 'Quay lại đăng nhập',
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Đăng ký Khách hàng',
                    style: textTheme.titleLarge?.copyWith(letterSpacing: 0),
                  ),
                  Text(
                    'Xác thực kép OTP Email & SMS SĐT',
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        _buildErrorBanner(),
        TextField(
          controller: _nameController,
          decoration: const InputDecoration(
            labelText: 'Họ và tên',
            prefixIcon: Icon(Icons.person_outline_rounded),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                onChanged: (_) => setState(() {
                  _emailOtpSent = false;
                  _emailOtpVerified = false;
                }),
                decoration: const InputDecoration(
                  labelText: 'Email',
                  prefixIcon: Icon(Icons.mail_outline_rounded),
                ),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              height: 48,
              child: _emailOtpVerified
                  ? const Center(
                      child: RasoraStatusBadge(
                        label: 'Email OK',
                        icon: Icons.check_circle_rounded,
                        tone: RasoraBadgeTone.success,
                      ),
                    )
                  : ElevatedButton(
                      onPressed: () {
                        setState(() {
                          if (!_emailOtpSent) {
                            _emailOtpSent = true;
                          } else {
                            _emailOtpVerified = true;
                          }
                        });
                      },
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        backgroundColor: _emailOtpSent ? RasoraColors.aqua300 : RasoraColors.aqua100,
                      ),
                      child: Text(
                        _emailOtpSent ? 'Xác nhận 8492' : 'Gửi OTP',
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: TextField(
                controller: _phoneController,
                keyboardType: TextInputType.phone,
                onChanged: (_) => setState(() {
                  _smsOtpSent = false;
                  _smsOtpVerified = false;
                }),
                decoration: const InputDecoration(
                  labelText: 'Số điện thoại',
                  prefixIcon: Icon(Icons.phone_outlined),
                ),
              ),
            ),
            const SizedBox(width: 8),
            SizedBox(
              height: 48,
              child: _smsOtpVerified
                  ? const Center(
                      child: RasoraStatusBadge(
                        label: 'SMS OK',
                        icon: Icons.check_circle_rounded,
                        tone: RasoraBadgeTone.success,
                      ),
                    )
                  : ElevatedButton(
                      onPressed: () {
                        setState(() {
                          if (!_smsOtpSent) {
                            _smsOtpSent = true;
                          } else {
                            _smsOtpVerified = true;
                          }
                        });
                      },
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        backgroundColor: _smsOtpSent ? RasoraColors.aqua300 : RasoraColors.aqua100,
                      ),
                      child: Text(
                        _smsOtpSent ? 'Xác nhận 3109' : 'Gửi SMS',
                        style: const TextStyle(fontSize: 12),
                      ),
                    ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _addressController,
          decoration: const InputDecoration(
            labelText: 'Địa chỉ trang trại',
            prefixIcon: Icon(Icons.location_on_outlined),
          ),
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _passwordController,
          obscureText: true,
          decoration: const InputDecoration(
            labelText: 'Mật khẩu',
            prefixIcon: Icon(Icons.lock_outline_rounded),
          ),
        ),
        const SizedBox(height: 18),
        ElevatedButton(
          onPressed: canSubmit ? _submitRegister : null,
          child: Text(
            canSubmit ? 'Hoàn tất Đăng ký Customer' : 'Xác thực đủ OTP Email & SMS để tiếp tục',
          ),
        ),
      ],
    );
  }

  Widget _buildForgotPasswordForm(TextTheme textTheme) {
    return Column(
      key: const ValueKey('auth_forgot'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            IconButton(
              onPressed: () => _switchMode(_AuthMode.login),
              icon: const Icon(Icons.arrow_back_rounded, color: RasoraColors.brandPrimary),
              tooltip: 'Quay lại đăng nhập',
            ),
            const SizedBox(width: 4),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Khôi phục mật khẩu',
                    style: textTheme.titleLarge?.copyWith(letterSpacing: 0),
                  ),
                  Text(
                    'Nhận mã OTP qua Email để đặt lại mật khẩu',
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        TextField(
          controller: _emailController,
          keyboardType: TextInputType.emailAddress,
          decoration: const InputDecoration(
            labelText: 'Email đã đăng ký',
            prefixIcon: Icon(Icons.mail_outline_rounded),
          ),
        ),
        const SizedBox(height: 16),
        if (_resetCompleted)
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: RasoraColors.successSoft,
              borderRadius: BorderRadius.circular(RasoraRadius.md),
              border: Border.all(color: RasoraColors.successBorder),
            ),
            child: const Row(
              children: [
                Icon(Icons.check_circle_rounded, color: RasoraColors.success, size: 18),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Đã đặt lại mật khẩu thành công. Bạn có thể quay lại đăng nhập.',
                    style: TextStyle(
                      fontSize: 12.5,
                      fontWeight: FontWeight.w700,
                      color: RasoraColors.success,
                    ),
                  ),
                ),
              ],
            ),
          )
        else if (!_resetOtpSent)
          ElevatedButton.icon(
            onPressed: () => setState(() => _resetOtpSent = true),
            icon: const Icon(Icons.send_rounded, size: 18),
            label: const Text('Gửi OTP qua Email (Nodemailer)'),
          )
        else
          ElevatedButton.icon(
            onPressed: () => setState(() => _resetCompleted = true),
            icon: const Icon(Icons.key_rounded, size: 18),
            label: const Text('Xác nhận OTP 6621 & Lưu mật khẩu mới'),
          ),
        const SizedBox(height: 12),
        TextButton(
          onPressed: () => _switchMode(_AuthMode.login),
          child: const Text('Quay lại Đăng nhập'),
        ),
      ],
    );
  }
}

class _AquaWaveBackdropPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final ringPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.24)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;

    final center = Offset(size.width * 0.86, size.height * 0.25);
    canvas.drawCircle(center, 58, ringPaint);
    canvas.drawCircle(center, 102, ringPaint);
    canvas.drawCircle(center, 148, ringPaint);

    final arcPaint = Paint()
      ..color = Colors.white.withValues(alpha: 0.22)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 16
      ..strokeCap = StrokeCap.round;

    final path = Path()
      ..moveTo(-20, size.height * 0.88)
      ..cubicTo(
        size.width * 0.25,
        size.height * 0.45,
        size.width * 0.65,
        size.height * 0.28,
        size.width + 20,
        size.height * 0.62,
      );
    canvas.drawPath(path, arcPaint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _GoogleMarkPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final r = size.width / 2;
    final center = Offset(r, r);
    final stroke = size.width * 0.21;
    final rect = Rect.fromCircle(center: center, radius: r - stroke / 2);

    Paint arcPaint(Color c) => Paint()
      ..color = c
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..strokeCap = StrokeCap.butt;

    // Red top-left
    canvas.drawArc(rect, -2.55, 1.85, false, arcPaint(const Color(0xFFEA4335)));
    // Yellow left
    canvas.drawArc(rect, 2.35, 1.38, false, arcPaint(const Color(0xFFFBBC05)));
    // Green bottom
    canvas.drawArc(rect, 0.72, 1.65, false, arcPaint(const Color(0xFF34A853)));
    // Blue right
    canvas.drawArc(rect, -0.15, 0.90, false, arcPaint(const Color(0xFF4285F4)));

    // Blue crossbar
    canvas.drawLine(
      Offset(r, r),
      Offset(size.width - stroke * 0.25, r),
      Paint()
        ..color = const Color(0xFF4285F4)
        ..strokeWidth = stroke
        ..strokeCap = StrokeCap.butt,
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
