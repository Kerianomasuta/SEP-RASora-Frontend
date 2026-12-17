"use client";

/**
 * [UI Component] Modal kiểm duyệt bản vẽ tại cổng Lead Designer
 * Mục đích: Hiển thị chỉ số AI QA, 6 kịch bản sự cố, bảng đối chiếu linh kiện phát sinh (delta) và xử lý quyết định Duyệt đạt hoặc Từ chối (Nhánh B).
 */

import React, { useMemo, useState } from "react";
import Modal from "@/components/common/Modal";
import type {
  ComponentDeltaCause,
  DesignerMember,
  LeadDesignJob,
} from "../types";
import type {
  ApproveJobPayload,
  RejectJobPayload,
} from "../hooks/useLeadDesignerBoard";
import {
  computeAddedComponentDelta,
  formatVnd,
  getDesignerName,
  requiresDeltaAudit,
  sumBomCost,
  sumDeltaCost,
} from "../utils/leadHelpers";
import { JobTypeBadge } from "./LeadStatusBadge";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";

interface ReviewJobDrawerModalProps {
  job: LeadDesignJob;
  designers: DesignerMember[];
  onApprove: (payload: ApproveJobPayload) => { ok: boolean; error?: string };
  onReject: (payload: RejectJobPayload) => { ok: boolean; error?: string };
  onClose: () => void;
}

