"use client";

/**
 * [UI Component] Tab nhật ký trách nhiệm thiết kế
 * Mục đích: Liệt kê các khoản chi phí linh kiện phát sinh do lỗi Designer, tổng chi phí cần đối soát và cho phép cập nhật trạng thái xử lý.
 */

import React from "react";
import type {
  DesignerLiabilityLog,
  LiabilitySettlementStatus,
} from "../types";
import { formatVnd } from "../utils/leadHelpers";
import { LiabilityStatusBadge } from "../components/LeadStatusBadge";
import { FileWarning } from "lucide-react";

interface LiabilityLogsTabProps {
  logs: DesignerLiabilityLog[];
  onUpdateStatus: (logId: string, next: LiabilitySettlementStatus) => void;
}

export default function LiabilityLogsTab({
  logs,
  onUpdateStatus,
}: LiabilityLogsTabProps) {
  const totalExtraCost = logs.reduce(
    (sum, item) => sum + item.extraHardwareCostVnd,
    0,
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-end">
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-1.5 text-xs">
          <span className="font-medium text-amber-900">Tổng phát sinh:</span>
          <strong className="font-extrabold text-amber-950 ras-tabular">
            {formatVnd(totalExtraCost)}
          </strong>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="ras-card flex flex-col items-center justify-center rounded-2xl py-12 text-center">
          <FileWarning className="h-7 w-7 text-aqua-400" />
          <p className="mt-2 text-sm font-bold text-aqua-950">
            Chưa có bản ghi lỗi phát sinh
          </p>
        </div>
      ) : (
        <div className="ras-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-aqua-line bg-aqua-50/80 text-[11px] font-bold text-aqua-800">
                <tr>
                  <th className="px-4 py-3">Mã / Khách hàng</th>
                  <th className="px-4 py-3">Designer chịu trách nhiệm</th>
                  <th className="px-4 py-3">Linh kiện thêm</th>
                  <th className="px-4 py-3 text-right">Chi phí</th>
                  <th className="px-4 py-3 text-right">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aqua-line/70 bg-white">
                {logs.map((log) => (
                  <tr key={log.id} className="transition hover:bg-aqua-50/50">
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-aqua-700">
                          {log.id}
                        </span>
                        <span className="font-bold text-aqua-950">
                          {log.customerName}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {log.jobId} · {log.versionTransition} · {log.loggedAt}
                      </div>
                      {log.leadNote && (
                        <p
                          title={log.leadNote}
                          className="mt-1 max-w-xs truncate text-[11px] text-aqua-800"
                        >
                          {log.leadNote}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <div className="font-bold text-red-700">
                        {log.responsibleDesignerName}
                      </div>
                      {log.repairedByDesignerName !==
                        log.responsibleDesignerName && (
                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          Sửa: {log.repairedByDesignerName}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 align-top">
                      <ul className="space-y-1 text-[11px] text-aqua-950">
                        {log.addedItems.map((item) => (
                          <li key={item.sku} className="ras-tabular">
                            <span className="font-mono font-bold text-aqua-700">
                              +{item.deltaQty}
                            </span>{" "}
                            {item.name}
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td className="px-4 py-3.5 text-right align-top ras-tabular">
                      <div className="font-extrabold text-red-700">
                        {formatVnd(log.extraHardwareCostVnd)}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                        Khách: {formatVnd(log.customerChargeVnd)}
                      </div>
                      {log.supplementOrderCode && (
                        <div className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {log.supplementOrderCode}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3.5 text-right align-top">
                      <div className="inline-flex flex-col items-end gap-1.5">
                        <LiabilityStatusBadge status={log.settlementStatus} />
                        <select
                          aria-label={`Trạng thái đối soát ${log.id}`}
                          value={log.settlementStatus}
                          onChange={(e) =>
                            onUpdateStatus(
                              log.id,
                              e.target.value as LiabilitySettlementStatus,
                            )
                          }
                          className="cursor-pointer rounded-lg border border-aqua-line bg-aqua-50 px-2 py-1 text-[11px] font-semibold text-aqua-950 focus:border-aqua-600 focus:outline-none"
                        >
                          <option value="pending_finance">Chờ đối soát</option>
                          <option value="acknowledged">Đã xác nhận</option>
                          <option value="settled">Đã xử lý</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
