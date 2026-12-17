"use client";

/**
 * [UI Component] Modal phân công job cho Designer
 * Mục đích: Hiển thị tóm tắt job, feedback khách hàng (nếu có) và cho phép Lead Designer chọn Designer còn dưới 3 slot hoạt động để giao việc.
 */

import React, { useState } from "react";
import Modal from "@/components/common/Modal";
import type { DesignerMember, LeadDesignJob } from "../types";
import {
  canAssignToDesigner,
  countDesignerActiveSlots,
  formatVnd,
  getDesignerName,
} from "../utils/leadHelpers";
import { JobTypeBadge } from "./LeadStatusBadge";
import { AlertCircle, CheckCircle2, Lock, UserCheck } from "lucide-react";

interface AssignJobModalProps {
  job: LeadDesignJob;
  designers: DesignerMember[];
  allJobs: LeadDesignJob[];
  onConfirm: (jobId: string, designerId: string) => { ok: boolean; error?: string };
  onClose: () => void;
}

export default function AssignJobModal({
  job,
  designers,
  allJobs,
  onConfirm,
  onClose,
}: AssignJobModalProps) {
  const firstAvailable =
    designers.find((d) => canAssignToDesigner(d, allJobs))?.id ?? "";
  const [selectedDesignerId, setSelectedDesignerId] = useState<string>(firstAvailable);
  const [error, setError] = useState<string | null>(null);

  const responsibleDesigner = designers.find(
    (d) => d.id === job.responsibleDesignerId,
  );
  const responsibleFull = responsibleDesigner
    ? !canAssignToDesigner(responsibleDesigner, allJobs)
    : false;
  const fee =
    job.jobType === "paid_revision"
      ? (job.revisionFeePaidVnd ?? 0)
      : job.designFeeTotalVnd;

  const handleAssign = () => {
    if (!selectedDesignerId) {
      setError("Vui lòng chọn Designer còn trống slot (< 3 job).");
      return;
    }
    const result = onConfirm(job.id, selectedDesignerId);
    if (!result.ok) {
      setError(result.error ?? "Không thể phân việc.");
      return;
    }
    onClose();
  };

  return (
    <Modal
      title={`Phân việc · ${job.id}`}
      description={`${job.customerName} · Chọn Designer còn trống (< 3 job)`}
      onClose={onClose}
      widthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Compact job meta */}
        <div className="space-y-2 rounded-xl border border-aqua-line bg-aqua-50/70 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <JobTypeBadge jobType={job.jobType} />
              <span className="font-mono text-[11px] font-bold text-aqua-700">
                {job.baseVersionTag}
              </span>
            </div>
            <span className="font-bold text-aqua-950 ras-tabular">
              {job.landAreaM2} m² · {job.targetBiomassKg.toLocaleString("vi-VN")} kg ·{" "}
              {formatVnd(fee)}
            </span>
          </div>

          {job.customerFeedback && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] leading-relaxed text-amber-950">
              <strong>Feedback:</strong> {job.customerFeedback}
            </p>
          )}

          {job.jobType === "warranty_revision" && responsibleDesigner && (
            <div
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                responsibleFull
                  ? "bg-red-50 text-red-800"
                  : "bg-white text-aqua-900"
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>
                Tác giả cũ:{" "}
                <strong>
                  {getDesignerName(designers, job.responsibleDesignerId)}
                </strong>
                {responsibleFull
                  ? " (đầy 3/3 — có thể giao người khác)"
                  : " (còn slot)"}
              </span>
            </div>
          )}
        </div>

        {/* Designer picker */}
        <div className="space-y-1.5">
          {designers.map((designer) => {
            const activeSlots = countDesignerActiveSlots(designer.id, allJobs);
            const eligible = activeSlots < designer.maxSlots;
            const isSelected = selectedDesignerId === designer.id;
            const isAuthor = job.responsibleDesignerId === designer.id;

            return (
              <button
                key={designer.id}
                type="button"
                disabled={!eligible}
                onClick={() => {
                  setSelectedDesignerId(designer.id);
                  setError(null);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                  !eligible
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
                    : isSelected
                      ? "cursor-pointer border-aqua-700 bg-aqua-100/70 ring-2 ring-aqua-600/20"
                      : "cursor-pointer border-aqua-line bg-white hover:border-aqua-400 hover:bg-aqua-50/50"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-xs font-extrabold text-aqua-950">
                      {designer.name}
                    </span>
                    {isAuthor && (
                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        Tác giả cũ
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {designer.specialty}
                  </p>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ras-tabular ${
                    !eligible
                      ? "bg-red-100 text-red-700"
                      : activeSlots === 2
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {!eligible ? (
                    <Lock className="h-3 w-3" />
                  ) : (
                    <CheckCircle2 className="h-3 w-3" />
                  )}
                  {activeSlots}/{designer.maxSlots}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 border-t border-aqua-line pt-3">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-aqua-line bg-white px-4 py-2 text-xs font-bold text-aqua-800 hover:bg-aqua-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleAssign}
            disabled={!selectedDesignerId}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-aqua-300 px-4 py-2 text-xs font-extrabold text-aqua-950 transition hover:bg-aqua-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Giao việc
          </button>
        </div>
      </div>
    </Modal>
  );
}
