"use client";

/**
 * [UI Component] Tab quản lý đơn hàng của Admin
 * Mục đích: Hiển thị danh sách đơn thiết bị/bản vẽ, chi tiết từng dòng hàng và cho phép Admin cập nhật trạng thái giao vận.
 */


import React, { useState } from "react";
import { OrderRecord } from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import { ChevronDown, ChevronUp, MapPin, Truck } from "lucide-react";

interface OrdersTabProps {
  orders: OrderRecord[];
  onUpdateOrderStatus?: (
    orderId: string,
    status: OrderRecord["shippingStatus"]
  ) => void;
}

export default function OrdersTab({
  orders,
  onUpdateOrderStatus,
}: OrdersTabProps) {
  const { confirmAction } = useWorkspace();
  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | OrderRecord["shippingStatus"]
  >("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const filteredOrders = orders.filter((o) =>
    orderStatusFilter === "all" ? true : o.shippingStatus === orderStatusFilter
  );

  return (
    <div className="ras-card rounded-3xl p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-aqua-950">
            Danh sách Đơn hàng ({filteredOrders.length}/{orders.length} đơn)
          </h2>
          <p className="text-slate-500 mt-0.5">
            Lọc theo đúng 6 trạng thái nghiệp vụ và bấm vào từng đơn hàng để xem
            chi tiết
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-aqua-100 border border-aqua-600/25 text-aqua-700 font-mono font-bold ras-tabular">
          Tổng giá trị đơn:{" "}
          {formatVnd(orders.reduce((sum, o) => sum + o.totalAmount, 0))}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-aqua-50 rounded-2xl border border-aqua-line">
        {(
          [
            ["all", `Tất cả (${orders.length})`, "bg-slate-400"],
            [
              "pending_review",
              `Pending Review (${orders.filter((o) => o.shippingStatus === "pending_review").length})`,
              "bg-amber-400",
            ],
            [
              "preparing",
              `Chuẩn bị (${orders.filter((o) => o.shippingStatus === "preparing").length})`,
              "bg-amber-500",
            ],
            [
              "in_transit",
              `Đang giao (${orders.filter((o) => o.shippingStatus === "in_transit").length})`,
              "bg-blue-500",
            ],
            [
              "ready_for_pickup",
              `Chờ lấy (${orders.filter((o) => o.shippingStatus === "ready_for_pickup").length})`,
              "bg-purple-500",
            ],
            [
              "delivered",
              `Đã nhận (${orders.filter((o) => o.shippingStatus === "delivered").length})`,
              "bg-emerald-500",
            ],
            [
              "cancelled",
              `Đã hủy (${orders.filter((o) => o.shippingStatus === "cancelled").length})`,
              "bg-red-500",
            ],
          ] as const
        ).map(([st, label, dotClass]) => (
          <button
            key={st}
            type="button"
            onClick={() => setOrderStatusFilter(st)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer text-xs ${
              orderStatusFilter === st
                ? "bg-aqua-300 text-aqua-950 shadow-xs"
                : "text-slate-600 hover:text-aqua-700 hover:bg-white/70"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                orderStatusFilter === st ? "bg-aqua-800" : dotClass
              }`}
            />
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filteredOrders.map((ord) => {
          const isExpanded = expandedOrderId === ord.id;
          return (
            <div
              key={ord.id}
              className={`rounded-2xl border overflow-hidden transition ${
                isExpanded
                  ? "bg-white border-aqua-600/50 shadow-sm"
                  : "bg-aqua-50 border-aqua-line hover:border-aqua-200"
              }`}
            >
              <button
                type="button"
                onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-aqua-100/40 transition cursor-pointer"
              >
                <span className="col-span-3 sm:col-span-2 font-mono font-extrabold text-sm text-aqua-700 ras-tabular truncate">
                  #{ord.id}
                </span>
                <span className="col-span-4 sm:col-span-3 font-bold text-aqua-950 truncate">
                  {ord.customerName}
                </span>
                <div className="hidden sm:flex sm:col-span-3 items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full bg-aqua-100 text-aqua-700 font-bold text-[10px]">
                    Bản {ord.versionTag} • {ord.paymentGateway}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      ord.shippingStatus === "delivered"
                        ? "bg-emerald-100 text-emerald-800"
                        : ord.shippingStatus === "cancelled"
                          ? "bg-red-100 text-red-700"
                          : ord.shippingStatus === "in_transit"
                            ? "bg-blue-100 text-blue-800"
                            : ord.shippingStatus === "ready_for_pickup"
                              ? "bg-purple-100 text-purple-800"
                              : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {ord.shippingStatus === "pending_review" && "Pending Review"}
                    {ord.shippingStatus === "preparing" && "Chuẩn bị hàng"}
                    {ord.shippingStatus === "in_transit" && "Đang giao"}
                    {ord.shippingStatus === "ready_for_pickup" &&
                      "Chờ lấy tại kho"}
                    {ord.shippingStatus === "delivered" && "Đã nhận"}
                    {ord.shippingStatus === "cancelled" && "Đã hủy"}
                  </span>
                </div>

                <div className="col-span-5 sm:col-span-4 flex items-center justify-end gap-3">
                  <span className="font-mono font-extrabold text-sm text-aqua-700 ras-tabular">
                    {formatVnd(ord.totalAmount)}
                  </span>
                  <span className="hidden md:inline text-[11px] font-semibold text-aqua-700">
                    {isExpanded ? "Thu gọn" : "Chi tiết"}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-aqua-700" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-4 pt-3.5 bg-white border-t border-aqua-line border-l-4 border-l-[#184A38] space-y-3 ras-animate-in">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="font-bold text-aqua-700">
                        1. Danh mục thanh toán trong đơn:
                      </div>
                      {ord.items.map((it) => (
                        <div
                          key={it.sku}
                          className="flex justify-between text-slate-700"
                        >
                          <span>
                            • {it.name} (×{it.qty})
                          </span>
                          <span className="font-mono font-semibold ras-tabular">
                            {formatVnd(it.qty * it.unitPrice)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-100">
                        <span>Tất toán phí thiết kế bản vẽ:</span>
                        <span className="font-mono font-semibold ras-tabular">
                          {formatVnd(ord.designBalanceDue)}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-slate-600">
                      <div className="font-bold text-aqua-700">
                        2. Thông tin Giao nhận & Kho Geohash:
                      </div>
                      <div>
                        <strong>Người nhận hàng:</strong>{" "}
                        {ord.recipientName || ord.customerName}
                      </div>
                      <div>
                        <strong>SĐT người nhận (Đã OTP):</strong> {ord.phone}
                      </div>
                      <div>
                        <strong>Địa chỉ giao:</strong>{" "}
                        {ord.address ?? "Khách tới nhận tại kho"}
                      </div>
                      {ord.geohash && (
                        <div className="flex items-center gap-1 text-[#1D4ED8] font-mono font-semibold">
                          <MapPin className="w-3.5 h-3.5" /> Geohash:{" "}
                          {ord.geohash} ({ord.nearestWarehouse})
                        </div>
                      )}
                      <div>
                        <strong>Shipper phụ trách:</strong>{" "}
                        {ord.shipperName ?? "Chưa gán"} (Mã vận đơn:{" "}
                        {ord.trackingCode ?? "—"})
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-slate-600 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5" /> Thời gian tạo đơn:{" "}
                      {ord.createdAt}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-700">
                        Cập nhật trạng thái:
                      </span>
                      <select
                        value={ord.shippingStatus}
                        disabled={ord.shippingStatus === "cancelled"}
                        onChange={(e) => {
                          const next = e.target.value as OrderRecord["shippingStatus"];
                          if (next === "cancelled") {
                            void confirmAction({
                              title: "Xác nhận hủy đơn hàng",
                              message: `Hủy đơn ${ord.id}? Khách sẽ được hoàn tiền và không khôi phục được đơn.`,
                              confirmLabel: "Hủy đơn",
                              tone: "danger",
                            }).then((ok) => {
                              if (ok) onUpdateOrderStatus?.(ord.id, next);
                            });
                            return;
                          }
                          onUpdateOrderStatus?.(ord.id, next);
                        }}
                        aria-label={`Trạng thái đơn ${ord.id}`}
                        className="rounded-xl bg-aqua-50 border border-aqua-line px-3 py-1.5 font-bold text-aqua-700"
                      >
                        <option value="pending_review">
                          Pending Review (Chờ duyệt)
                        </option>
                        <option value="preparing">
                          Chuẩn bị (Đang chuẩn bị kho)
                        </option>
                        {/* Pickup orders are never shipped, and the reverse. */}
                        {ord.deliveryMethod === "shipping" ? (
                          <option value="in_transit">Đang giao</option>
                        ) : (
                          <option value="ready_for_pickup">
                            Chờ lấy (Chờ khách tới lấy tại chỗ)
                          </option>
                        )}
                        <option value="delivered">
                          Đã nhận (Đã hoàn tất bàn giao)
                        </option>
                        <option value="cancelled">
                          Đã hủy (Hủy đơn hàng)
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
