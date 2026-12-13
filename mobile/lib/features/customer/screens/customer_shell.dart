import 'package:flutter/material.dart';
import '../../../core/theme/rasora_tokens.dart';
import '../../../core/utils/formatters.dart';
import '../../../core/widgets/rasora_logo.dart';
import '../../../core/widgets/status_badge.dart';
import '../../../data/mock/rasora_mock_data.dart';
import '../../../data/models/auth_models.dart';
import '../../../data/models/ras_models.dart';
import 'account_screen.dart';
import 'drawing_viewer_screen.dart';
import 'orders_bom_screen.dart';
import 'request_summary_screen.dart';

class CustomerShell extends StatefulWidget {
  const CustomerShell({
    super.key,
    required this.session,
    required this.onLogout,
  });

  final UserSession session;
  final VoidCallback onLogout;

  @override
  State<CustomerShell> createState() => _CustomerShellState();
}

class _CustomerShellState extends State<CustomerShell> {
  int _tabIndex = 0; // Default to Bản vẽ (Drawing Viewer)
  late List<ReleasedVersion> _releases;
  late String _activeReleaseId;
  late List<ChatMessage> _chatMessages;
  late List<ConsultationRequest> _requests;
  late List<OrderRecord> _orders;
  late List<AppNotification> _notifications;

  @override
  void initState() {
    super.initState();
    _releases = List<ReleasedVersion>.from(RasoraMockData.initialReleases);
    _activeReleaseId = _releases.first.id;
    _chatMessages = List<ChatMessage>.from(RasoraMockData.initialChatMessages);
    _requests = List<ConsultationRequest>.from(RasoraMockData.initialRequests);
    _orders = List<OrderRecord>.from(RasoraMockData.initialOrders);
    _notifications = List<AppNotification>.from(RasoraMockData.initialNotifications);
  }

  ReleasedVersion get _activeRelease => _releases.firstWhere(
        (r) => r.id == _activeReleaseId,
        orElse: () => _releases.first,
      );

