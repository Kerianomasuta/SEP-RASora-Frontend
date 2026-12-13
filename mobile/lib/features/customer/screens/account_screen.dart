import 'package:flutter/material.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/widgets/glass_card.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/models/auth_models.dart';
import '../../../data/models/ras_models.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({
    super.key,
    required this.session,
    required this.notifications,
    required this.onLogout,
  });

  final UserSession session;
  final List<AppNotification> notifications;
  final VoidCallback onLogout;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return ListView(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
      children: [
        RasoraCard(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  CircleAvatar(
                    radius: 26,
                    backgroundColor: RasoraColors.aqua300,
                    child: Text(
                      session.name.isNotEmpty ? session.name[0].toUpperCase() : 'K',
                      style: const TextStyle(
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.textPrimary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          session.name,
                          style: textTheme.titleMedium?.copyWith(letterSpacing: 0),
                        ),
                        const SizedBox(height: 2),
                        Text(session.email, style: textTheme.bodySmall),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  RasoraStatusBadge(
                    label: session.authProvider == AuthProviderType.google
                        ? 'Google OAuth2'
                        : 'Tài khoản Email',
                    icon: Icons.verified_user_outlined,
                    tone: RasoraBadgeTone.info,
                    compact: true,
                  ),
                  const RasoraStatusBadge(
                    label: 'OTP Email & SMS đã xác thực',
                    icon: Icons.check_circle_outline_rounded,
                    tone: RasoraBadgeTone.success,
                    compact: true,
                  ),
                ],
              ),
              const Divider(height: 22),
              _infoLine(Icons.phone_outlined, 'Số điện thoại', session.phone),
              const SizedBox(height: 8),
              _infoLine(Icons.location_on_outlined, 'Địa chỉ trang trại', session.address),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'Thông báo thời gian thực',
          style: textTheme.titleMedium?.copyWith(letterSpacing: 0),
        ),
        const SizedBox(height: 10),
        ...notifications.map(
          (n) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: RasoraCard(
              padding: const EdgeInsets.all(12),
              borderRadius: RasoraRadius.md,
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                    decoration: BoxDecoration(
                      color: RasoraColors.aqua100,
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      n.channel,
                      style: const TextStyle(
                        fontSize: 10,
                        fontWeight: FontWeight.w800,
                        color: RasoraColors.brandPrimary,
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      n.title,
                      style: const TextStyle(
                        fontSize: 12.5,
                        color: RasoraColors.textPrimary,
                        height: 1.35,
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  Text(n.time, style: textTheme.bodySmall?.copyWith(fontSize: 10.5)),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),
        OutlinedButton.icon(
          key: const Key('logout_button'),
          onPressed: onLogout,
          style: OutlinedButton.styleFrom(
            foregroundColor: RasoraColors.danger,
            side: const BorderSide(color: RasoraColors.danger, width: 1.5),
          ),
          icon: const Icon(Icons.logout_rounded, size: 18),
          label: const Text('Đăng xuất khỏi tài khoản'),
        ),
      ],
    );
  }

  Widget _infoLine(IconData icon, String label, String value) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 17, color: RasoraColors.brandPrimary),
        const SizedBox(width: 8),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(fontSize: 11, color: RasoraColors.textMuted)),
              Text(
                value,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: RasoraColors.textPrimary,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
