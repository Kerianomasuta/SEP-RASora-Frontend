"use client";

/**
 * [Custom Hook] Quản lý state và hành động nghiệp vụ Lead Designer
 * Mục đích: Xử lý phân việc (< 3 slot), duyệt bản vẽ kèm đối chiếu BOM delta, từ chối Nhánh B (giữ slot), ghi nhật ký trách nhiệm và cập nhật thông báo.
 */

import { useCallback, useMemo, useState } from "react";
import {
  INITIAL_DESIGNERS,
  INITIAL_LEAD_JOBS,
  INITIAL_LEAD_NOTIFICATIONS,
  INITIAL_LIABILITY_LOGS,
} from "../api/leadMockData";
import type {
  ComponentDeltaCause,
  DesignerLiabilityLog,
  DesignerMember,
  LeadDesignJob,
  LeadNotificationItem,
  LiabilitySettlementStatus,
} from "../types";
import {
  canAssignToDesigner,
  computeAddedComponentDelta,
  countDesignerActiveSlots,
  formatVnd,
  getDesignerName,
  requiresDeltaAudit,
  sumDeltaCost,
} from "../utils/leadHelpers";

export interface ApproveJobPayload {
  jobId: string;
  deltaCause?: ComponentDeltaCause;
  leadAuditNote?: string;
}

export interface RejectJobPayload {
  jobId: string;
  reason: string;
}

export interface ToastNotice {
  id: string;
  tone: "success" | "warning" | "error";
  text: string;
}