  void _handleSubmitFeedback(String releaseId, String category, String message) {
    setState(() {
      _releases = _releases.map((rel) {
        if (rel.id != releaseId) return rel;
        final updatedLog = [
          ...rel.feedbackLog,
          CustomerFeedbackEntry(
            id: 'fb-${DateTime.now().millisecondsSinceEpoch}',
            category: category,
            message: message,
            createdAt: 'Vừa gửi',
          ),
        ];
        return rel.copyWith(
          status: ReleaseStatus.revisionRequested,
          feedbackLog: updatedLog,
        );
      }).toList();

      _chatMessages = [
        ..._chatMessages,
        ChatMessage(
          id: 'm-${DateTime.now().millisecondsSinceEpoch}',
          senderRole: UserRole.customer,
          senderName: widget.session.name,
          text: '[$category] $message',
          createdAt: 'Vừa xong',
        ),
      ];
    });

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Đã gửi yêu cầu chỉnh sửa cho Designer.'),
      ),
    );
  }

  void _handleAcceptRelease(String releaseId) {
    setState(() {
      _releases = _releases.map((rel) {
        if (rel.id != releaseId) return rel;
        return rel.copyWith(
          status: ReleaseStatus.accepted,
          policyAccepted: true,
        );
      }).toList();
    });

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Nghiệm thu bản vẽ thành công! Đã mở báo giá BOM.'),
      ),
    );
  }

  void _handleSendChat(String text) {
    setState(() {
      _chatMessages = [
        ..._chatMessages,
        ChatMessage(
          id: 'm-${DateTime.now().millisecondsSinceEpoch}',
          senderRole: UserRole.customer,
          senderName: widget.session.name,
          text: text,
          createdAt: 'Vừa xong',
        ),
      ];
    });
  }

  void _handlePlaceBomOrder() {
    final rel = _activeRelease;
    final items = rel.snapshotModel.equipments
        .map(
          (e) => OrderItem(sku: e.sku, name: e.name, qty: 1, unitPrice: e.unitPrice),
        )
        .toList();
    final compTotal = items.fold<int>(0, (s, i) => s + i.unitPrice);
    const balanceDue = 3000000;

    setState(() {
      _orders = [
        OrderRecord(
          id: 'ORD-RAS-${8823 + _orders.length}',
          requestId: rel.requestId,
          versionTag: rel.versionTag,
          items: items,
          designBalanceDue: balanceDue,
          componentsTotal: compTotal,
          totalAmount: compTotal + balanceDue,
          nearestWarehouse: 'Kho Củ Chi (4,2 km)',
          deliveryMethodLabel: 'Giao tận trại (Xe tải 1,5T)',
          address: widget.session.address,
          paymentStatusLabel: 'Đã thanh toán PayOS',
          shippingStatusLabel: 'Đang chuẩn bị xuất kho',
          trackingCode: 'VN-RAS-${89010 + _orders.length}',
          createdAt: 'Vừa tạo',
        ),
        ..._orders,
      ];
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Đã tạo đơn BOM Bản ${rel.versionTag} (${RasoraFormatters.vnd(compTotal + balanceDue)}) qua PayOS.',
        ),
      ),
    );
  }

  void _showNotificationsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        decoration: const BoxDecoration(
          color: RasoraColors.surfaceCard,
          borderRadius: BorderRadius.vertical(top: Radius.circular(RasoraRadius.xl)),
        ),
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Thông báo hệ thống',
                  style: Theme.of(ctx).textTheme.titleMedium?.copyWith(letterSpacing: 0),
                ),
                IconButton(
                  onPressed: () => Navigator.of(ctx).pop(),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
            const SizedBox(height: 8),
            ..._notifications.map(
              (n) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: RasoraColors.aqua50,
                    borderRadius: BorderRadius.circular(RasoraRadius.md),
                    border: Border.all(color: RasoraColors.borderSubtle),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.notifications_active_outlined, size: 16, color: RasoraColors.brandPrimary),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          n.title,
                          style: const TextStyle(fontSize: 12, color: RasoraColors.textPrimary),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Text(n.time, style: const TextStyle(fontSize: 10.5, color: RasoraColors.textMuted)),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final unreadCount = _notifications.where((n) => n.unread).length;

    return Scaffold(
      backgroundColor: RasoraColors.surfaceCanvas,
      appBar: AppBar(
        titleSpacing: 14,
        title: const FittedBox(
          fit: BoxFit.scaleDown,
          alignment: Alignment.centerLeft,
          child: RasoraLogo(size: RasoraLogoSize.sm),
        ),
        actions: [
          const Padding(
            padding: EdgeInsets.symmetric(vertical: 12),
            child: RasoraStatusBadge(
              label: 'Nước ngọt 0‰',
              icon: Icons.water_drop_rounded,
              tone: RasoraBadgeTone.aqua,
              compact: true,
            ),
          ),
          IconButton(
            tooltip: 'Thông báo',
            onPressed: _showNotificationsSheet,
            icon: Stack(
              clipBehavior: Clip.none,
              children: [
                const Icon(Icons.notifications_none_rounded, color: RasoraColors.textPrimary),
                if (unreadCount > 0)
                  Positioned(
                    right: -2,
                    top: -2,
                    child: Container(
                      width: 15,
                      height: 15,
                      alignment: Alignment.center,
                      decoration: const BoxDecoration(
                        shape: BoxShape.circle,
                        color: RasoraColors.brandPrimary,
                      ),
                      child: Text(
                        '$unreadCount',
                        style: const TextStyle(
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                          color: Colors.white,
                        ),
                      ),
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: 4),
        ],
      ),
      body: IndexedStack(
        index: _tabIndex,
        children: [
          DrawingViewerScreen(
            releases: _releases,
            activeRelease: _activeRelease,
            messages: _chatMessages,
            onSelectRelease: (id) => setState(() => _activeReleaseId = id),
            onSubmitFeedback: _handleSubmitFeedback,
            onAcceptRelease: _handleAcceptRelease,
            onSendChatMessage: _handleSendChat,
            onNavigateToOrders: () => setState(() => _tabIndex = 2),
          ),
          RequestSummaryScreen(
            requests: _requests,
            onCreateRequest: (req) {
              setState(() => _requests = [req, ..._requests]);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(content: Text('Đã tạo hồ sơ ${req.id}.')),
              );
            },
            onViewDrawing: () => setState(() => _tabIndex = 0),
          ),
          OrdersBomScreen(
            session: widget.session,
            activeRelease: _activeRelease,
            orders: _orders,
            onPlaceBomOrder: _handlePlaceBomOrder,
          ),
          AccountScreen(
            session: widget.session,
            notifications: _notifications,
            onLogout: widget.onLogout,
          ),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: RasoraColors.surfaceCard,
          border: Border(top: BorderSide(color: RasoraColors.borderSubtle)),
        ),
        child: BottomNavigationBar(
          currentIndex: _tabIndex,
          onTap: (idx) => setState(() => _tabIndex = idx),
          items: const [
            BottomNavigationBarItem(
              icon: Icon(Icons.view_in_ar_outlined),
              activeIcon: Icon(Icons.view_in_ar_rounded),
              label: 'Bản vẽ',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.assignment_outlined),
              activeIcon: Icon(Icons.assignment_rounded),
              label: 'Yêu cầu',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.shopping_bag_outlined),
              activeIcon: Icon(Icons.shopping_bag_rounded),
              label: 'Đơn hàng',
            ),
            BottomNavigationBarItem(
              icon: Icon(Icons.person_outline_rounded),
              activeIcon: Icon(Icons.person_rounded),
              label: 'Tài khoản',
            ),
          ],
        ),
      ),
    );
  }
}
