"use client";

/**
 * [UI Component] Cổng thông tin khách hàng (Customer Portal)
 * Mục đích: Điều phối các tab dành cho khách hàng gồm Tạo yêu cầu RAS, Xem bản vẽ 2D/3D đã bàn giao và Đặt mua/Theo dõi đơn hàng.
 */


import React, { useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import { OrderQuote } from "@/lib/orderQuote";
import ViewDrawingTab from "./tabs/ViewDrawingTab";
import CreateRequestTab from "./tabs/CreateRequestTab";
import CustomerOrdersTab from "./tabs/CustomerOrdersTab";
import { Droplets, FileCheck2, FilePlus2, ShoppingBag } from "lucide-react";

interface CustomerPortalProps {
  session: UserSession;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  onSubmitIntakeRequest: (
    req: Omit<
      ConsultationRequest,
      | "id"
      | "createdAt"
      | "status"
      | "aiTechnicalBrief"
      | "specLocked"
      | "chatMessages"
    >
  ) => void;
  onSendChatMessage: (requestId: string, text: string) => void;
  onAcceptRelease: (releaseId: string) => void;
  onSendFeedback: (releaseId: string, message: string) => void;
  onCreateOrder: (
    quote: OrderQuote,
    deliveryMethod: "pickup" | "shipping",
    recipientName: string,
    phone: string,
    address: string
  ) => void;
  onUpdateOrderStatus?: (
    orderId: string,
    status: OrderRecord["shippingStatus"]
  ) => void;
  onTriggerAdminRestockAlert: (sku: string) => void;
}

export default function CustomerPortal({
  session,
  requests,
  releases,
  warehouse,
  orders,
  onSubmitIntakeRequest,
  onSendChatMessage,
  onAcceptRelease,
  onSendFeedback,
  onCreateOrder,
  onUpdateOrderStatus,
  onTriggerAdminRestockAlert,
}: CustomerPortalProps) {
  const [activeTab, setActiveTab] = useState<
    "view_drawing" | "create_request" | "orders"
  >("view_drawing");
  const [selectedReleaseId, setSelectedReleaseId] = useState<string>(
    releases[releases.length - 1]?.id ?? ""
  );

  const activeRelease =
    releases.find((r) => r.id === selectedReleaseId) ?? releases[0];
  const linkedRequest =
    requests.find((r) => r.id === activeRelease?.requestId) ?? requests[0];

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-aqua-50">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 ras-card rounded-3xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-extrabold text-aqua-950">
              Cổng Khách Hàng: {session.name}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-aqua-100 text-aqua-700 border border-aqua-600/25 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-aqua-600" /> Chuẩn RAS Nước
              Ngọt (0‰)
            </span>
            {session.authProvider === "google" && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200/70">
                Tag: Google OAuth2
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-aqua-50 p-1.5 rounded-2xl border border-aqua-line">
            <button
              type="button"
              onClick={() => setActiveTab("view_drawing")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "view_drawing"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              1. Xem bản vẽ ({releases.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("create_request")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "create_request"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              2. Tạo yêu cầu bản vẽ ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "orders"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              3. Tạo & xem đơn hàng ({orders.length})
            </button>
          </div>
        </div>

        {activeTab === "view_drawing" && !activeRelease && (
          <div className="ras-card rounded-3xl p-8 text-center text-sm text-slate-600 space-y-3">
            <p>Bạn chưa có bản vẽ nào được phát hành.</p>
            <button
              type="button"
              onClick={() => setActiveTab("create_request")}
              className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white text-xs font-bold cursor-pointer"
            >
              Tạo yêu cầu bản vẽ
            </button>
          </div>
        )}

        {activeTab === "view_drawing" && activeRelease && (
          <ViewDrawingTab
            releases={releases}
            activeRelease={activeRelease}
            linkedRequest={linkedRequest}
            onSelectRelease={setSelectedReleaseId}
            onAcceptAndGoToOrders={(relId) => {
              onAcceptRelease(relId);
              setActiveTab("orders");
            }}
            onSendFeedback={onSendFeedback}
            onSendChatMessage={onSendChatMessage}
          />
        )}

        {activeTab === "create_request" && (
          <CreateRequestTab
            session={session}
            requests={requests}
            onSubmitIntakeRequest={onSubmitIntakeRequest}
          />
        )}

        {activeTab === "orders" && (
          <CustomerOrdersTab
            session={session}
            activeRelease={activeRelease}
            linkedRequest={linkedRequest}
            warehouse={warehouse}
            orders={orders}
            onAcceptRelease={onAcceptRelease}
            onCreateOrder={onCreateOrder}
            onUpdateOrderStatus={onUpdateOrderStatus}
            onTriggerAdminRestockAlert={onTriggerAdminRestockAlert}
          />
        )}
      </div>
    </div>
  );
}
