/**
 * [Types / DTO] Kiểu dữ liệu nghiệp vụ cho feature Lead Designer
 * Mục đích: Khai báo interface/type cho Job thiết kế, Designer, BOM delta, kết quả AI QA, nhật ký trách nhiệm và thông báo của Lead Designer.
 */

export type LeadJobType =
  | "initial_design"
  | "warranty_revision"
  | "paid_revision";

export type LeadJobStatus =
  | "unassigned"
  | "in_progress"
  | "ai_failed"
  | "ld_rejected"
  | "pending_ld_review"
  | "completed";

export type ComponentDeltaCause = "designer_oversight" | "customer_change";

export type LiabilitySettlementStatus =
  | "pending_finance"
  | "acknowledged"
  | "settled";

export interface DesignerMember {
  id: string;
  name: string;
  email: string;
  specialty: string;
  maxSlots: number;
  completedJobs: number;
  firstPassRatePct: number;
  oversightIncidents: number;
}

export interface BomLineItem {
  sku: string;
  name: string;
  category: string;
  unitPriceVnd: number;
  qty: number;
}

export interface BomDeltaItem {
  sku: string;
  name: string;
  category: string;
  oldQty: number;
  newQty: number;
  deltaQty: number;
  unitPriceVnd: number;
  deltaCostVnd: number;
}

export interface AiQaScenarioCheck {
  scenario:
    | "Bình thường"
    | "Tắt bơm"
    | "Tắt sục khí"
    | "Mất điện"
    | "Dừng lọc trống"
    | "Suy giảm vi sinh";
  status: "passed" | "warning";
  note: string;
}

export interface AiQaSummary {
  passed: boolean;
  checkedAt: string;
  blockingCount: number;
  warningCount: number;
  designerJustification?: string;
  metrics: {
    volumeM3: number;
    biomassKg: number;
    doMgL: number;
    tanMgL: number;
    headLossM: number;
    powerKw: number;
  };
  scenarios: AiQaScenarioCheck[];
}

export interface LeadDesignJob {
  id: string;
  requestCode: string;
  jobType: LeadJobType;
  status: LeadJobStatus;
  customerName: string;
  farmLocation: string;
  fishSpecies: string;
  landAreaM2: number;
  targetBiomassKg: number;
  createdAt: string;
  updatedAt: string;

  /** Bản vẽ hiện tại đang gắn với job */
  baseVersionTag: string;
  currentVersionTag: string;
  draftHistory: string[];

  /** Thông tin tài chính Đơn 1 & Đơn 2 theo Mainflow v3 */
  designFeeTotalVnd: number;
  depositPaidVnd: number;
  order1Status:
    | "deposit_paid"
    | "awaiting_balance_payment"
    | "paid"
    | "dropout_grace_period";
  order2Purchased: boolean;
  revisionFeePaidVnd?: number;

  /** Bảo hành & Feedback (Nhánh 2) */
  warrantyUsed?: number;
  warrantyLimit?: number;
  warrantyExpiresAt?: string;
  customerFeedback?: string;
  responsibleDesignerId?: string;

  /** Phân công & Duyệt */
  assignedDesignerId: string | null;
  solutionSummary?: string;
  aiQa?: AiQaSummary;

  /** Danh mục linh kiện trước & sau chỉnh sửa để đối chiếu delta tại cổng LD */
  previousBom: BomLineItem[];
  currentBom: BomLineItem[];

  /** Lịch sử từ chối (Nhánh B) hoặc kết quả đã duyệt */
  rejectionHistory: {
    versionTag: string;
    reason: string;
    rejectedAt: string;
  }[];
  approvalResult?: {
    approvedAt: string;
    releaseOutcome: string;
    deltaCause?: ComponentDeltaCause;
    supplementOrderCode?: string;
  };
}

export interface DesignerLiabilityLog {
  id: string;
  jobId: string;
  requestCode: string;
  customerName: string;
  responsibleDesignerId: string;
  responsibleDesignerName: string;
  repairedByDesignerName: string;
  versionTransition: string;
  addedItems: BomDeltaItem[];
  extraHardwareCostVnd: number;
  isWarrantySubsidized: boolean;
  customerChargeVnd: number;
  supplementOrderCode: string | null;
  leadNote: string;
  loggedAt: string;
  settlementStatus: LiabilitySettlementStatus;
}

export interface LeadNotificationItem {
  id: string;
  time: string;
  tag: string;
  message: string;
  unread: boolean;
}
