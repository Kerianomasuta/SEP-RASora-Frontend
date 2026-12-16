"use client";

/**
 * [UI Component] Không gian làm việc theo route riêng cho Quản trị viên (/admin)
 * Mục đích: Bọc AdminConsole trong RoleLayoutShell và kết nối thao tác quản lý người dùng, kho, giá bán và trạng thái đơn hàng với WorkspaceProvider.
 */

import React from "react";
import { isValidPrice } from "@/lib/orderQuote";
import RoleLayoutShell from "@/components/workspace/RoleLayoutShell";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import AdminConsole from "./AdminConsole";

export default function AdminWorkspace() {
  const {
    session,
    warehouse,
    orders,
    requests,
    users,
    setWarehouse,
    setOrders,
    changeUser,
    showToast,
    pushNotif,
  } = useWorkspace();

  return (
    <RoleLayoutShell requiredRole="admin">
      {session && (
        <AdminConsole
          warehouse={warehouse}
          orders={orders}
          requests={requests}
          auditLogs={[]}
          users={users}
          currentUserId={session.id}
          onChangeUser={changeUser}
          onSetItemHidden={(sku, hidden) => {
            setWarehouse((prev) =>
              prev.map((w) => (w.sku === sku ? { ...w, hidden } : w)),
            );
            showToast(
              hidden
                ? `Đã tạm ẩn ${sku}: khách không mua được mã này.`
                : `Đã mở bán lại ${sku}.`,
            );
          }}
          onRestockItem={(sku, addQty) => {
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku
                  ? {
                      ...w,
                      stockQty: w.stockQty + addQty,
                      restockAlertSent: false,
                    }
                  : w,
              ),
            );
            pushNotif(
              "WebSocket.io",
              `Admin đã nhập thêm +${addQty} thiết bị cho mã ${sku}!`,
            );
          }}
          onUpdatePrice={(sku, newPrice) => {
            if (!isValidPrice(newPrice)) return;
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku ? { ...w, unitPrice: newPrice } : w,
              ),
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
              `Admin đã cập nhật trạng thái đơn #${orderId} -> ${status}`,
            );
          }}
        />
      )}
    </RoleLayoutShell>
  );
}
