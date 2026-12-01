"use client";

import React, { useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  PackageCheck,
  Phone,
  QrCode,
  Truck,
} from "lucide-react";

interface CustomerOrdersTabProps {
  session: UserSession;
  activeRelease?: ReleasedVersion;
  linkedRequest?: ConsultationRequest;
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  onAcceptRelease: (releaseId: string) => void;
  onCreateOrder: (
    versionTag: string,
    selectedSkus: { sku: string; qty: number }[],
    designBalanceDue: number,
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

export default function CustomerOrdersTab({
  session,
  activeRelease,
  linkedRequest,
  warehouse,
  orders,
  onAcceptRelease,
  onCreateOrder,
  onUpdateOrderStatus,
  onTriggerAdminRestockAlert,
}: CustomerOrdersTabProps) {
  const [buyComponents, setBuyComponents] = useState(true);
  const [excludedSkus, setExcludedSkus] = useState<Record<string, boolean>>({});
  const [deliveryMethod, setDeliveryMethod] = useState<"shipping" | "pickup">(
    "shipping"
  );
  const [recipientName, setRecipientName] = useState(
    session.name || "Trần Minh Quân"
  );
  const [shipPhone, setShipPhone] = useState(session.phone || "0908 552 119");
  const [shipPhoneOtpVerified, setShipPhoneOtpVerified] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(
    session.address || "Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM"
  );
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const bomMap = new Map<
    string,
    { sku: string; name: string; count: number; unitPrice: number }
  >();
  if (activeRelease) {
    activeRelease.snapshotModel.equipments.forEach((eq) => {
      const prev = bomMap.get(eq.sku);
      if (prev) prev.count += 1;
      else
        bomMap.set(eq.sku, {
          sku: eq.sku,
          name: eq.name,
          count: 1,
          unitPrice: eq.unitPrice,
        });
    });
  }
  const bomList = Array.from(bomMap.values());

  const purchasableItems = buyComponents
    ? bomList.filter((item) => {
        const wh = warehouse.find((w) => w.sku === item.sku);
        return wh && wh.stockQty >= item.count && !excludedSkus[item.sku];
      })
    : [];

  const componentsTotal = purchasableItems.reduce(
    (sum, item) => sum + item.count * item.unitPrice,
    0
  );
  const designBalanceDue = linkedRequest
    ? Math.max(0, linkedRequest.designFeeVnd - linkedRequest.depositPaidVnd)
    : 3000000;
  const grandTotalPayOs = designBalanceDue + componentsTotal;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-[#11241D]">
              Tạo Đơn Hàng & Tất Toán Bản Vẽ ({activeRelease?.versionTag})
            </h2>
            <p className="text-slate-500">
              Hệ thống tự động kiểm tra tồn kho (chỉ đề xuất thiết bị còn hàng)
            </p>
          </div>
          <label className="flex items-center gap-1.5 font-bold text-[#184A38] cursor-pointer">
            <input
              type="checkbox"
              checked={buyComponents}
              onChange={(e) => setBuyComponents(e.target.checked)}
              className="rounded accent-[#184A38]"
            />
            Mua kèm thiết bị
          </label>
        </div>

        {buyComponents && (
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {bomList.map((item) => {
              const wh = warehouse.find((w) => w.sku === item.sku);
              const inStock = wh ? wh.stockQty >= item.count : false;
              const isSelected = inStock && !excludedSkus[item.sku];

              return (
                <div
                  key={item.sku}
                  className={`flex items-center justify-between p-3 rounded-2xl border ${
                    inStock
                      ? "bg-[#F5F8F7] border-[#E5ECE9]"
                      : "bg-red-50/50 border-red-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {inStock ? (
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) =>
                          setExcludedSkus((prev) => ({
                            ...prev,
                            [item.sku]: !e.target.checked,
                          }))
                        }
                        className="rounded accent-[#184A38]"
                      />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-bold text-[#11241D]">
                        {item.name} × {item.count}
                      </div>
                      {inStock ? (
                        <span className="text-[10px] text-[#184A38] font-semibold">
                          Còn kho ({wh?.stockQty} cái • {wh?.shopName})
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-red-600 font-bold">
                            Hết hàng (Không đề xuất)
                          </span>
                          <button
                            type="button"
                            onClick={() => onTriggerAdminRestockAlert(item.sku)}
                            className="text-[10px] font-bold underline text-[#184A38] cursor-pointer"
                          >
                            Báo Admin nhập hàng (3)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-800 ras-tabular">
                    {inStock ? formatVnd(item.count * item.unitPrice) : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] space-y-2.5">
          <div className="font-bold text-[#11241D]">
            Phương thức nhận hàng & Xác thực SĐT (OTP):
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-full border border-[#E5ECE9]">
            <button
              type="button"
              onClick={() => setDeliveryMethod("shipping")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-full font-bold cursor-pointer ${
                deliveryMethod === "shipping"
                  ? "bg-[#184A38] text-white"
                  : "text-slate-600"
              }`}
            >
              <Truck className="w-3.5 h-3.5" /> Giao hàng (Geohash)
            </button>
            <button
              type="button"
              onClick={() => setDeliveryMethod("pickup")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-full font-bold cursor-pointer ${
                deliveryMethod === "pickup"
                  ? "bg-[#184A38] text-white"
                  : "text-slate-600"
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" /> Tới lấy tại chỗ
            </button>
          </div>

          <div className="space-y-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Họ và tên người nhận hàng:
              </label>
              <input
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Nhập tên người nhận hàng..."
                className="w-full rounded-xl bg-white border border-[#E5ECE9] px-3 py-2 text-xs font-semibold text-slate-800"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Số điện thoại nhận hàng & Xác thực OTP:
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 flex items-center">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
                  <input
                    type="text"
                    value={shipPhone}
                    onChange={(e) => setShipPhone(e.target.value)}
                    className="w-full rounded-xl bg-white border border-[#E5ECE9] pl-8 pr-2 py-2"
                  />
                </div>
                {shipPhoneOtpVerified ? (
                  <span className="px-3 rounded-xl bg-[#EAF7F3] text-[#184A38] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực OTP
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShipPhoneOtpVerified(true)}
                    className="px-3.5 rounded-xl bg-[#184A38] text-white font-bold cursor-pointer"
                  >
                    Xác thực OTP SĐT
                  </button>
                )}
              </div>
            </div>
          </div>

          {deliveryMethod === "shipping" && (
            <>
              <input
                type="text"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl bg-white border border-[#E5ECE9] px-3 py-2"
              />
              <div className="flex items-center justify-between text-[11px] text-[#184A38] font-semibold px-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Định vị Geohash:{" "}
                  <code className="font-mono font-bold">w3gvxb</code>
                </span>
                <span>Kho gần nhất: Kho Củ Chi (4.2 km)</span>
              </div>
            </>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-[#E5ECE9] ras-tabular">
          <div className="flex justify-between text-slate-500">
            <span>Tiền bản vẽ còn lại (Đã trừ tiền cọc):</span>
            <span className="font-mono font-bold text-slate-800">
              {formatVnd(designBalanceDue)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>
              Tiền thiết bị mua kèm ({purchasableItems.length} mã còn kho):
            </span>
            <span className="font-mono font-bold text-slate-800">
              {formatVnd(componentsTotal)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-[#184A38] pt-1 border-t border-[#E5ECE9]">
            <span>Tổng thanh toán qua PayOS:</span>
            <span className="font-mono">{formatVnd(grandTotalPayOs)}</span>
          </div>

          <button
            type="button"
            disabled={
              !shipPhoneOtpVerified || !activeRelease || !recipientName.trim()
            }
            onClick={() => {
              if (!activeRelease) return;
              onAcceptRelease(activeRelease.id);
              onCreateOrder(
                activeRelease.versionTag,
                purchasableItems.map((i) => ({ sku: i.sku, qty: i.count })),
                designBalanceDue,
                deliveryMethod,
                recipientName.trim(),
                shipPhone,
                shippingAddress
              );
            }}
            className="w-full py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            {shipPhoneOtpVerified
              ? `Tạo đơn hàng & Thanh toán PayOS (${formatVnd(grandTotalPayOs)})`
              : "Vui lòng bấm Xác thực OTP SĐT để Tạo đơn hàng"}
          </button>
        </div>
      </div>

      <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-[#0F1E18]">
            Danh sách Đơn hàng đã tạo ({orders.length})
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Bấm vào từng đơn hàng để xem chi tiết thiết bị, vị trí kho Geohash
            và Shipper
          </p>
        </div>

        <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
          {orders.map((ord) => {
            const isOpen = expandedOrderId === ord.id;
            return (
              <div
                key={ord.id}
                className={`rounded-2xl border overflow-hidden transition ${
                  isOpen
                    ? "bg-white border-[#2EB89A]/50 shadow-sm"
                    : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedOrderId(isOpen ? null : ord.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-[#184A38]">
                        #{ord.id} • Bản {ord.versionTag}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] font-bold text-[10px]">
                        {ord.paymentGateway} Paid
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ord.items.length} loại thiết bị • Ngày tạo:{" "}
                      {ord.createdAt}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-extrabold text-sm text-[#184A38] ras-tabular">
                      {formatVnd(ord.totalAmount)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#184A38]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#E2EAE7] border-l-4 border-l-[#184A38] bg-white space-y-2.5 text-[11px] ras-animate-in">
                    <div className="p-2.5 rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-slate-500">Người nhận hàng:</span>{" "}
                        <strong className="text-slate-900">
                          {ord.recipientName || ord.customerName}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">SĐT nhận:</span>{" "}
                        <strong className="text-[#184A38]">{ord.phone}</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Trạng thái:</span>{" "}
                        <span
                          className={`font-bold px-2 py-0.5 rounded-full ${
                            ord.shippingStatus === "delivered"
                              ? "bg-emerald-100 text-emerald-800"
                              : ord.shippingStatus === "cancelled"
                                ? "bg-red-100 text-red-700"
                                : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {ord.shippingStatus === "delivered" &&
                            "✓ Đã nhận thành công"}
                          {ord.shippingStatus === "cancelled" && "Đã hủy đơn"}
                          {ord.shippingStatus === "in_transit" &&
                            "Đang vận chuyển"}
                          {ord.shippingStatus === "preparing" &&
                            "Đang chuẩn bị hàng"}
                          {ord.shippingStatus === "ready_for_pickup" &&
                            "Chờ nhận tại kho"}
                          {ord.shippingStatus === "pending_review" &&
                            "Pending Review"}
                        </span>
                      </div>
                    </div>

                    <div className="font-bold text-slate-800 pt-1">
                      Chi tiết linh kiện & thanh toán:
                    </div>
                    {ord.items.map((it) => (
                      <div
                        key={it.sku}
                        className="flex justify-between text-slate-600"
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
                    <div className="pt-1.5 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-slate-600">
                      <span>
                        Geohash:{" "}
                        <strong className="font-mono text-[#184A38]">
                          {ord.geohash ?? "Nhận tại kho"} (
                          {ord.nearestWarehouse ?? "—"})
                        </strong>
                      </span>
                      {ord.trackingCode && (
                        <span className="text-[#1D4ED8] font-bold">
                          Shipper: {ord.shipperName} ({ord.trackingCode})
                        </span>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                      {ord.shippingStatus !== "delivered" &&
                        ord.shippingStatus !== "cancelled" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateOrderStatus?.(ord.id, "cancelled")
                              }
                              className="px-3.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 font-bold transition cursor-pointer"
                            >
                              Hủy đơn hàng
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateOrderStatus?.(ord.id, "delivered")
                              }
                              className="px-4 py-1.5 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#2EB89A]" />
                              Xác nhận đã nhận hàng thành công
                            </button>
                          </>
                        )}
                      {ord.shippingStatus === "delivered" && (
                        <span className="text-emerald-700 font-bold flex items-center gap-1 py-1">
                          <CheckCircle2 className="w-4 h-4" /> Bạn đã xác nhận
                          nhận hàng thành công!
                        </span>
                      )}
                      {ord.shippingStatus === "cancelled" && (
                        <span className="text-red-500 font-bold py-1">
                          Đơn hàng này đã bị hủy.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
