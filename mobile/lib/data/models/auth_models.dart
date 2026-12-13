enum UserRole { customer, designer, admin }

enum AuthProviderType { local, google }

class UserSession {
  const UserSession({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.address,
    required this.role,
    required this.authProvider,
    this.isEmailVerified = true,
    this.isSmsVerified = true,
  });

  final String id;
  final String name;
  final String email;
  final String phone;
  final String address;
  final UserRole role;
  final AuthProviderType authProvider;
  final bool isEmailVerified;
  final bool isSmsVerified;

  UserSession copyWith({
    String? name,
    String? phone,
    String? address,
  }) {
    return UserSession(
      id: id,
      name: name ?? this.name,
      email: email,
      phone: phone ?? this.phone,
      address: address ?? this.address,
      role: role,
      authProvider: authProvider,
      isEmailVerified: isEmailVerified,
      isSmsVerified: isSmsVerified,
    );
  }
}
