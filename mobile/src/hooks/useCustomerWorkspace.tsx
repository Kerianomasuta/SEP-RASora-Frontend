import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import type {
  AppNotification,
  ChatMessage,
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
} from "../models";
import { customerService } from "../services/customerService";
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_RELEASES,
  INITIAL_REQUESTS,
} from "../services/mockData";
import { formatVnd } from "../utils/formatters";
import { useAuth } from "./useAuth";
import { useToast } from "./useToast";

interface CustomerWorkspaceContextValue {
  releases: ReleasedVersion[];
  activeRelease: ReleasedVersion;
  chatMessages: ChatMessage[];
  requests: ConsultationRequest[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  unreadCount: number;
  selectRelease: (releaseId: string) => void;
  submitFeedback: (releaseId: string, category: string, message: string) => void;
  acceptRelease: (releaseId: string) => void;
  sendChatMessage: (text: string) => void;
  createRequest: (req: ConsultationRequest) => void;
  placeBomOrder: () => void;
  markNotificationsRead: () => void;
}

const CustomerWorkspaceContext = createContext<CustomerWorkspaceContextValue | null>(null);

export function CustomerWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const { showToast } = useToast();

  const [releases, setReleases] = useState<ReleasedVersion[]>(INITIAL_RELEASES);
  const [activeReleaseId, setActiveReleaseId] = useState<string>(INITIAL_RELEASES[0].id);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_MESSAGES);
  const [requests, setRequests] = useState<ConsultationRequest[]>(INITIAL_REQUESTS);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);

  const activeRelease = useMemo(
    () => releases.find((r) => r.id === activeReleaseId) ?? releases[0],
    [releases, activeReleaseId]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const selectRelease = useCallback((releaseId: string) => {
    setActiveReleaseId(releaseId);
  }, []);

  const submitFeedback = useCallback(
    (releaseId: string, category: string, message: string) => {
      const nowId = Date.now();
      setReleases((prev) =>
        prev.map((rel) => {
          if (rel.id !== releaseId) return rel;
          return {
            ...rel,
            status: "revision_requested",
            feedbackLog: [
              ...rel.feedbackLog,
              {
                id: `fb-${nowId}`,
                category,
                message,
                createdAt: "Vừa gửi",
              },
            ],
          };
        })
      );

      setChatMessages((prev) => [
        ...prev,
        {
          id: `m-${nowId}`,
          senderRole: "customer",
          senderName: session?.name ?? "Khách hàng",
          text: `[${category}] ${message}`,
          createdAt: "Vừa xong",
        },
      ]);

      void customerService.submitReleaseFeedback(releaseId, category, message);
      showToast("Đã gửi yêu cầu chỉnh sửa cho Designer.");
    },
    [session?.name, showToast]
  );

  const acceptRelease = useCallback(
    (releaseId: string) => {
      setReleases((prev) =>
        prev.map((rel) =>
          rel.id === releaseId
            ? { ...rel, status: "accepted", policyAccepted: true }
            : rel
        )
      );
      void customerService.acceptRelease(releaseId);
      showToast("Nghiệm thu bản vẽ thành công! Đã mở báo giá BOM.");
    },
    [showToast]
  );

  const sendChatMessage = useCallback(
    (text: string) => {
      setChatMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          senderRole: "customer",
          senderName: session?.name ?? "Khách hàng",
          text,
          createdAt: "Vừa xong",
        },
      ]);
    },
    [session?.name]
  );

  const createRequest = useCallback(
    (req: ConsultationRequest) => {
      setRequests((prev) => [req, ...prev]);
      void customerService.createRequest(req);
      showToast(`Đã tạo hồ sơ ${req.id}.`);
    },
    [showToast]
  );

  const placeBomOrder = useCallback(() => {
    const items = activeRelease.snapshotModel.equipments.map((e) => ({
      sku: e.sku,
      name: e.name,
      qty: 1,
      unitPrice: e.unitPrice,
    }));
    const compTotal = items.reduce((sum, i) => sum + i.unitPrice, 0);
    const balanceDue = 3_000_000;
    const totalAmount = compTotal + balanceDue;

    const newOrder: OrderRecord = {
      id: `ORD-RAS-${8823 + orders.length}`,
      requestId: activeRelease.requestId,
      versionTag: activeRelease.versionTag,
      items,
      designBalanceDue: balanceDue,
      componentsTotal: compTotal,
      totalAmount,
      nearestWarehouse: "Kho Củ Chi (4,2 km)",
      deliveryMethodLabel: "Giao tận trại (Xe tải 1,5T)",
      address: session?.address ?? "Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM",
      paymentStatusLabel: "Đã thanh toán PayOS",
      shippingStatusLabel: "Đang chuẩn bị xuất kho",
      trackingCode: `VN-RAS-${89010 + orders.length}`,
      createdAt: "Vừa tạo",
    };

    setOrders((prev) => [newOrder, ...prev]);
    void customerService.placeBomOrder(newOrder);
    showToast(
      `Đã tạo đơn BOM Bản ${activeRelease.versionTag} (${formatVnd(totalAmount)}) qua PayOS.`
    );
  }, [activeRelease, orders.length, session?.address, showToast]);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const value = useMemo(
    () => ({
      releases,
      activeRelease,
      chatMessages,
      requests,
      orders,
      notifications,
      unreadCount,
      selectRelease,
      submitFeedback,
      acceptRelease,
      sendChatMessage,
      createRequest,
      placeBomOrder,
      markNotificationsRead,
    }),
    [
      releases,
      activeRelease,
      chatMessages,
      requests,
      orders,
      notifications,
      unreadCount,
      selectRelease,
      submitFeedback,
      acceptRelease,
      sendChatMessage,
      createRequest,
      placeBomOrder,
      markNotificationsRead,
    ]
  );

  return (
    <CustomerWorkspaceContext.Provider value={value}>
      {children}
    </CustomerWorkspaceContext.Provider>
  );
}

export function useCustomerWorkspace(): CustomerWorkspaceContextValue {
  const ctx = useContext(CustomerWorkspaceContext);
  if (!ctx) {
    throw new Error("useCustomerWorkspace must be used within CustomerWorkspaceProvider");
  }
  return ctx;
}
