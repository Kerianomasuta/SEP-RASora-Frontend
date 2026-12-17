"use client";

/**
 * [UI Component] Tab hàng chờ job chưa phân công
 * Mục đích: Lọc và hiển thị danh sách job khởi tạo, bảo hành, sửa có phí đang chờ phân việc để Lead Designer mở modal giao cho Designer.
 */

import React, { useState } from "react";
import type { DesignerMember, LeadDesignJob, LeadJobType } from "../types";
import { formatVnd, getDesignerName } from "../utils/leadHelpers";
import { JobTypeBadge } from "../components/LeadStatusBadge";
import { Inbox, MessageSquare, UserPlus } from "lucide-react";

interface UnassignedQueueTabProps {
  jobs: LeadDesignJob[];
  designers: DesignerMember[];
  onSelectAssign: (job: LeadDesignJob) => void;
}

export default function UnassignedQueueTab({
  jobs,
  designers,
  onSelectAssign,
}: UnassignedQueueTabProps) {
  const [filter, setFilter] = useState<"all" | LeadJobType>("all");

  const filtered =
    filter === "all" ? jobs : jobs.filter((job) => job.jobType === filter);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-aqua-line bg-white p-1">
          {(
            [
              ["all", `Tất cả (${jobs.length})`],
              ["initial_design", "Thiết kế mới"],
              ["warranty_revision", "Bảo hành"],
              ["paid_revision", "Sửa có phí"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
                filter === key
                  ? "bg-aqua-300 text-aqua-950"
                  : "text-aqua-800 hover:bg-aqua-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ras-card flex flex-col items-center justify-center rounded-2xl py-12 text-center">
          <Inbox className="h-7 w-7 text-aqua-400" />
          <p className="mt-2 text-sm font-bold text-aqua-950">
            Không có job nào chờ phân việc
          </p>
        </div>
      ) : (
        <div className="ras-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-aqua-line bg-aqua-50/80 text-[11px] font-bold text-aqua-800">
                <tr>
                  <th className="px-4 py-3">Job / Khách hàng</th>
                  <th className="px-4 py-3">Loại</th>
                  <th className="px-4 py-3">Quy mô</th>
                  <th className="px-4 py-3">Phí / Bản gốc</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-aqua-line/70 bg-white">
                {filtered.map((job) => {
                  const fee =
                    job.jobType === "paid_revision"
                      ? (job.revisionFeePaidVnd ?? 0)
                      : job.designFeeTotalVnd;

                  return (
                    <tr
                      key={job.id}
                      className="transition hover:bg-aqua-50/50"
                    >
                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-aqua-700">
                            {job.id}
                          </span>
                          <span className="font-bold text-aqua-950">
                            {job.customerName}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                          <span>
                            {job.farmLocation} · {job.fishSpecies}
                          </span>
                          {job.customerFeedback && (
                            <span
                              title={job.customerFeedback}
                              className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                            >
                              <MessageSquare className="h-2.5 w-2.5" />
                              Có feedback
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-col items-start gap-1">
                          <JobTypeBadge jobType={job.jobType} />
                          {job.warrantyLimit !== undefined && (
                            <span className="text-[10px] font-medium text-amber-800 ras-tabular">
                              Lượt {job.warrantyUsed}/{job.warrantyLimit}
                              {job.responsibleDesignerId
                                ? ` · ${getDesignerName(designers, job.responsibleDesignerId)}`
                                : ""}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle ras-tabular">
                        <div className="font-semibold text-aqua-950">
                          {job.landAreaM2} m²
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {job.targetBiomassKg.toLocaleString("vi-VN")} kg
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle ras-tabular">
                        <div className="font-bold text-aqua-950">
                          {formatVnd(fee)}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">
                          {job.baseVersionTag} · {job.createdAt}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right align-middle">
                        <button
                          type="button"
                          onClick={() => onSelectAssign(job)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-aqua-300 px-3.5 py-2 text-xs font-extrabold text-aqua-950 transition hover:bg-aqua-400"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Phân việc
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