export default function ReviewJobDrawerModal({
  job,
  designers,
  onApprove,
  onReject,
  onClose,
}: ReviewJobDrawerModalProps) {
  const [decisionMode, setDecisionMode] = useState<"approve" | "reject">("approve");
  const [deltaCause, setDeltaCause] = useState<ComponentDeltaCause | undefined>(
    undefined,
  );
  const [leadAuditNote, setLeadAuditNote] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const deltas = useMemo(
    () => computeAddedComponentDelta(job.previousBom, job.currentBom),
    [job.previousBom, job.currentBom],
  );
  const needsAudit = requiresDeltaAudit(job);
  const totalDeltaCost = sumDeltaCost(deltas);
  const assignedName = getDesignerName(designers, job.assignedDesignerId);
  const responsibleName = getDesignerName(
    designers,
    job.responsibleDesignerId ?? job.assignedDesignerId,
  );

  const handleSubmit = () => {
    setError(null);
    if (decisionMode === "approve") {
      const res = onApprove({
        jobId: job.id,
        deltaCause,
        leadAuditNote,
      });
      if (!res.ok) {
        setError(res.error ?? "Không thể duyệt bản vẽ.");
        return;
      }
      onClose();
    } else {
      const res = onReject({ jobId: job.id, reason: rejectReason });
      if (!res.ok) {
        setError(res.error ?? "Không thể từ chối bản vẽ.");
        return;
      }
      onClose();
    }
  };

  return (
    <Modal
      title={`Kiểm duyệt · ${job.id} (${job.currentVersionTag})`}
      description={`${job.customerName} · ${assignedName} · ${job.baseVersionTag} → ${job.currentVersionTag}`}
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Compact meta + AI metrics */}
        <div className="space-y-3 rounded-xl border border-aqua-line bg-aqua-50/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <JobTypeBadge jobType={job.jobType} />
              {job.aiQa && (
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 ras-tabular">
                  AI Đạt · {job.aiQa.warningCount} lưu ý
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-aqua-800 ras-tabular">
              {job.jobType === "initial_design"
                ? `Còn lại Đơn 1: ${formatVnd(job.designFeeTotalVnd - job.depositPaidVnd)}`
                : job.order2Purchased
                  ? "Đã mua Đơn 2"
                  : "Chưa mua Đơn 2"}
            </span>
          </div>

          {job.aiQa && (
            <>
              <div className="grid grid-cols-4 gap-2 text-center text-[11px] ras-tabular">
                <div className="rounded-lg bg-white py-1.5">
                  <div className="text-[10px] text-[var(--text-muted)]">DO</div>
                  <div className="font-bold text-aqua-950">
                    {job.aiQa.metrics.doMgL} mg/L
                  </div>
                </div>
                <div className="rounded-lg bg-white py-1.5">
                  <div className="text-[10px] text-[var(--text-muted)]">TAN-N</div>
                  <div className="font-bold text-aqua-950">
                    {job.aiQa.metrics.tanMgL} mg/L
                  </div>
                </div>
                <div className="rounded-lg bg-white py-1.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Cột áp</div>
                  <div className="font-bold text-aqua-950">
                    {job.aiQa.metrics.headLossM} m
                  </div>
                </div>
                <div className="rounded-lg bg-white py-1.5">
                  <div className="text-[10px] text-[var(--text-muted)]">Điện</div>
                  <div className="font-bold text-aqua-950">
                    {job.aiQa.metrics.powerKw} kW
                  </div>
                </div>
              </div>

              {/* 6 worst-case scenarios as compact pills (hover for detail) */}
              <div className="flex flex-wrap gap-1.5">
                {job.aiQa.scenarios.map((sc) => (
                  <span
                    key={sc.scenario}
                    title={sc.note}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      sc.status === "passed"
                        ? "border-aqua-line bg-white text-aqua-900"
                        : "border-amber-300 bg-amber-50 text-amber-900"
                    }`}
                  >
                    {sc.status === "passed" ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <AlertTriangle className="h-3 w-3 text-amber-600" />
                    )}
                    {sc.scenario}
                  </span>
                ))}
              </div>
            </>
          )}

          {job.solutionSummary && (
            <p className="rounded-lg bg-white px-3 py-2 text-xs leading-relaxed text-aqua-900">
              <strong className="text-aqua-950">Giải pháp:</strong>{" "}
              {job.solutionSummary}
            </p>
          )}

          {job.aiQa?.designerJustification && (
            <p className="rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11px] text-amber-950">
              <strong>Giải trình lưu ý:</strong> {job.aiQa.designerJustification}
            </p>
          )}
        </div>

        {/* BOM Delta Check */}
        <div
          className={`space-y-3 rounded-xl border p-3.5 ${
            needsAudit
              ? "border-amber-300 bg-amber-50/60"
              : "border-aqua-line bg-white"
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-aqua-950">
              <ShieldAlert
                className={`h-4 w-4 ${needsAudit ? "text-amber-700" : "text-aqua-600"}`}
              />
              Đối chiếu linh kiện
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--text-muted)] ras-tabular">
              Tổng BOM: {formatVnd(sumBomCost(job.currentBom))}
            </span>
          </div>

          {deltas.length === 0 ? (
            <p className="text-xs text-emerald-700 font-medium">
              Không phát sinh linh kiện mới so với {job.baseVersionTag}.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-amber-200 bg-white">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-amber-50/80 text-amber-950">
                    <tr>
                      <th className="px-3 py-1.5 font-bold">Thiết bị thêm</th>
                      <th className="px-3 py-1.5 text-right font-bold">SL</th>
                      <th className="px-3 py-1.5 text-right font-bold">Chi phí</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {deltas.map((d) => (
                      <tr key={d.sku}>
                        <td className="px-3 py-1.5 text-aqua-950">
                          <span className="font-mono font-bold text-aqua-700">
                            {d.sku}
                          </span>{" "}
                          {d.name}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold text-amber-800 ras-tabular">
                          +{d.deltaQty}
                        </td>
                        <td className="px-3 py-1.5 text-right font-bold text-aqua-950 ras-tabular">
                          +{formatVnd(d.deltaCostVnd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-amber-50/50 font-extrabold text-amber-950">
                    <tr>
                      <td colSpan={2} className="px-3 py-1.5 text-right">
                        Tổng phát sinh
                      </td>
                      <td className="px-3 py-1.5 text-right ras-tabular">
                        +{formatVnd(totalDeltaCost)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {needsAudit && decisionMode === "approve" && (
                <div className="space-y-2">
                  <div className="text-[11px] font-extrabold text-amber-950">
                    Xác nhận nguyên nhân phát sinh:
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDeltaCause("designer_oversight");
                        setError(null);
                      }}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                        deltaCause === "designer_oversight"
                          ? "border-red-500 bg-red-50 ring-2 ring-red-500/20"
                          : "border-amber-200 bg-white hover:border-red-300"
                      }`}
                    >
                      <div className="text-xs font-extrabold text-red-800">
                        Lỗi Designer
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        Ghi trách nhiệm {responsibleName}, miễn phí khách
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeltaCause("customer_change");
                        setError(null);
                      }}
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition ${
                        deltaCause === "customer_change"
                          ? "border-aqua-700 bg-aqua-100/80 ring-2 ring-aqua-600/20"
                          : "border-amber-200 bg-white hover:border-aqua-400"
                      }`}
                    >
                      <div className="text-xs font-extrabold text-aqua-950">
                        Yêu cầu khách
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        Tính phí phần thêm qua Đơn 2 / đơn bù
                      </p>
                    </button>
                  </div>

                  {deltaCause === "designer_oversight" && (
                    <input
                      type="text"
                      value={leadAuditNote}
                      onChange={(e) => setLeadAuditNote(e.target.value)}
                      placeholder="Ghi chú đối soát (tùy chọn)..."
                      className="w-full rounded-xl border border-aqua-line bg-white px-3 py-2 text-xs focus:border-aqua-600 focus:outline-none"
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Decision */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDecisionMode("approve");
                setError(null);
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                decisionMode === "approve"
                  ? "bg-aqua-300 text-aqua-950"
                  : "border border-aqua-line bg-white text-aqua-800 hover:bg-aqua-50"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Duyệt đạt
            </button>

            <button
              type="button"
              onClick={() => {
                setDecisionMode("reject");
                setError(null);
              }}
              className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                decisionMode === "reject"
                  ? "bg-red-600 text-white"
                  : "border border-red-200 bg-white text-red-700 hover:bg-red-50"
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Từ chối trả về
            </button>
          </div>

          {decisionMode === "reject" ? (
            <textarea
              rows={2}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={`Lý do trả về cho ${assignedName} (giữ nguyên slot)...`}
              className="w-full rounded-xl border border-red-200 bg-red-50/30 p-3 text-xs text-aqua-950 focus:border-red-400 focus:outline-none"
            />
          ) : (
            <p className="text-[11px] text-[var(--text-muted)]">
              {job.jobType === "initial_design"
                ? `Đóng job, nhả 1 slot cho ${assignedName} · Chuyển Đơn 1 chờ tất toán ${formatVnd(job.designFeeTotalVnd - job.depositPaidVnd)}.`
                : `Đóng job, nhả 1 slot cho ${assignedName} · Mở khóa gửi bản mới miễn phí cho khách.`}
            </p>
          )}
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
            Đóng
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className={`cursor-pointer rounded-xl px-5 py-2 text-xs font-extrabold text-white transition ${
              decisionMode === "approve"
                ? "bg-aqua-800 hover:bg-aqua-950"
                : "bg-red-600 hover:bg-red-700"
            }`}
          >
            {decisionMode === "approve" ? "Xác nhận duyệt" : "Xác nhận từ chối"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
