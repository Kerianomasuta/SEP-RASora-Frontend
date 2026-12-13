import 'package:flutter/material.dart';
import 'core/theme/rasora_theme.dart';
import 'data/models/auth_models.dart';
import 'features/auth/screens/login_screen.dart';
import 'features/customer/screens/customer_shell.dart';

class RasoraApp extends StatefulWidget {
  const RasoraApp({super.key});

  @override
  State<RasoraApp> createState() => _RasoraAppState();
}

class _RasoraAppState extends State<RasoraApp> {
  UserSession? _session;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'RASora Mobile',
      debugShowCheckedModeBanner: false,
      theme: RasoraTheme.light(),
      home: AnimatedSwitcher(
        duration: const Duration(milliseconds: 240),
        child: _session == null
            ? LoginScreen(
                key: const ValueKey('login_screen'),
                onAuthenticated: (session) => setState(() => _session = session),
              )
            : CustomerShell(
                key: ValueKey('customer_shell_${_session!.id}'),
                session: _session!,
                onLogout: () => setState(() => _session = null),
              ),
      ),
    );
  }
}
