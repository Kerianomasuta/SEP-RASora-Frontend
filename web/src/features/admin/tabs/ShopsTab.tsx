"use client";

/**
 * [UI Component] Tab quản lý kho thiết bị & đối tác của Admin
 * Mục đích: Theo dõi tồn kho, cảnh báo sắp hết hàng, chỉnh sửa đơn giá, nhập kho và ẩn/hiện sản phẩm theo từng cửa hàng.
 */


import React, { useState } from "react";
import { WarehouseItem } from "@/types/ras";
import { isValidPrice } from "@/lib/orderQuote";
import { formatVnd } from "@/lib/rasEngine";
import { PARTNER_SHOPS } from "@/data/adminMockData";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  PackagePlus,
  ShieldAlert,
} from "lucide-react";

interface ShopsTabProps {
  warehouse: WarehouseItem[];
  onRestockItem: (sku: string, addQty: number) => void;
  onUpdatePrice?: (sku: string, newPrice: number) => void;
  onSetItemHidden: (sku: string, hidden: boolean) => void;
}

export default function ShopsTab({
  warehouse,
  onRestockItem,
  onUpdatePrice,
  onSetItemHidden,
}: ShopsTabProps) {
  const [expandedShopId, setExpandedShopId] = useState<string | null>(
    "SHOP-03"
  );
  // Prices being typed; the shop price changes only when saved.
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const clearPriceDraft = (sku: string) =>
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[sku];
      return next;
    });

  const outOfStockItems = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  );

  return (
    <div className="space-y-4 text-xs">
      {outOfStockItems.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-red-950">
                Cảnh báo hết hàng tại Shop ({outOfStockItems.length} thiết bị
                cần nhập kho)
              </h2>
              <p className="text-xs text-red-700">
                Hệ thống đã tự động ẩn đề xuất bán cho khách hàng và gửi cảnh
                báo Nhánh (3) về Admin.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {outOfStockItems.map((item) => (
              <button
                key={item.sku}
                type="button"
                onClick={() => onRestockItem(item.sku, 10)}
                className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Nhập gấp +10 ({item.name} • {item.shopName})
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="ras-card rounded-3xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-aqua-950">
            Danh sách các Shop Bán Thiết Bị RAS trên Sàn ({PARTNER_SHOPS.length}{" "}
            Shop)
          </h2>
          <p className="text-slate-500">
            Bấm vào tên từng Shop để xem chi tiết thông tin Shop và danh sách
            các mặt hàng thiết bị mà Shop đó đang bán
          </p>
        </div>

        <div className="space-y-3">
          {PARTNER_SHOPS.map((shop) => {
            const shopItems = warehouse.filter((w) => w.shopId === shop.shopId);
            const shopOutCount = shopItems.filter((w) => w.stockQty === 0).length;
            const isExpanded = expandedShopId === shop.shopId;

            return (
              <div
                key={shop.shopId}
                className="rounded-3xl border border-aqua-line bg-aqua-50 overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedShopId(isExpanded ? null : shop.shopId)
                  }
                  className="w-full p-5 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-aqua-100/60 transition cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-aqua-300 text-aqua-950 font-mono font-bold text-[11px]">
                        {shop.shopId}
                      </span>
                      <span className="text-sm font-extrabold text-aqua-950">
                        {shop.shopName}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-aqua-100 text-aqua-700 font-bold text-[11px]">
                        {shopItems.length} mặt hàng thiết bị
                      </span>
                      {shopOutCount > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[11px]">
                          {shopOutCount} mặt hàng hết kho
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500">{shop.specialty}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-white border border-aqua-line text-aqua-700 font-bold">
                      {isExpanded
                        ? "Đóng danh sách mặt hàng"
                        : "Xem mặt hàng Shop bán"}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-5 bg-white border-t border-aqua-line space-y-4 ras-animate-in">
                    <div className="p-3.5 rounded-2xl bg-aqua-50 border border-aqua-line flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
                      <div>
                        <strong>Chủ Shop:</strong> {shop.ownerName} •{" "}
                        <strong>Hotline:</strong> {shop.hotline}
                      </div>
                      <div className="flex items-center gap-1 text-[#1D4ED8] font-mono font-bold">
                        <MapPin className="w-3.5 h-3.5" /> Kho:{" "}
                        {shop.warehouseAddress} (Geohash: {shop.geohash})
                      </div>
                      <div>
                        <strong>Chiết khấu sàn:</strong>{" "}
                        <span className="font-mono font-bold text-aqua-700">
                          {shop.commissionPct}%
                        </span>
                      </div>
                    </div>

                    <div className="divide-y divide-aqua-line">
                      {shopItems.map((w) => {
                        const isOut = w.stockQty === 0;
                        const isListed = !w.hidden;
                        const priceText =
                          priceDrafts[w.sku] ?? String(w.unitPrice);
                        const draftPrice = Number(priceText);
                        const priceValid = isValidPrice(draftPrice);
                        const priceChanged = draftPrice !== w.unitPrice;

                        return (
                          <div
                            key={w.sku}
                            className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-aqua-950 text-sm">
                                  {w.name}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-aqua-50 border border-aqua-line font-mono text-[10px] text-slate-500">
                                  {w.sku}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                Nhập kho gần nhất: {w.lastRestockedAt} • Tối
                                thiểu: {w.minThreshold} cái
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <form
                                noValidate
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (!priceValid) return;
                                  onUpdatePrice?.(w.sku, draftPrice);
                                  clearPriceDraft(w.sku);
                                }}
                                className={`flex items-center gap-1.5 bg-aqua-50 border rounded-xl px-2.5 py-1 ${
                                  priceValid
                                    ? "border-aqua-line"
                                    : "border-red-400"
                                }`}
                              >
                                <span className="text-slate-600">Giá bán:</span>
                                <input
                                  type="number"
                                  min={1}
                                  step={100000}
                                  value={priceText}
                                  aria-label={`Giá bán ${w.name}`}
                                  aria-invalid={!priceValid}
                                  onChange={(e) =>
                                    setPriceDrafts((prev) => ({
                                      ...prev,
                                      [w.sku]: e.target.value,
                                    }))
                                  }
                                  className="w-24 font-mono font-bold text-aqua-700 bg-transparent focus:outline-none ras-tabular"
                                />
                                <span className="text-slate-600">₫</span>
                                {!priceValid ? (
                                  <span
                                    role="alert"
                                    className="text-red-600 font-semibold"
                                  >
                                    Nhập số nguyên lớn hơn 0. Giá đang bán:{" "}
                                    {formatVnd(w.unitPrice)}
                                  </span>
                                ) : (
                                  priceChanged && (
                                    <button
                                      type="submit"
                                      className="px-2.5 py-0.5 rounded-lg bg-[#184A38] text-white font-bold cursor-pointer"
                                    >
                                      Lưu giá
                                    </button>
                                  )
                                )}
                              </form>

                              <button
                                type="button"
                                aria-pressed={!isListed}
                                onClick={() => onSetItemHidden(w.sku, isListed)}
                                title={
                                  isListed
                                    ? "Bấm để tạm ẩn: khách sẽ không mua được"
                                    : "Bấm để mở bán lại"
                                }
                                className={`px-3 py-1.5 rounded-full font-bold cursor-pointer ${
                                  isListed
                                    ? "bg-aqua-100 text-aqua-700"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {isListed ? "Đang mở bán" : "Đã tạm ẩn"}
                              </button>

                              {isOut ? (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold bg-red-50 text-red-600">
                                  <ShieldAlert className="w-3.5 h-3.5" /> Hết
                                  hàng (0)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold bg-aqua-100 text-aqua-700 ras-tabular">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Tồn:{" "}
                                  {w.stockQty}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => onRestockItem(w.sku, 5)}
                                className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition cursor-pointer"
                              >
                                <PackagePlus className="w-3.5 h-3.5" /> +5
                              </button>
                            </div>
                          </div>
                        );
                      })}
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
