"use client";

import React, { useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  UserRole,
  WarehouseItem,
} from "@/types/ras";
import {
  AdminUserRecord,
  INITIAL_ADMIN_USERS,
  PARTNER_SHOPS,
} from "@/data/adminMockData";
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
}

export default function AdminConsole({
  warehouse,
  orders,
  requests = [],
  onRestockItem,
  onUpdatePrice,
  onUpdateOrderStatus,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<
    "users" | "orders" | "shop" | "revenue"
  >("shop");
  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);

  const outOfStockItems = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  );

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#F3F7F5]">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 ras-card rounded-3xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-extrabold text-[#0F1E18]">
              Hệ Thống Quản Trị Admin (RASora Console)
            </span>
            <span className="text-[11px] font-bold text-[#184A38] bg-[#EAF7F3] border border-[#2EB89A]/25 px-3 py-0.5 rounded-full">
              Bấm vào từng mục để xem chi tiết
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F3F7F5] p-1.5 rounded-2xl border border-[#E2EAE7]">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "users"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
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
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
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
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              3. Shop bán thiết bị ({PARTNER_SHOPS.length} Shop)
              {outOfStockItems.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] ras-tabular">
                  {outOfStockItems.length} hết hàng
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("revenue")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "revenue"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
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
            onChangeRole={(userId, nextRole: UserRole) =>
              setUsers((prev) =>
                prev.map((item) =>
                  item.id === userId ? { ...item, role: nextRole } : item
                )
              )
            }
            onToggleStatus={(userId) =>
              setUsers((prev) =>
                prev.map((item) =>
                  item.id === userId
                    ? {
                        ...item,
                        status: item.status === "active" ? "locked" : "active",
                      }
                    : item
                )
              )
            }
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
          />
        )}

        {activeTab === "revenue" && (
          <RevenueTab orders={orders} requests={requests} />
        )}
      </div>
    </div>
  );
}
