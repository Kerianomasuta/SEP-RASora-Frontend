"use client";

/**
 * [UI Component] Tab thống kê doanh thu của Admin
 * Mục đích: Tổng hợp doanh thu phí thiết kế, doanh thu đơn thiết bị theo đối tác và danh sách giao dịch chi tiết.
 */


import React, { useState } from "react";
import { ConsultationRequest, OrderRecord } from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Receipt,
  Store,
  Wallet,
} from "lucide-react";

type TxStatus = "paid" | "pending" | "failed" | "refunded";

interface RevenueTabProps {
  orders: OrderRecord[];
  requests: ConsultationRequest[];
}

export default function RevenueTab({
  orders: allOrders,
  requests,
}: RevenueTabProps) {
  // Cancelled orders are refunded, so they do not count as revenue.
  const orders = allOrders.filter((o) => o.shippingStatus !== "cancelled");
  const [txStatusFilter, setTxStatusFilter] = useState<
    "all" | "paid" | "pending" | "failed"
  >("all");
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  const totalDepositRevenue = requests.reduce(
    (sum, r) => sum + r.depositPaidVnd,
    0
  );
  const totalDesignBalanceRevenue = orders.reduce(
    (sum, o) => sum + o.designBalanceDue,
    0
  );
  const totalComponentsRevenue = orders.reduce(
    (sum, o) => sum + o.componentsTotal,
    0
  );
  const totalPlatformGmv =
    totalDepositRevenue + totalDesignBalanceRevenue + totalComponentsRevenue;
  const platformFeeRevenue = Math.round(totalPlatformGmv * 0.1);

  const allTransactions = [
    ...allOrders.map((o) => ({
      id: `TX-${o.id}`,
      refCode: o.id,
      type: "Tất toán Bản vẽ & Mua Thiết bị",
      payer: o.customerName,
      amount: o.totalAmount,
      gateway: "PayOS QR",
      status: (o.shippingStatus === "cancelled"
        ? "refunded"
        : o.paymentStatus || "paid") as TxStatus,
      time: o.createdAt,
      detailText: `Tất toán bản vẽ ${o.versionTag}: ${formatVnd(o.designBalanceDue)} + Mua ${o.items.length} mã linh kiện: ${formatVnd(o.componentsTotal)}. Kho xuất: ${o.nearestWarehouse ?? "Nhận tại kho"} (Geohash: ${o.geohash ?? "—"}).`,
    })),
    ...requests.map((r, idx) => ({
      id: `TX-DEP-${r.id}`,
      refCode: r.id,
      type: "Đặt cọc Yêu cầu Bản vẽ RAS",
      payer: r.customerName,
      amount: r.depositPaidVnd,
      gateway: "PayOS QR",
      status: (idx === 1 ? "pending" : "paid") as TxStatus,
      time: r.createdAt,
      detailText: `Đặt cọc thiết kế hệ thống ${r.fishSpecies} (${r.scaleKg}kg - Nước ngọt). Tổng phí bản vẽ: ${formatVnd(r.designFeeVnd)}, còn lại thu sau khi nghiệm thu: ${formatVnd(r.designFeeVnd - r.depositPaidVnd)}.`,
    })),
  ];

  const filteredTransactions = allTransactions.filter((tx) =>
    txStatusFilter === "all" ? true : tx.status === txStatusFilter
  );

  return (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              1. Tổng giao dịch (GMV)
            </span>
            <span className="w-8 h-8 rounded-xl bg-aqua-100 text-aqua-700 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-mono font-extrabold text-aqua-700 ras-tabular py-1">
            {formatVnd(totalPlatformGmv)}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" /> 100% qua cổng PayOS
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              2. Cọc & Tất toán Bản vẽ
            </span>
            <span className="w-8 h-8 rounded-xl bg-aqua-100 text-aqua-700 flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-mono font-extrabold text-aqua-950 ras-tabular py-1">
            {formatVnd(totalDepositRevenue + totalDesignBalanceRevenue)}
          </div>
          <div className="text-[11px] text-slate-500 ras-tabular">
            Cọc: {formatVnd(totalDepositRevenue)} • Tất toán:{" "}
            {formatVnd(totalDesignBalanceRevenue)}
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              3. Bán Thiết bị (3 Shop)
            </span>
            <span className="w-8 h-8 rounded-xl bg-aqua-100 text-aqua-700 flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-mono font-extrabold text-aqua-950 ras-tabular py-1">
            {formatVnd(totalComponentsRevenue)}
          </div>
          <div className="text-[11px] text-slate-500">
            Từ {orders.length} đơn hàng linh kiện RAS
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              4. Hoa hồng Sàn (10%)
            </span>
            <span className="w-8 h-8 rounded-xl bg-aqua-100 text-aqua-600 flex items-center justify-center shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="text-xl font-mono font-extrabold text-aqua-600 ras-tabular py-1">
            {formatVnd(platformFeeRevenue)}
          </div>
          <div className="text-[11px] text-slate-500">
            Lợi nhuận ròng nền tảng RASora
          </div>
        </div>
      </div>

      <div className="ras-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-aqua-950">
              Sổ cái Giao dịch PayOS ({filteredTransactions.length}/
              {allTransactions.length} giao dịch)
            </h2>
            <p className="text-slate-500 mt-0.5">
              Lọc giao dịch theo trạng thái và bấm vào từng giao dịch để mở biên
              lai đối soát chi tiết
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-aqua-50 rounded-2xl border border-aqua-line">
            {(
              [
                ["all", `Tất cả (${allTransactions.length})`, "bg-slate-400"],
                [
                  "paid",
                  `Đã thanh toán (${allTransactions.filter((t) => t.status === "paid").length})`,
                  "bg-emerald-500",
                ],
                [
                  "pending",
                  `Đang chờ (${allTransactions.filter((t) => t.status === "pending").length})`,
                  "bg-amber-500",
                ],
                [
                  "failed",
                  `Thất bại (${allTransactions.filter((t) => t.status === "failed").length})`,
                  "bg-red-500",
                ],
              ] as const
            ).map(([st, label, dotClass]) => (
              <button
                key={st}
                type="button"
                onClick={() => setTxStatusFilter(st)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer text-xs ${
                  txStatusFilter === st
                    ? "bg-aqua-300 text-aqua-950 shadow-xs"
                    : "text-slate-600 hover:text-aqua-700 hover:bg-white/70"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    txStatusFilter === st ? "bg-aqua-800" : dotClass
                  }`}
                />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredTransactions.map((tx) => {
            const isOpen = expandedTxId === tx.id;
            return (
              <div
                key={tx.id}
                className={`rounded-2xl border overflow-hidden transition ${
                  isOpen
                    ? "bg-white border-aqua-600/50 shadow-sm"
                    : "bg-aqua-50 border-aqua-line hover:border-aqua-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedTxId(isOpen ? null : tx.id)}
                  className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-aqua-100/40 transition cursor-pointer"
                >
                  <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
                    <Receipt className="w-4 h-4 text-aqua-700 shrink-0" />
                    <span className="font-mono font-extrabold text-aqua-700 truncate ras-tabular">
                      {tx.id}
                    </span>
                  </div>
                  <div className="col-span-4 sm:col-span-4 truncate">
                    <span className="font-bold text-aqua-950">{tx.type}</span>
                    <span className="text-slate-500 hidden md:inline">
                      {" "}
                      • {tx.payer}
                    </span>
                  </div>
                  <div className="hidden sm:block sm:col-span-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                        tx.status === "paid"
                          ? "bg-emerald-100 text-emerald-800"
                          : tx.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          tx.status === "paid"
                            ? "bg-emerald-500"
                            : tx.status === "pending"
                              ? "bg-amber-500"
                              : tx.status === "refunded"
                                ? "bg-slate-500"
                                : "bg-red-500"
                        }`}
                      />
                      {tx.status === "paid" && "Đã thanh toán"}
                      {tx.status === "pending" && "Đang chờ"}
                      {tx.status === "failed" && "Thất bại"}
                      {tx.status === "refunded" && "Đã hủy, hoàn tiền"}
                    </span>
                  </div>

                  <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-2.5">
                    <span className="font-mono font-extrabold text-sm text-aqua-700 ras-tabular">
                      +{formatVnd(tx.amount)}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-aqua-700 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-4 pt-3.5 bg-white border-t border-aqua-line border-l-4 border-l-[#184A38] space-y-1.5 text-slate-600 ras-animate-in">
                    <div>
                      <strong>Mã tham chiếu:</strong>{" "}
                      <span className="font-mono font-bold text-aqua-700">
                        {tx.refCode}
                      </span>{" "}
                      • <strong>Thời gian:</strong> {tx.time}
                    </div>
                    <p className="leading-relaxed">{tx.detailText}</p>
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
