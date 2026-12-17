"use client";

/**
 * [UI Component] Không gian làm việc theo route riêng cho Khách hàng (/customer)
 * Mục đích: Bọc CustomerPortal trong RoleLayoutShell và nối các hành động nghiệp vụ (tạo yêu cầu, chat, duyệt bản vẽ, báo hết kho, đặt/cập nhật đơn) với WorkspaceProvider.
 */

import React from "react";
import type { OrderRecord } from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import RoleLayoutShell from "@/components/workspace/RoleLayoutShell";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import CustomerPortal from "./CustomerPortal";

export default function CustomerWorkspace() {
  const {
    session,
    requests,
    releases,
    warehouse,
    orders,
    setRequests,
    setReleases,
    setWarehouse,
    setOrders,
    sendChatMessage,
    pushNotif,
  } = useWorkspace();

  const myRequests = session
    ? requests.filter((r) => r.customerEmail === session.email)
    : [];
  const myReleases = releases.filter((rel) =>
    myRequests.some((r) => r.id === rel.requestId),
  );
  const myOrders = session
    ? orders.filter((o) => o.customerEmail === session.email)
    : [];

  return (
    <RoleLayoutShell requiredRole="customer">
      {session && (
        <CustomerPortal
          session={session}
          requests={myRequests}
          releases={myReleases}
          warehouse={warehouse}
          orders={myOrders}
          onSubmitIntakeRequest={(newReq) => {
            const nextNumber =
              requests.reduce(
                (max, r) => Math.max(max, Number(r.id.split("-").pop()) || 0),
                0,
              ) + 1;
            const id = `REQ-2026-${String(nextNumber).padStart(2, "0")}`;
            setRequests((prev) => [
              {
                ...newReq,
                id,
                customerEmail: session.email,
                createdAt: "Vừa xong",
                status: "queued",
                specLocked: false,
                chatMessages: [],
                aiTechnicalBrief: `${newReq.scaleKg}kg ${newReq.fishSpecies} (Nước ngọt 0‰) sinh ${newReq.no2EstimateKgDay}kg NO₂ & ${newReq.no3EstimateKgDay}kg NO₃/ngày.`,
              },
              ...prev,
            ]);
            pushNotif(
              "WebSocket.io",
              `Đã nhận cọc ${formatVnd(newReq.depositPaidVnd)} (PayOS) & đẩy ${id} vào Queue!`,
            );
          }}
          onSendChatMessage={(reqId, txt) =>
            sendChatMessage(reqId, txt, "customer")
          }
          onAcceptRelease={(relId) => {
            setReleases((prev) =>
              prev.map((r) =>
                r.id === relId
                  ? { ...r, policyAccepted: true, status: "accepted" }
                  : r,
              ),
            );
          }}
          onSendFeedback={(relId, msg) => {
            setReleases((prev) =>
              prev.map((r) =>
                r.id === relId
                  ? {
                      ...r,
                      status: "revision_requested",
                      customerFeedback: [
                        ...r.customerFeedback,
                        {
                          id: `fb-${Date.now()}`,
                          author: session.name,
                          message: msg,
                          createdAt: "Vừa xong",
                        },
                      ],
                    }
                  : r,
              ),
            );
            pushNotif(
              "WebSocket.io",
              `Customer gửi phản hồi thực tế yêu cầu sửa bản vẽ: "${msg}"`,
            );
          }}
          onTriggerAdminRestockAlert={(sku) => {
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku ? { ...w, restockAlertSent: true } : w,
              ),
            );
            pushNotif(
              "WebSocket.io",
              `Mã ${sku} hết hàng -> Hệ thống đã báo Admin nhập kho (Nhánh 3)!`,
            );
          }}
          onCreateOrder={(
            quote,
            deliveryMethod,
            recipientName,
            phone,
            address,
          ) => {
            if (quote.totalAmount <= 0) return;
            const newOrd: OrderRecord = {
              id: `ORD-${Date.now().toString().slice(-6)}`,
              customerName: session.name,
              customerEmail: session.email,
              recipientName,
              phone,
              requestId: quote.requestId,
              versionTag: quote.versionTag,
              items: quote.items,
              designBalanceDue: quote.designBalanceDue,
              componentsTotal: quote.componentsTotal,
              totalAmount: quote.totalAmount,
              paymentGateway: "PayOS",
              deliveryMethod,
              address,
              geohash: deliveryMethod === "shipping" ? "w3gvxb" : undefined,
              nearestWarehouse:
                deliveryMethod === "shipping"
                  ? "Kho Củ Chi (4.2 km)"
                  : undefined,
              paymentStatus: "paid",
              shippingStatus: "preparing",
              createdAt: new Date().toLocaleString("vi-VN"),
            };
            setWarehouse((prev) =>
              prev.map((w) => {
                const bought = quote.items.find((s) => s.sku === w.sku);
                if (!bought) return w;
                const nextQty = Math.max(0, w.stockQty - bought.qty);
                return {
                  ...w,
                  stockQty: nextQty,
                  restockAlertSent: nextQty === 0,
                };
              }),
            );
            setOrders((prev) => [newOrd, ...prev]);
            pushNotif(
              "FCM",
              `Thanh toán ${formatVnd(quote.totalAmount)} thành công. Đơn ${newOrd.id} đang được chuẩn bị.`,
            );
          }}
          onUpdateOrderStatus={(orderId, status) => {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId ? { ...o, shippingStatus: status } : o,
              ),
            );
            pushNotif(
              "WebSocket.io",
              status === "delivered"
                ? `Khách hàng đã xác nhận nhận hàng thành công đơn #${orderId}!`
                : status === "cancelled"
                  ? `Khách hàng đã hủy đơn hàng #${orderId}!`
                  : `Cập nhật trạng thái đơn #${orderId} -> ${status}`,
            );
          }}
        />
      )}
    </RoleLayoutShell>
  );
}