function formatNowTime(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function useLeadDesignerBoard() {
  const [designers, setDesigners] = useState<DesignerMember[]>(INITIAL_DESIGNERS);
  const [jobs, setJobs] = useState<LeadDesignJob[]>(INITIAL_LEAD_JOBS);
  const [liabilityLogs, setLiabilityLogs] = useState<DesignerLiabilityLog[]>(
    INITIAL_LIABILITY_LOGS,
  );
  const [notifications, setNotifications] = useState<LeadNotificationItem[]>(
    INITIAL_LEAD_NOTIFICATIONS,
  );
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const pushNotification = useCallback((tag: string, message: string) => {
    setNotifications((prev) => [
      {
        id: `LN-${Date.now()}`,
        time: "Vừa xong",
        tag,
        message,
        unread: true,
      },
      ...prev,
    ]);
  }, []);

  const showToast = useCallback((tone: ToastNotice["tone"], text: string) => {
    setToast({ id: `T-${Date.now()}`, tone, text });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  /**
   * Phân việc cho Designer đang giữ < 3 job hoạt động.
   * Hệ thống chiếm +1 slot và chuyển job sang in_progress.
   */
  const assignJob = useCallback(
    (jobId: string, designerId: string): { ok: boolean; error?: string } => {
      const targetJob = jobs.find((j) => j.id === jobId);
      const targetDesigner = designers.find((d) => d.id === designerId);
      if (!targetJob || targetJob.status !== "unassigned") {
        return { ok: false, error: "Job không còn ở trạng thái chờ phân công." };
      }
      if (!targetDesigner) {
        return { ok: false, error: "Không tìm thấy Designer được chọn." };
      }
      if (!canAssignToDesigner(targetDesigner, jobs)) {
        return {
          ok: false,
          error: `${targetDesigner.name} đã giữ tối đa ${targetDesigner.maxSlots}/${targetDesigner.maxSlots} job hoạt động.`,
        };
      }

      const now = formatNowTime();
      const nextSlotCount = countDesignerActiveSlots(designerId, jobs) + 1;

      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                assignedDesignerId: designerId,
                status: "in_progress",
                updatedAt: now,
              }
            : j,
        ),
      );

      const message = `Đã phân ${targetJob.id} (${targetJob.customerName}) cho ${targetDesigner.name} — chiếm 1 slot (${nextSlotCount}/${targetDesigner.maxSlots}).`;
      pushNotification("Phân công Job", message);
      showToast("success", message);
      return { ok: true };
    },
    [designers, jobs, pushNotification, showToast],
  );

  /**
   * Nhánh B: LD đánh giá không đạt -> ghi lý do từ chối và trả về ĐÚNG Designer đó,
   * giữ nguyên job cũ, KHÔNG nhả slot.
   */
  const rejectJob = useCallback(
    ({ jobId, reason }: RejectJobPayload): { ok: boolean; error?: string } => {
      const trimmed = reason.trim();
      if (trimmed.length < 10) {
        return {
          ok: false,
          error: "Vui lòng nhập lý do từ chối chi tiết (tối thiểu 10 ký tự) để Designer sửa đúng lỗi.",
        };
      }

      const targetJob = jobs.find((j) => j.id === jobId);
      if (!targetJob || targetJob.status !== "pending_ld_review") {
        return { ok: false, error: "Job không ở trạng thái chờ LD duyệt." };
      }

      const now = formatNowTime();
      const dsName = getDesignerName(designers, targetJob.assignedDesignerId);

      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: "ld_rejected",
                updatedAt: now,
                rejectionHistory: [
                  {
                    versionTag: j.currentVersionTag,
                    reason: trimmed,
                    rejectedAt: now,
                  },
                  ...j.rejectionHistory,
                ],
              }
            : j,
        ),
      );

      const message = `Nhánh B: Đã từ chối ${targetJob.id} (${targetJob.currentVersionTag}) và trả về ${dsName} (giữ nguyên slot để tạo bản mới sửa & chạy lại AI QA).`;
      pushNotification("Nhánh B – LD từ chối", message);
      showToast("warning", message);
      return { ok: true };
    },
    [designers, jobs, pushNotification, showToast],
  );

  /**
   * LD duyệt đạt:
   * - Đóng job (completed) & nhả 1 slot cho Designer.
   * - Nếu initial_design -> khóa bản vẽ, chuyển Đơn 1 chờ tất toán (total - 100.000đ).
   * - Nếu warranty_revision có linh kiện thêm mới -> bắt buộc phân loại designer_oversight / customer_change:
   *   + designer_oversight -> ghi designer_liability_logs trỏ về responsible_designer_id + tạo đơn bổ sung 0đ nếu đã mua Đơn 2.
   *   + Mở khóa gửi thẳng bản mới cho Customer không thu thêm tiền bản vẽ.
   */
  const approveJob = useCallback(
    ({
      jobId,
      deltaCause,
      leadAuditNote,
    }: ApproveJobPayload): { ok: boolean; error?: string } => {
      const targetJob = jobs.find((j) => j.id === jobId);
      if (!targetJob || targetJob.status !== "pending_ld_review") {
        return { ok: false, error: "Job không ở trạng thái chờ LD duyệt." };
      }

      const deltas = computeAddedComponentDelta(
        targetJob.previousBom,
        targetJob.currentBom,
      );
      const needsAudit = requiresDeltaAudit(targetJob);
      if (needsAudit && !deltaCause) {
        return {
          ok: false,
          error:
            "Bản bảo hành có linh kiện thêm mới/tăng số lượng — vui lòng xác nhận nguyên nhân (designer_oversight hoặc customer_change).",
        };
      }

      const now = formatNowTime();
      const assignedName = getDesignerName(
        designers,
        targetJob.assignedDesignerId,
      );
      const responsibleId =
        targetJob.responsibleDesignerId ?? targetJob.assignedDesignerId ?? "DS-01";
      const responsibleName = getDesignerName(designers, responsibleId);

      let releaseOutcome = "";
      let supplementOrderCode: string | undefined;

      if (targetJob.jobType === "initial_design") {
        const remaining = targetJob.designFeeTotalVnd - targetJob.depositPaidVnd;
        releaseOutcome = `Khóa bản vẽ (awaiting_balance_payment) — chuyển Đơn 1 sang chờ tất toán ${formatVnd(remaining)} và thông báo Customer.`;
      } else {
        if (!targetJob.order2Purchased) {
          releaseOutcome =
            "Mở khóa gửi thẳng bản vẽ mới cho Customer (không thu thêm phí bản vẽ) — cập nhật danh mục linh kiện mới cho đề xuất Đơn 2.";
        } else if (deltas.length > 0) {
          supplementOrderCode = `SUP-${targetJob.requestCode.slice(-3)}-${Date.now().toString().slice(-2)}`;
          if (deltaCause === "designer_oversight") {
            releaseOutcome = `Mở khóa gửi bản vẽ mới & tạo đơn bổ sung ${supplementOrderCode} (warranty_supplement_components, is_warranty_subsidized = true, line_total = 0 VNĐ).`;
          } else {
            releaseOutcome = `Mở khóa gửi bản vẽ mới & kiểm tra kho tạo đơn bổ sung ${supplementOrderCode} cho phần linh kiện thêm mới (${formatVnd(sumDeltaCost(deltas))}).`;
          }
        } else {
          releaseOutcome =
            "Mở khóa gửi thẳng bản vẽ mới cho Customer (không phát sinh thêm linh kiện mới, không thu thêm phí bản vẽ).";
        }
      }

      setJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: "completed",
                order1Status:
                  j.jobType === "initial_design"
                    ? "awaiting_balance_payment"
                    : j.order1Status,
                updatedAt: now,
                approvalResult: {
                  approvedAt: now,
                  releaseOutcome,
                  deltaCause,
                  supplementOrderCode,
                },
              }
            : j,
        ),
      );

      setDesigners((prev) =>
        prev.map((d) => {
          const isAssigned = d.id === targetJob.assignedDesignerId;
          const isResponsibleOversight =
            needsAudit &&
            deltaCause === "designer_oversight" &&
            d.id === responsibleId;
          if (!isAssigned && !isResponsibleOversight) return d;
          return {
            ...d,
            completedJobs: isAssigned ? d.completedJobs + 1 : d.completedJobs,
            oversightIncidents: isResponsibleOversight
              ? d.oversightIncidents + 1
              : d.oversightIncidents,
          };
        }),
      );

      if (needsAudit && deltaCause === "designer_oversight") {
        const extraCost = sumDeltaCost(deltas);
        const newLog: DesignerLiabilityLog = {
          id: `LIAB-2026-${String(liabilityLogs.length + 5).padStart(3, "0")}`,
          jobId: targetJob.id,
          requestCode: targetJob.requestCode,
          customerName: targetJob.customerName,
          responsibleDesignerId: responsibleId,
          responsibleDesignerName: responsibleName,
          repairedByDesignerName: assignedName,
          versionTransition: `${targetJob.baseVersionTag} → ${targetJob.currentVersionTag}`,
          addedItems: deltas,
          extraHardwareCostVnd: extraCost,
          isWarrantySubsidized: targetJob.order2Purchased,
          customerChargeVnd: 0,
          supplementOrderCode: supplementOrderCode ?? null,
          leadNote:
            leadAuditNote?.trim() ||
            "LD xác nhận nguyên nhân designer_oversight tại cổng đối chiếu linh kiện — giữ nguyên phí thiết kế và ghi nhận chi phí phát sinh nội bộ.",
          loggedAt: now,
          settlementStatus: "pending_finance",
        };
        setLiabilityLogs((prev) => [newLog, ...prev]);
      }

      const toastMsg = `Đã duyệt ${targetJob.id} (${assignedName} được nhả 1 slot). ${releaseOutcome}`;
      pushNotification("LD duyệt đạt", toastMsg);
      showToast("success", toastMsg);
      return { ok: true };
    },
    [designers, jobs, liabilityLogs.length, pushNotification, showToast],
  );

  const updateLiabilityStatus = useCallback(
    (logId: string, nextStatus: LiabilitySettlementStatus) => {
      setLiabilityLogs((prev) =>
        prev.map((item) =>
          item.id === logId ? { ...item, settlementStatus: nextStatus } : item,
        ),
      );
      showToast(
        "success",
        `Đã cập nhật trạng thái xử lý tài chính của bản ghi ${logId}.`,
      );
    },
    [showToast],
  );

  const unassignedJobs = useMemo(
    () => jobs.filter((j) => j.status === "unassigned"),
    [jobs],
  );

  const pendingReviewJobs = useMemo(
    () => jobs.filter((j) => j.status === "pending_ld_review"),
    [jobs],
  );

  const completedJobs = useMemo(
    () => jobs.filter((j) => j.status === "completed"),
    [jobs],
  );

  const activeSlotsSummary = useMemo(() => {
    const used = designers.reduce(
      (sum, d) => sum + countDesignerActiveSlots(d.id, jobs),
      0,
    );
    const total = designers.reduce((sum, d) => sum + d.maxSlots, 0);
    const availableDesigners = designers.filter((d) =>
      canAssignToDesigner(d, jobs),
    ).length;
    return { used, total, availableDesigners };
  }, [designers, jobs]);

  return {
    designers,
    jobs,
    unassignedJobs,
    pendingReviewJobs,
    completedJobs,
    liabilityLogs,
    notifications,
    activeSlotsSummary,
    toast,
    dismissToast,
    markNotificationsRead,
    assignJob,
    rejectJob,
    approveJob,
    updateLiabilityStatus,
  };
}
