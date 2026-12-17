"use client";

/**
 * [UI Component] Màn hình điều phối quản trị (Admin Console)
 * Mục đích: Tổ chức thanh chuyển tab và phân phối dữ liệu cho 4 khu vực quản trị: Người dùng, Cửa hàng/Kho, Đơn hàng và Doanh thu.
 */


import React, { useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  UserRole,
  WarehouseItem,
} from "@/types/ras";
import { AdminUserRecord, PARTNER_SHOPS } from "@/data/adminMockData";
import { UserChange } from "@/lib/accounts";
import UsersTab from "./tabs/UsersTab";
import OrdersTab from "./tabs/OrdersTab";
import ShopsTab from "./tabs/ShopsTab";
import RevenueTab from "./tabs/RevenueTab";
import { ShoppingBag, Store, Users, Wallet } from "lucide-react";

interface AdminConsoleProps {
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  requests?: ConsultationRequest[];
  onRestockItem: (sku: string, addQty: number) => void;
  onUpdatePrice?: (sku: string, newPrice: number) => void;
  onUpdateOrderStatus?: (
    orderId: string,
    status: OrderRecord["shippingStatus"]
  ) => void;
  auditLogs: string[];
  users: AdminUserRecord[];
  currentUserId: string;
  onChangeUser: (userId: string, change: UserChange) => void;
  onSetItemHidden: (sku: string, hidden: boolean) => void;
}

export default function AdminConsole({
  warehouse,
  orders,
  requests = [],
  onRestockItem,
  onUpdatePrice,
  onUpdateOrderStatus,
  users,
  currentUserId,
  onChangeUser,
  onSetItemHidden,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<
    "users" | "orders" | "shop" | "revenue"
  >("shop");

  const outOfStockItems = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-aqua-50">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 ras-card rounded-3xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-extrabold text-aqua-950">
              Hệ Thống Quản Trị Admin (RASora Console)
            </span>
            <span className="text-[11px] font-bold text-aqua-700 bg-aqua-100 border border-aqua-600/25 px-3 py-0.5 rounded-full">
              Bấm vào từng mục để xem chi tiết
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-aqua-50 p-1.5 rounded-2xl border border-aqua-line">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "users"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              1. Quản lý User ({users.length})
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
              2. Quản lý Đơn ({orders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("shop")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "shop"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              3. Shop bán thiết bị ({PARTNER_SHOPS.length} Shop)
              {outOfStockItems.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-600 text-white text-[10px] ras-tabular">
                  {outOfStockItems.length} hết hàng
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("revenue")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "revenue"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700 hover:bg-white/60"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              4. Giao dịch & Doanh thu
            </button>
          </div>
        </div>

        {activeTab === "users" && (
          <UsersTab
            users={users}
            currentUserId={currentUserId}
            onChangeRole={(userId, nextRole: UserRole) =>
              onChangeUser(userId, { role: nextRole })
            }
            onToggleStatus={(userId) => {
              const user = users.find((u) => u.id === userId);
              if (user) onChangeUser(userId, { lock: user.status === "active" });
            }}
          />
        )}

        {activeTab === "orders" && (
          <OrdersTab
            orders={orders}
            onUpdateOrderStatus={onUpdateOrderStatus}
          />
        )}

        {activeTab === "shop" && (
          <ShopsTab
            warehouse={warehouse}
            onRestockItem={onRestockItem}
            onUpdatePrice={onUpdatePrice}
            onSetItemHidden={onSetItemHidden}
          />
        )}

        {activeTab === "revenue" && (
          <RevenueTab orders={orders} requests={requests} />
        )}
      </div>
    </div>
  );
}
