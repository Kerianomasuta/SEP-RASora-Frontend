/**
 * [Utility / Helper] Hàm tính toán thuần cho feature Lead Designer
 * Mục đích: Đếm slot đang hoạt động của Designer, kiểm tra điều kiện giao việc, tính delta linh kiện (BOM) và định dạng tiền tệ VNĐ.
 */

import type {
  BomDeltaItem,
  BomLineItem,
  DesignerMember,
  LeadDesignJob,
  LeadJobStatus,
} from "../types";

export const MAX_ACTIVE_JOBS_PER_DESIGNER = 3;

export const ACTIVE_SLOT_STATUSES: ReadonlySet<LeadJobStatus> = new Set([
  "in_progress",
  "ai_failed",
  "ld_rejected",
  "pending_ld_review",
]);

/** Định dạng tiền tệ VNĐ gọn rõ */
export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")} VNĐ`;
}

/** Đếm số job đang chiếm slot của 1 Designer (bao gồm cả job đang chờ LD duyệt và bị trả về Nhánh A/B) */
export function countDesignerActiveSlots(
  designerId: string,
  jobs: LeadDesignJob[],
): number {
  return jobs.filter(
    (job) =>
      job.assignedDesignerId === designerId &&
      ACTIVE_SLOT_STATUSES.has(job.status),
  ).length;
}

/** Kiểm tra Designer còn trống slot theo luật < 3 job hoạt động */
export function canAssignToDesigner(
  designer: DesignerMember,
  jobs: LeadDesignJob[],
): boolean {
  return countDesignerActiveSlots(designer.id, jobs) < designer.maxSlots;
}

/**
 * Tự động so sánh danh mục linh kiện bản mới với bản cũ tại cổng LD.
 * Trả về các linh kiện thêm mới hoặc tăng số lượng (delta > 0).
 */
export function computeAddedComponentDelta(
  previousBom: BomLineItem[],
  currentBom: BomLineItem[],
): BomDeltaItem[] {
  const prevMap = new Map<string, BomLineItem>();
  for (const item of previousBom) {
    prevMap.set(item.sku, item);
  }

  const deltas: BomDeltaItem[] = [];
  for (const curr of currentBom) {
    const prev = prevMap.get(curr.sku);
    const oldQty = prev?.qty ?? 0;
    const deltaQty = curr.qty - oldQty;
    if (deltaQty > 0) {
      deltas.push({
        sku: curr.sku,
        name: curr.name,
        category: curr.category,
        oldQty,
        newQty: curr.qty,
        deltaQty,
        unitPriceVnd: curr.unitPriceVnd,
        deltaCostVnd: deltaQty * curr.unitPriceVnd,
      });
    }
  }
  return deltas;
}

export function sumDeltaCost(deltas: BomDeltaItem[]): number {
  return deltas.reduce((total, item) => total + item.deltaCostVnd, 0);
}

export function sumBomCost(items: BomLineItem[]): number {
  return items.reduce((total, item) => total + item.qty * item.unitPriceVnd, 0);
}

/** Kiểm tra job có bắt buộc phải phân loại nguyên nhân (designer_oversight / customer_change) tại cổng LD hay không */
export function requiresDeltaAudit(job: LeadDesignJob): boolean {
  if (job.jobType !== "warranty_revision") return false;
  return computeAddedComponentDelta(job.previousBom, job.currentBom).length > 0;
}

export function getDesignerName(
  designers: DesignerMember[],
  designerId?: string | null,
): string {
  if (!designerId) return "Chưa phân công";
  return designers.find((d) => d.id === designerId)?.name ?? designerId;
}
