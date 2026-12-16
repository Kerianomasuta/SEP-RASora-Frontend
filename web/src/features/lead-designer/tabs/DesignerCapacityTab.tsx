"use client";

/**
 * [UI Component] Tab theo dõi tải & slot đội ngũ Designer
 * Mục đích: Hiển thị số slot đang dùng (X/3), tỷ lệ duyệt lần đầu, số lỗi phát sinh và danh sách job hiện tại của từng Designer.
 */

import React from "react";
import type { DesignerMember, LeadDesignJob } from "../types";
import {
  ACTIVE_SLOT_STATUSES,
  countDesignerActiveSlots,
} from "../utils/leadHelpers";
import { JobStatusBadge } from "../components/LeadStatusBadge";
import { CheckCircle2, Lock } from "lucide-react";

interface DesignerCapacityTabProps {
  designers: DesignerMember[];
  jobs: LeadDesignJob[];
  onOpenReview: (job: LeadDesignJob) => void;
}

export default function DesignerCapacityTab({
  designers,
  jobs,
  onOpenReview,
}: DesignerCapacityTabProps) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {designers.map((designer) => {
        const activeJobs = jobs.filter(
          (j) =>
            j.assignedDesignerId === designer.id &&
            ACTIVE_SLOT_STATUSES.has(j.status),
        );
        const used = countDesignerActiveSlots(designer.id, jobs);
        const pct = Math.min(100, Math.round((used / designer.maxSlots) * 100));
        const isFull = used >= designer.maxSlots;

        return (
          <article
            key={designer.id}
            className="ras-card flex flex-col gap-3 rounded-2xl p-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="truncate text-sm font-extrabold text-aqua-950">
                    {designer.name}
                  </h3>
                  <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                    {designer.id}
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--text-muted)]">
                  {designer.specialty}
                </p>
              </div>

              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ras-tabular ${
                  isFull
                    ? "bg-red-100 text-red-700"
                    : used === 2
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {isFull ? (
                  <Lock className="h-3 w-3" />
                ) : (
                  <CheckCircle2 className="h-3 w-3" />
                )}
                {used}/{designer.maxSlots}
              </span>
            </div>

            {/* Slim bar + 1-line stats */}
            <div className="space-y-1.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-aqua-100">
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isFull
                      ? "bg-red-500"
                      : used === 2
                        ? "bg-amber-500"
                        : "bg-aqua-600"
                  }`}
                />
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] ras-tabular">
                <span>
                  <strong className="text-aqua-950">{designer.completedJobs}</strong>{" "}
                  xong
                </span>
                <span>·</span>
                <span>
                  <strong className="text-aqua-950">
                    {designer.firstPassRatePct}%
                  </strong>{" "}
                  đạt lần đầu
                </span>
                <span>·</span>
                <span
                  className={
                    designer.oversightIncidents > 0
                      ? "font-bold text-red-700"
                      : ""
                  }
                >
                  {designer.oversightIncidents} lỗi
                </span>
              </div>
            </div>

            {/* Compact active job rows */}
            <div className="border-t border-aqua-line pt-2.5">
              {activeJobs.length === 0 ? (
                <p className="py-1 text-xs text-[var(--text-muted)]">
                  Đang rảnh · Sẵn sàng nhận việc
                </p>
              ) : (
                <ul className="divide-y divide-aqua-line/60">
                  {activeJobs.map((job) => (
                    <li key={job.id} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex items-center gap-2 text-xs">
                          <span className="font-mono text-[11px] font-bold text-aqua-700">
                            {job.id}
                          </span>
                          <span className="truncate font-semibold text-aqua-950">
                            {job.customerName}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {job.currentVersionTag}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <JobStatusBadge status={job.status} />
                          {job.status === "pending_ld_review" && (
                            <button
                              type="button"
                              onClick={() => onOpenReview(job)}
                              className="cursor-pointer rounded-lg bg-aqua-800 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-aqua-950"
                            >
                              Duyệt
                            </button>
                          )}
                        </div>
                      </div>
                      {job.status === "ld_rejected" &&
                        job.rejectionHistory[0] && (
                          <p
                            title={job.rejectionHistory[0].reason}
                            className="mt-1 truncate text-[11px] text-red-700"
                          >
                            Trả về: {job.rejectionHistory[0].reason}
                          </p>
                        )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
