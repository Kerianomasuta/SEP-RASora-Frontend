/**
 * [UI Component] Bộ nhãn trạng thái dùng trong feature Lead Designer
 * Mục đích: Cung cấp các badge màu gọn cho loại job (Thiết kế mới/Bảo hành/Sửa có phí), trạng thái xử lý và trạng thái đối soát trách nhiệm.
 */

import React from "react";
import type {
  LeadJobStatus,
  LeadJobType,
  LiabilitySettlementStatus,
} from "../types";

export function JobTypeBadge({ jobType }: { jobType: LeadJobType }) {
  if (jobType === "initial_design") {
    return (
      <span className="inline-flex items-center rounded-md bg-aqua-100 px-2 py-0.5 text-[11px] font-semibold text-aqua-800">
        Thiết kế mới
      </span>
    );
  }
  if (jobType === "warranty_revision") {
    return (
      <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
        Bảo hành
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-md bg-[#EFF7FC] px-2 py-0.5 text-[11px] font-semibold text-[#155682] ring-1 ring-inset ring-[#2E86C1]/25">
      Sửa có phí
    </span>
  );
}

export function JobStatusBadge({ status }: { status: LeadJobStatus }) {
  const styles: Record<LeadJobStatus, { label: string; cls: string }> = {
    unassigned: {
      label: "Chờ phân",
      cls: "bg-slate-100 text-slate-700",
    },
    in_progress: {
      label: "Đang làm",
      cls: "bg-aqua-100 text-aqua-800",
    },
    ai_failed: {
      label: "Lỗi AI",
      cls: "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200",
    },
    ld_rejected: {
      label: "LD trả về",
      cls: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200",
    },
    pending_ld_review: {
      label: "Chờ duyệt",
      cls: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    },
    completed: {
      label: "Hoàn tất",
      cls: "bg-aqua-950 text-aqua-100",
    },
  };

  const current = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${current.cls}`}
    >
      {current.label}
    </span>
  );
}

export function LiabilityStatusBadge({
  status,
}: {
  status: LiabilitySettlementStatus;
}) {
  const map: Record<LiabilitySettlementStatus, { label: string; cls: string }> = {
    pending_finance: {
      label: "Chờ đối soát",
      cls: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    },
    acknowledged: {
      label: "Đã xác nhận",
      cls: "bg-[#EFF7FC] text-[#155682] ring-1 ring-inset ring-[#2E86C1]/25",
    },
    settled: {
      label: "Đã xử lý",
      cls: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    },
  };
  const current = map[status];
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${current.cls}`}
    >
      {current.label}
    </span>
  );
}
