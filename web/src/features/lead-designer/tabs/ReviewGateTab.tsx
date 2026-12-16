"use client";

/**
 * [UI Component] Tab cổng kiểm duyệt bản vẽ (Review Gate)
 * Mục đích: Hiển thị danh sách bản vẽ đã qua AI QA chờ Lead Designer duyệt hoặc đã đóng, kèm cảnh báo phát sinh linh kiện để mở modal kiểm duyệt.
 */

import React, { useState } from "react";
import type { DesignerMember, LeadDesignJob } from "../types";
import {
  computeAddedComponentDelta,
  formatVnd,
  getDesignerName,
  sumDeltaCost,
} from "../utils/leadHelpers";
import { JobTypeBadge } from "../components/LeadStatusBadge";
import {
  CheckCircle2,
  ClipboardCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

interface ReviewGateTabProps {
  pendingJobs: LeadDesignJob[];
  completedJobs: LeadDesignJob[];
  designers: DesignerMember[];
  onOpenReview: (job: LeadDesignJob) => void;
}

export default function ReviewGateTab({
  pendingJobs,
  completedJobs,
  designers,
  onOpenReview,
}: ReviewGateTabProps) {
  const [view, setView] = useState<"pending" | "completed">("pending");
  const list = view === "pending" ? pendingJobs : completedJobs;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex gap-1 rounded-xl border border-aqua-line bg-white p-1">
          <button
            type="button"
            onClick={() => setView("pending")}
            className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
              view === "pending"
                ? "bg-aqua-300 text-aqua-950"
                : "text-aqua-800 hover:bg-aqua-50"
            }`}
          >
            Chờ duyệt ({pendingJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setView("completed")}
            className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition ${
              view === "completed"
                ? "bg-aqua-300 text-aqua-950"
                : "text-aqua-800 hover:bg-aqua-50"
            }`}
          >
            Đã duyệt ({completedJobs.length})
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="ras-card flex flex-col items-center justify-center rounded-2xl py-12 text-center">
          <CheckCircle2 className="h-7 w-7 text-emerald-500" />
          <p className="mt-2 text-sm font-bold text-aqua-950">
            {view === "pending"
              ? "Không có bản vẽ chờ duyệt"
              : "Chưa có bản vẽ đã duyệt"}
          </p>
        </div>
      ) : (
        <div className="ras-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-aqua-line bg-aqua-50/80 text-[11px] font-bold text-aqua-800">
                <tr>
                  <th className="px-4 py-3">Job / Khách hàng</th>
                  <th className="px-4 py-3">Loại & Phiên bản</th>
                  <th className="px-4 py-3">Designer</th>
                  <th className="px-4 py-3">
                    {view === "pending" ? "AI QA & Linh kiện" : "Kết quả duyệt"}
                  </th>
                  {view === "pending" && (
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-aqua-line/70 bg-white">
                {list.map((job) => {
                  const deltas = computeAddedComponentDelta(
                    job.previousBom,
                    job.currentBom,
                  );
                  const deltaCost = sumDeltaCost(deltas);
                  const hasDeltaAlert =
                    job.jobType === "warranty_revision" && deltas.length > 0;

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
                        <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {job.fishSpecies} · {job.landAreaM2} m² ·{" "}
                          {job.targetBiomassKg.toLocaleString("vi-VN")} kg
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <div className="flex flex-col items-start gap-1">
                          <JobTypeBadge jobType={job.jobType} />
                          <span className="font-mono text-[11px] font-semibold text-aqua-700">
                            {job.baseVersionTag} → {job.currentVersionTag}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        <div className="font-semibold text-aqua-950">
                          {getDesignerName(designers, job.assignedDesignerId)}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] ras-tabular">
                          {job.updatedAt}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-middle">
                        {view === "pending" ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {job.aiQa && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ras-tabular">
                                <Sparkles className="h-3 w-3" />
                                AI Đạt
                                {job.aiQa.warningCount > 0
                                  ? ` · ${job.aiQa.warningCount} lưu ý`
                                  : ""}
                              </span>
                            )}
                            {hasDeltaAlert && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ras-tabular">
                                <ShieldAlert className="h-3 w-3 text-amber-700" />
                                +{deltas.length} linh kiện ({formatVnd(deltaCost)})
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {job.jobType === "initial_design"
                                ? "Đơn 1 chờ tất toán"
                                : "Đã mở khóa khách"}
                              {job.approvalResult?.approvedAt && (
                                <span className="font-normal text-[var(--text-muted)] ras-tabular">
                                  · {job.approvalResult.approvedAt}
                                </span>
                              )}
                            </div>
                            {job.approvalResult?.deltaCause && (
                              <div>
                                <span
                                  className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                    job.approvalResult.deltaCause ===
                                    "designer_oversight"
                                      ? "bg-red-50 text-red-700"
                                      : "bg-aqua-100 text-aqua-800"
                                  }`}
                                >
                                  {job.approvalResult.deltaCause ===
                                  "designer_oversight"
                                    ? "Lỗi Designer"
                                    : "Yêu cầu khách"}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      {view === "pending" && (
                        <td className="px-4 py-3.5 text-right align-middle">
                          <button
                            type="button"
                            onClick={() => onOpenReview(job)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-aqua-800 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-aqua-950"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            Kiểm duyệt
                          </button>
                        </td>
                      )}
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
