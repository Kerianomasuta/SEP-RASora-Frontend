"use client";

/**
 * [UI Component] Tab báo giá & đơn hàng của Khách hàng
 * Mục đích: Tính báo giá linh kiện theo bản vẽ đã chốt, cho phép đặt mua (giao hàng/tự nhận), hủy đơn và theo dõi trạng thái đơn hàng.
 */


import React, { useId, useRef, useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import { buildOrderQuote, OrderQuote } from "@/lib/orderQuote";
import { isValidVnPhone } from "@/lib/accounts";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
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
  const { confirmAction } = useWorkspace();
  const [buyComponents, setBuyComponents] = useState(true);
  const [excludedSkus, setExcludedSkus] = useState<Record<string, boolean>>({});
  const [deliveryMethod, setDeliveryMethod] = useState<"shipping" | "pickup">(
    "shipping"
  );
  const [recipientName, setRecipientName] = useState(
    session.name || "Trần Minh Quân"
  );
  const [shipPhone, setShipPhone] = useState(session.phone || "0908 552 119");
  // The number the OTP was confirmed for: editing the number voids it.
  const [otpVerifiedFor, setOtpVerifiedFor] = useState<string | null>(null);
  const [shippingAddress, setShippingAddress] = useState(
    session.address || "Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM"
  );
  const phoneDigits = shipPhone.replace(/[\s.-]/g, "");
  const phoneValid = isValidVnPhone(shipPhone);
  const shipPhoneOtpVerified = phoneValid && otpVerifiedFor === phoneDigits;
  const addressMissing =
    deliveryMethod === "shipping" && !shippingAddress.trim();
  const fieldId = useId();
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const quote = activeRelease
    ? buildOrderQuote({
        release: activeRelease,
        request: linkedRequest,
        warehouse,
        orders,
        buyComponents,
        excludedSkus,
      })
    : null;
  const totalDue = quote?.totalAmount ?? 0;
  // Stops a second click that lands before the next render.
  const submittedQuote = useRef<OrderQuote | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-aqua-950">
              Tạo Đơn Hàng & Tất Toán Bản Vẽ ({activeRelease?.versionTag})
            </h2>
            <p className="text-slate-500">
              Hệ thống tự động kiểm tra tồn kho (chỉ đề xuất thiết bị còn hàng)
            </p>
          </div>
          <label className="flex items-center gap-1.5 font-bold text-aqua-700 cursor-pointer">
            <input
              type="checkbox"
              checked={buyComponents}
              onChange={(e) => setBuyComponents(e.target.checked)}
              className="rounded accent-aqua-700"
            />
            Mua kèm thiết bị
          </label>
        </div>

        {buyComponents && (
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {quote?.lines.map((item) => {
              const inStock = item.status === "available";
              const isOrdered = item.status === "ordered";

              return (
                <div
                  key={item.sku}
                  className={`flex items-center justify-between p-3 rounded-2xl border ${
                    inStock || isOrdered
                      ? "bg-aqua-50 border-aqua-line"
                      : "bg-red-50/50 border-red-100"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {inStock ? (
                      <input
                        type="checkbox"
                        aria-label={`Mua ${item.name}`}
                        checked={item.selected}
                        onChange={(e) =>
                          setExcludedSkus((prev) => ({
                            ...prev,
                            [item.sku]: !e.target.checked,
                          }))
                        }
                        className="rounded accent-aqua-700"
                      />
                    ) : isOrdered ? (
                      <CheckCircle2 className="w-4 h-4 text-[#184A38] shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    )}
                    <div>
                      <div className="font-bold text-aqua-950">
                        {item.name} × {item.qty}
                      </div>
                      {inStock ? (
                        <span className="text-[10px] text-aqua-700 font-semibold">
                          Còn kho ({item.stockQty} cái • {item.shopName})
                        </span>
                      ) : isOrdered ? (
                        <span className="text-[10px] text-slate-600 font-semibold">
                          Đã đặt trong đơn #{item.orderId}
                        </span>
                      ) : item.status === "hidden" ? (
                        <span className="text-[10px] text-red-700 font-bold">
                          Tạm ngừng bán (Không đề xuất)
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-red-700 font-bold">
                            Hết hàng (Không đề xuất)
                          </span>
                          <button
                            type="button"
                            onClick={() => onTriggerAdminRestockAlert(item.sku)}
                            className="text-[10px] font-bold underline text-aqua-700 cursor-pointer"
                          >
                            Báo Admin nhập hàng (3)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="font-mono font-bold text-slate-800 ras-tabular">
                    {inStock ? formatVnd(item.qty * item.unitPrice) : "—"}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-aqua-50 border border-aqua-line space-y-2.5">
          <div className="font-bold text-aqua-950">
            Phương thức nhận hàng & Xác thực SĐT (OTP):
          </div>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-full border border-aqua-line">
            <button
              type="button"
              onClick={() => setDeliveryMethod("shipping")}
              className={`flex items-center justify-center gap-1 py-1.5 rounded-full font-bold cursor-pointer ${
                deliveryMethod === "shipping"
                  ? "bg-aqua-300 text-aqua-950"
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
                  ? "bg-aqua-300 text-aqua-950"
                  : "text-slate-600"
              }`}
            >
              <PackageCheck className="w-3.5 h-3.5" /> Tới lấy tại chỗ
            </button>
          </div>

          <div className="space-y-2">
            <div>
              <label
                htmlFor={`${fieldId}-name`}
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Họ và tên người nhận hàng:
              </label>
              <input
                id={`${fieldId}-name`}
                type="text"
                required
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="Nhập tên người nhận hàng..."
                className="w-full rounded-xl bg-white border border-aqua-line px-3 py-2 text-xs font-semibold text-slate-800"
              />
            </div>

            <div>
              <label
                htmlFor={`${fieldId}-phone`}
                className="block text-[11px] font-bold text-slate-600 mb-1"
              >
                Số điện thoại nhận hàng & Xác thực OTP:
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1 flex items-center">
                  <Phone className="w-3.5 h-3.5 text-slate-500 absolute left-3" />
                  <input
                    id={`${fieldId}-phone`}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    aria-invalid={!phoneValid}
                    aria-describedby={`${fieldId}-phone-hint`}
                    value={shipPhone}
                    onChange={(e) => setShipPhone(e.target.value)}
                    className="w-full rounded-xl bg-white border border-aqua-line pl-8 pr-2 py-2"
                  />
                </div>
                {shipPhoneOtpVerified ? (
                  <span className="px-3 rounded-xl bg-aqua-100 text-aqua-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực OTP
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!phoneValid}
                    onClick={() => setOtpVerifiedFor(phoneDigits)}
                    className="px-3.5 rounded-xl bg-aqua-300 disabled:bg-slate-200 disabled:text-slate-600 text-aqua-950 font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    Xác thực OTP SĐT
                  </button>
                )}
              </div>
              <p
                id={`${fieldId}-phone-hint`}
                role={phoneValid ? undefined : "alert"}
                className={`mt-1 text-[11px] ${
                  phoneValid ? "text-slate-500" : "text-red-700 font-semibold"
                }`}
              >
                {phoneValid
                  ? otpVerifiedFor && !shipPhoneOtpVerified
                    ? "Số đã đổi, hãy xác thực OTP lại."
                    : "Số di động 10 chữ số, bắt đầu bằng 0."
                  : "Số điện thoại chưa đúng: cần 10 chữ số, bắt đầu bằng 0."}
              </p>
            </div>
          </div>

          {deliveryMethod === "shipping" && (
            <>
              <label
                htmlFor={`${fieldId}-address`}
                className="block text-[11px] font-bold text-slate-600"
              >
                Địa chỉ giao hàng:
              </label>
              <input
                id={`${fieldId}-address`}
                type="text"
                required
                autoComplete="street-address"
                aria-invalid={addressMissing}
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full rounded-xl bg-white border border-aqua-line px-3 py-2"
              />
              <div className="flex items-center justify-between text-[11px] text-aqua-700 font-semibold px-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Định vị Geohash:{" "}
                  <code className="font-mono font-bold">w3gvxb</code>
                </span>
                <span>Kho gần nhất: Kho Củ Chi (4.2 km)</span>
              </div>
            </>
          )}
        </div>

        <div className="space-y-2 pt-2 border-t border-aqua-line ras-tabular">
          <div className="flex justify-between text-slate-500">
            <span>Tiền bản vẽ còn lại (Đã trừ tiền cọc):</span>
            <span className="font-mono font-bold text-slate-800">
              {formatVnd(quote?.designBalanceDue ?? 0)}
            </span>
          </div>
          <div className="flex justify-between text-slate-500">
            <span>
              Tiền thiết bị mua kèm ({quote?.items.length ?? 0} mã còn kho):
            </span>
            <span className="font-mono font-bold text-slate-800">
              {formatVnd(quote?.componentsTotal ?? 0)}
            </span>
          </div>
          <div className="flex justify-between text-sm font-extrabold text-aqua-700 pt-1 border-t border-aqua-line">
            <span>Tổng thanh toán qua PayOS:</span>
            <span className="font-mono">{formatVnd(totalDue)}</span>
          </div>

          <button
            type="button"
            disabled={
              !shipPhoneOtpVerified ||
              totalDue <= 0 ||
              !recipientName.trim() ||
              addressMissing
            }
            onClick={() => {
              if (!activeRelease || !quote) return;
              if (submittedQuote.current === quote) return;
              submittedQuote.current = quote;
              onAcceptRelease(activeRelease.id);
              onCreateOrder(
                quote,
                deliveryMethod,
                recipientName.trim(),
                shipPhone.trim(),
                deliveryMethod === "shipping" ? shippingAddress.trim() : ""
              );
            }}
            className="w-full py-3 rounded-full bg-aqua-300 hover:bg-aqua-400 disabled:bg-slate-200 disabled:text-slate-400 text-aqua-950 font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            {totalDue <= 0
              ? "Không còn khoản nào cần thanh toán"
              : !shipPhoneOtpVerified
              ? "Vui lòng bấm Xác thực OTP SĐT để Tạo đơn hàng"
              : addressMissing
              ? "Nhập địa chỉ giao hàng để Tạo đơn hàng"
              : `Tạo đơn hàng & Thanh toán PayOS (${formatVnd(totalDue)})`}
          </button>
        </div>
      </div>

      <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-sm font-extrabold text-aqua-950">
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
                    ? "bg-white border-aqua-600/50 shadow-sm"
                    : "bg-aqua-50 border-aqua-line hover:border-aqua-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedOrderId(isOpen ? null : ord.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-aqua-100/40 transition cursor-pointer"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-aqua-700">
                        #{ord.id} • Bản {ord.versionTag}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-aqua-100 text-aqua-700 font-bold text-[10px]">
                        {ord.paymentGateway} Paid
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ord.items.length} loại thiết bị • Ngày tạo:{" "}
                      {ord.createdAt}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-extrabold text-sm text-aqua-700 ras-tabular">
                      {formatVnd(ord.totalAmount)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-aqua-700" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-aqua-line border-l-4 border-l-[#184A38] bg-white space-y-2.5 text-[11px] ras-animate-in">
                    <div className="p-2.5 rounded-xl bg-aqua-50 border border-aqua-line flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-slate-500">Người nhận hàng:</span>{" "}
                        <strong className="text-slate-900">
                          {ord.recipientName || ord.customerName}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-500">SĐT nhận:</span>{" "}
                        <strong className="text-aqua-700">{ord.phone}</strong>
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
                        <strong className="font-mono text-aqua-700">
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
                              onClick={() => {
                                void confirmAction({
                                  title: "Hủy đơn hàng",
                                  message: `Hủy đơn #${ord.id}? Bạn không thể khôi phục đơn đã hủy.`,
                                  confirmLabel: "Xác nhận hủy",
                                  tone: "danger",
                                }).then((ok) => {
                                  if (ok) onUpdateOrderStatus?.(ord.id, "cancelled");
                                });
                              }}
                              className="px-3.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 font-bold transition cursor-pointer"
                            >
                              Hủy đơn hàng
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateOrderStatus?.(ord.id, "delivered")
                              }
                              className="px-4 py-1.5 rounded-full bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-aqua-600" />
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
