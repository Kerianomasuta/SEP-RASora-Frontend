/**
 * [API / Mock Data] Dữ liệu giả lập cho luồng Lead Designer (Mainflow v3)
 * Mục đích: Cung cấp danh sách Designer, các job chờ phân công/chờ duyệt/đang thực hiện, BOM trước-sau và nhật ký trách nhiệm mẫu để demo UI.
 */

import type {
  BomLineItem,
  DesignerLiabilityLog,
  DesignerMember,
  LeadDesignJob,
  LeadNotificationItem,
} from "../types";

export const INITIAL_LEAD_SESSION = {
  id: "LD-01",
  name: "Nguyễn Thành Vinh",
  email: "lead.designer@rasora.vn",
  title: "Lead Designer",
};

export const INITIAL_DESIGNERS: DesignerMember[] = [
  {
    id: "DS-01",
    name: "Nguyễn Văn Toàn",
    email: "toan.designer@rasora.vn",
    specialty: "Thủy lực, bố trí 3D & trại quy mô 50–90 m³",
    maxSlots: 3,
    completedJobs: 18,
    firstPassRatePct: 92,
    oversightIncidents: 0,
  },
  {
    id: "DS-02",
    name: "Trần Minh Khoa",
    email: "khoa.designer@rasora.vn",
    specialty: "Lọc trống (Drum Filter) & tách cặn mật độ cao",
    maxSlots: 3,
    completedJobs: 14,
    firstPassRatePct: 79,
    oversightIncidents: 2,
  },
  {
    id: "DS-03",
    name: "Lê Hoàng Phúc",
    email: "phuc.designer@rasora.vn",
    specialty: "Biofilter, cân bằng TAN-N & cấp oxy DO",
    maxSlots: 3,
    completedJobs: 11,
    firstPassRatePct: 88,
    oversightIncidents: 1,
  },
  {
    id: "DS-04",
    name: "Phạm Thảo Nhi",
    email: "nhi.designer@rasora.vn",
    specialty: "Hệ RAS nước ngọt 10–30 m³ & tối ưu mặt bằng hẹp",
    maxSlots: 3,
    completedJobs: 7,
    firstPassRatePct: 95,
    oversightIncidents: 0,
  },
];

const BOM_BASE_MEDIUM: BomLineItem[] = [
  { sku: "TNK-R20", name: "Bể tròn composite 20 m³", category: "Bể nuôi", unitPriceVnd: 24_500_000, qty: 2 },
  { sku: "DRM-30", name: "Drum Filter 30 m³/h inox 316", category: "Lọc cơ học", unitPriceVnd: 28_000_000, qty: 1 },
  { sku: "BIO-MBBR", name: "Bể lọc vi sinh MBBR + giá thể K1", category: "Lọc sinh học", unitPriceVnd: 21_500_000, qty: 1 },
  { sku: "DEG-01", name: "Tháp khử khí CO₂ 1.8m", category: "Khử khí", unitPriceVnd: 9_800_000, qty: 1 },
  { sku: "PMP-750", name: "Bơm tuần hoàn lưu lượng 750W", category: "Bơm nước", unitPriceVnd: 3_400_000, qty: 2 },
  { sku: "OXY-C1", name: "Côn hòa tan Oxy + máy sục khí", category: "Cấp Oxy", unitPriceVnd: 11_200_000, qty: 1 },
  { sku: "UV-110", name: "Buồng khử trùng UV 110W", category: "Khử trùng", unitPriceVnd: 6_500_000, qty: 1 },
];

const BOM_WARRANTY_ADDED: BomLineItem[] = [
  ...BOM_BASE_MEDIUM.map((item) =>
    item.sku === "PMP-750" ? { ...item, qty: 3 } : item,
  ),
  {
    sku: "SNS-LVL",
    name: "Cảm biến mực nước & van chống tràn tự động",
    category: "An toàn thủy lực",
    unitPriceVnd: 1_250_000,
    qty: 1,
  },
];

const BOM_SMALL_FARM: BomLineItem[] = [
  { sku: "TNK-R10", name: "Bể tròn composite 10 m³", category: "Bể nuôi", unitPriceVnd: 13_200_000, qty: 2 },
  { sku: "STL-01", name: "Bể lắng cặn ly tâm", category: "Lọc cơ học", unitPriceVnd: 8_600_000, qty: 1 },
  { sku: "BIO-S1", name: "Bể lọc sinh học 3 m³", category: "Lọc sinh học", unitPriceVnd: 12_400_000, qty: 1 },
  { sku: "PMP-450", name: "Bơm tuần hoàn 450W", category: "Bơm nước", unitPriceVnd: 2_350_000, qty: 2 },
  { sku: "AIR-120", name: "Máy thổi khí 120W", category: "Cấp Oxy", unitPriceVnd: 3_100_000, qty: 1 },
];

export const INITIAL_LEAD_JOBS: LeadDesignJob[] = [
  // =========================================================================
  // 1. UNASSIGNED QUEUE (3 jobs covering initial_design, warranty_revision, paid_revision)
  // =========================================================================
  {
    id: "JOB-104",
    requestCode: "REQ-2026-041",
    jobType: "initial_design",
    status: "unassigned",
    customerName: "Trang trại Cá Chẽm Cần Giờ",
    farmLocation: "Cần Giờ, TP.HCM",
    fishSpecies: "Cá chẽm nước ngọt hóa",
    landAreaM2: 140,
    targetBiomassKg: 1_650,
    createdAt: "16/12/2026 08:20",
    updatedAt: "16/12/2026 08:25",
    baseVersionTag: "v1 (AI gốc – chỉ đọc)",
    currentVersionTag: "v1",
    draftHistory: ["v1"],
    designFeeTotalVnd: 3_200_000,
    depositPaidVnd: 100_000,
    order1Status: "deposit_paid",
    order2Purchased: false,
    assignedDesignerId: null,
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_BASE_MEDIUM,
    rejectionHistory: [],
  },
  {
    id: "JOB-105",
    requestCode: "REQ-2026-029",
    jobType: "warranty_revision",
    status: "unassigned",
    customerName: "HTX Cá Rô Phi Đồng Tháp",
    farmLocation: "Cao Lãnh, Đồng Tháp",
    fishSpecies: "Cá rô phi đơn tính",
    landAreaM2: 95,
    targetBiomassKg: 1_100,
    createdAt: "16/12/2026 09:05",
    updatedAt: "16/12/2026 09:05",
    baseVersionTag: "v3 (Final đã bàn giao)",
    currentVersionTag: "v3",
    draftHistory: ["v1", "v2", "v3"],
    designFeeTotalVnd: 2_600_000,
    depositPaidVnd: 100_000,
    order1Status: "paid",
    order2Purchased: false,
    warrantyUsed: 2,
    warrantyLimit: 3,
    warrantyExpiresAt: "03/01/2027 (còn 18 ngày)",
    customerFeedback:
      "Cạnh tây khu nhà xưởng thực tế hẹp hơn bản vẽ 0,8 m do có cột bê tông. Nhờ xoay lại vị trí cụm Drum Filter và kiểm tra lại độ dốc ống tự chảy từ bể B2.",
    responsibleDesignerId: "DS-02", // Đang đầy 3/3 slot -> demo cảnh báo phân cho Ds mới!
    assignedDesignerId: null,
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_BASE_MEDIUM,
    rejectionHistory: [],
  },
  {
    id: "JOB-106",
    requestCode: "REQ-2026-012",
    jobType: "paid_revision",
    status: "unassigned",
    customerName: "Trại Lươn Không Bùn Long An",
    farmLocation: "Đức Hòa, Long An",
    fishSpecies: "Lươn đồng thương phẩm",
    landAreaM2: 80,
    targetBiomassKg: 720,
    createdAt: "16/12/2026 09:40",
    updatedAt: "16/12/2026 09:40",
    baseVersionTag: "v6 (Hết 3/3 lượt bảo hành)",
    currentVersionTag: "v6",
    draftHistory: ["v1", "v2", "v3", "v4", "v5", "v6"],
    designFeeTotalVnd: 2_100_000,
    depositPaidVnd: 100_000,
    order1Status: "paid",
    order2Purchased: true,
    revisionFeePaidVnd: 650_000,
    warrantyUsed: 3,
    warrantyLimit: 3,
    warrantyExpiresAt: "Đã hết hạn mức bảo hành (3/3)",
    customerFeedback:
      "Khách đã thanh toán phí thiết kế lại phát sinh (revision_fee = 650.000 VNĐ) để mở rộng thêm 1 bể ương 10 m³ nối vào hệ lọc hiện có.",
    responsibleDesignerId: "DS-03",
    assignedDesignerId: null,
    previousBom: BOM_SMALL_FARM,
    currentBom: BOM_SMALL_FARM,
    rejectionHistory: [],
  },

  // =========================================================================
  // 2. PENDING LD REVIEW GATE (3 jobs — AI QA passed, waiting LD approve/reject)
  // =========================================================================
  {
    id: "JOB-101",
    requestCode: "REQ-2026-024",
    jobType: "warranty_revision",
    status: "pending_ld_review",
    customerName: "Trang trại Cá Điêu Hồng Bến Tre",
    farmLocation: "Châu Thành, Bến Tre",
    fishSpecies: "Cá điêu hồng",
    landAreaM2: 115,
    targetBiomassKg: 1_450,
    createdAt: "14/12/2026 14:15",
    updatedAt: "16/12/2026 08:50",
    baseVersionTag: "v3",
    currentVersionTag: "v5",
    draftHistory: ["v1", "v2", "v3", "v4", "v5"],
    designFeeTotalVnd: 2_900_000,
    depositPaidVnd: 100_000,
    order1Status: "paid",
    order2Purchased: true, // ĐÃ MUA ĐƠN 2 + CÓ LINH KIỆN THÊM MỚI -> kích hoạt đối chiếu delta & đơn bổ sung!
    warrantyUsed: 1,
    warrantyLimit: 3,
    warrantyExpiresAt: "08/01/2027 (còn 23 ngày)",
    customerFeedback:
      "Khi chạy thử thực tế ở lưu lượng đỉnh, bồn bơm bị hút hụt nước khi bơm chính bật tối đa và thiếu dự phòng chống tràn khi cúp điện.",
    responsibleDesignerId: "DS-02", // Tác giả bản lỗi là Trần Minh Khoa
    assignedDesignerId: "DS-03", // Lê Hoàng Phúc sửa (đang chiếm 1/3 slot của DS-03)
    solutionSummary:
      "Bổ sung 1 bơm tuần hoàn 750W chạy luân phiên giảm sụt áp cục bộ và lắp thêm cảm biến mực nước + van chống tràn tại bồn bơm sump. Đã mô phỏng lại toàn bộ 6 kịch bản sự cố, đảm bảo không cạn sump và không tràn bể khi mất điện.",
    aiQa: {
      passed: true,
      checkedAt: "16/12/2026 08:42",
      blockingCount: 0,
      warningCount: 1,
      designerJustification:
        "Cảnh báo công suất dự phòng tăng +0.35 kW do bổ sung bơm luân phiên — nằm trong giới hạn tủ điện 1 pha của trang trại.",
      metrics: {
        volumeM3: 40,
        biomassKg: 1_450,
        doMgL: 6.8,
        tanMgL: 0.34,
        headLossM: 2.15,
        powerKw: 2.75,
      },
      scenarios: [
        { scenario: "Bình thường", status: "passed", note: "DO 6.8 mg/L, TAN-N 0.34 mg/L ổn định." },
        { scenario: "Tắt bơm", status: "passed", note: "Mực nước cân bằng an toàn, không tràn sump." },
        { scenario: "Tắt sục khí", status: "passed", note: "DO giữ > 5.1 mg/L trong 45 phút." },
        { scenario: "Mất điện", status: "passed", note: "Van chống tràn ngắt hồi ngược kịp thời." },
        { scenario: "Dừng lọc trống", status: "warning", note: "TSS tăng nhẹ sau 2 giờ — đã giải trình vệ sinh định kỳ." },
        { scenario: "Suy giảm vi sinh", status: "passed", note: "Giá thể K1 đủ dự phòng 28% tải TAN-N." },
      ],
    },
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_WARRANTY_ADDED,
    rejectionHistory: [],
  },
  {
    id: "JOB-099",
    requestCode: "REQ-2026-038",
    jobType: "initial_design",
    status: "pending_ld_review",
    customerName: "Nông trại Thủy sản Sông Hậu",
    farmLocation: "Ô Môn, Cần Thơ",
    fishSpecies: "Cá lóc bông",
    landAreaM2: 130,
    targetBiomassKg: 1_550,
    createdAt: "13/12/2026 10:00",
    updatedAt: "16/12/2026 08:10",
    baseVersionTag: "v1",
    currentVersionTag: "v4",
    draftHistory: ["v1", "v2", "v3", "v4"],
    designFeeTotalVnd: 2_800_000,
    depositPaidVnd: 100_000,
    order1Status: "deposit_paid", // Duyệt đạt -> khóa bản vẽ, chuyển Đơn 1 chờ tất toán 2.700.000 VNĐ
    order2Purchased: false,
    assignedDesignerId: "DS-01", // Chiếm 1 slot của DS-01
    solutionSummary:
      "Bố trí 2 bể tròn 20 m³ gom cặn tâm đáy dẫn tự chảy về Drum Filter 30 m³/h, nối tiếp Biofilter MBBR và tháp khử khí CO₂. Tối ưu chênh cao độ +0.45 m giúp tiết kiệm 14% công suất bơm so với bản gốc v1.",
    aiQa: {
      passed: true,
      checkedAt: "16/12/2026 08:02",
      blockingCount: 0,
      warningCount: 0,
      metrics: {
        volumeM3: 40,
        biomassKg: 1_550,
        doMgL: 7.1,
        tanMgL: 0.29,
        headLossM: 1.85,
        powerKw: 2.38,
      },
      scenarios: [
        { scenario: "Bình thường", status: "passed", note: "Tất cả thông số nước đạt chuẩn tối ưu." },
        { scenario: "Tắt bơm", status: "passed", note: "Sump chứa đủ toàn bộ lượng nước hồi." },
        { scenario: "Tắt sục khí", status: "passed", note: "Côn oxy duy trì DO > 5.4 mg/L." },
        { scenario: "Mất điện", status: "passed", note: "Không phát hiện dòng ngược hoặc tràn bể." },
        { scenario: "Dừng lọc trống", status: "passed", note: "Đường bypass an toàn hoạt động đúng thiết kế." },
        { scenario: "Suy giảm vi sinh", status: "passed", note: "Đệm sinh học dư tải 32%." },
      ],
    },
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_BASE_MEDIUM,
    rejectionHistory: [],
  },
  {
    id: "JOB-102",
    requestCode: "REQ-2026-031",
    jobType: "warranty_revision",
    status: "pending_ld_review",
    customerName: "Cơ sở Nuôi Cá Tầm Đà Lạt",
    farmLocation: "Lạc Dương, Lâm Đồng",
    fishSpecies: "Cá tầm Nga",
    landAreaM2: 75,
    targetBiomassKg: 620,
    createdAt: "14/12/2026 16:30",
    updatedAt: "16/12/2026 09:15",
    baseVersionTag: "v2",
    currentVersionTag: "v4",
    draftHistory: ["v1", "v2", "v3", "v4"],
    designFeeTotalVnd: 2_400_000,
    depositPaidVnd: 100_000,
    order1Status: "paid",
    order2Purchased: false, // Chưa mua Đơn 2 + không thêm linh kiện mới
    warrantyUsed: 1,
    warrantyLimit: 3,
    warrantyExpiresAt: "11/01/2027 (còn 26 ngày)",
    customerFeedback:
      "Muốn xoay hướng cửa bảo trì bể lắng về lối đi chính để dễ xả cặn mà không thay đổi số lượng thiết bị.",
    responsibleDesignerId: "DS-01",
    assignedDesignerId: "DS-01", // Chiếm slot thứ 2 của DS-01 (tổng DS-01 = 2/3)
    solutionSummary:
      "Đã xoay cụm bể lắng 90° hướng ra hành lang bảo trì, cân chỉnh lại tuyến ống xả đáy mà không làm tăng tổn thất cột áp và không phát sinh thêm linh kiện nào.",
    aiQa: {
      passed: true,
      checkedAt: "16/12/2026 09:10",
      blockingCount: 0,
      warningCount: 0,
      metrics: {
        volumeM3: 20,
        biomassKg: 620,
        doMgL: 7.4,
        tanMgL: 0.25,
        headLossM: 1.42,
        powerKw: 1.65,
      },
      scenarios: [
        { scenario: "Bình thường", status: "passed", note: "Đạt chuẩn nhiệt độ & oxy hòa tan cao." },
        { scenario: "Tắt bơm", status: "passed", note: "An toàn mực nước sump." },
        { scenario: "Tắt sục khí", status: "passed", note: "DO ổn định trên ngưỡng 5.5 mg/L." },
        { scenario: "Mất điện", status: "passed", note: "Không tràn, không tụt áp ngược." },
        { scenario: "Dừng lọc trống", status: "passed", note: "Bể lắng xử lý sơ cấp tốt." },
        { scenario: "Suy giảm vi sinh", status: "passed", note: "TAN-N nằm trong ngưỡng an toàn." },
      ],
    },
    previousBom: BOM_SMALL_FARM,
    currentBom: BOM_SMALL_FARM,
    rejectionHistory: [],
  },

  // =========================================================================
  // 3. ACTIVE IN-PROGRESS / BRANCH A / BRANCH B JOBS (accounting for DS-02 = 3/3 full!)
  // =========================================================================
  {
    id: "JOB-095",
    requestCode: "REQ-2026-033",
    jobType: "initial_design",
    status: "in_progress",
    customerName: "Trại Cá Trắm Giòn Hải Dương",
    farmLocation: "Tứ Kỳ, Hải Dương",
    fishSpecies: "Cá trắm giòn",
    landAreaM2: 180,
    targetBiomassKg: 2_100,
    createdAt: "12/12/2026 11:00",
    updatedAt: "15/12/2026 17:40",
    baseVersionTag: "v1",
    currentVersionTag: "v3 (Nháp)",
    draftHistory: ["v1", "v2", "v3"],
    designFeeTotalVnd: 3_900_000,
    depositPaidVnd: 100_000,
    order1Status: "deposit_paid",
    order2Purchased: false,
    assignedDesignerId: "DS-02", // Slot 1/3 của DS-02
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_BASE_MEDIUM,
    rejectionHistory: [],
  },
  {
    id: "JOB-096",
    requestCode: "REQ-2026-035",
    jobType: "initial_design",
    status: "ai_failed", // Nhánh A: AI QA không đạt -> giữ nguyên job & slot
    customerName: "Trại Tôm Càng Xanh Trà Vinh",
    farmLocation: "Càng Long, Trà Vinh",
    fishSpecies: "Tôm càng xanh",
    landAreaM2: 150,
    targetBiomassKg: 950,
    createdAt: "13/12/2026 15:20",
    updatedAt: "16/12/2026 07:30",
    baseVersionTag: "v1",
    currentVersionTag: "v2 (AI báo lỗi – Nhánh A)",
    draftHistory: ["v1", "v2"],
    designFeeTotalVnd: 3_400_000,
    depositPaidVnd: 100_000,
    order1Status: "deposit_paid",
    order2Purchased: false,
    assignedDesignerId: "DS-02", // Slot 2/3 của DS-02
    previousBom: BOM_BASE_MEDIUM,
    currentBom: BOM_BASE_MEDIUM,
    rejectionHistory: [],
  },
  {
    id: "JOB-097",
    requestCode: "REQ-2026-036",
    jobType: "warranty_revision",
    status: "ld_rejected", // Nhánh B: LD đã từ chối trả về đúng DS-02, giữ slot!
    customerName: "Hộ nuôi Cá Bống Tượng An Giang",
    farmLocation: "Châu Phú, An Giang",
    fishSpecies: "Cá bống tượng",
    landAreaM2: 100,
    targetBiomassKg: 820,
    createdAt: "13/12/2026 16:45",
    updatedAt: "15/12/2026 19:10",
    baseVersionTag: "v3",
    currentVersionTag: "v4 (LD trả về – Nhánh B)",
    draftHistory: ["v1", "v2", "v3", "v4"],
    designFeeTotalVnd: 2_700_000,
    depositPaidVnd: 100_000,
    order1Status: "paid",
    order2Purchased: false,
    warrantyUsed: 1,
    warrantyLimit: 3,
    warrantyExpiresAt: "06/01/2027 (còn 21 ngày)",
    responsibleDesignerId: "DS-02",
    assignedDesignerId: "DS-02", // Slot 3/3 của DS-02 -> ĐẦY 3/3!
    previousBom: BOM_SMALL_FARM,
    currentBom: BOM_SMALL_FARM,
    rejectionHistory: [
      {
        versionTag: "v4",
        reason:
          "Độ dốc ống thoát đáy bể B1 mới đặt 0.5% chưa đủ gom phân khi giảm lưu lượng ban đêm; nâng độ dốc tối thiểu lên 1.5% và chạy lại AI QA.",
        rejectedAt: "15/12/2026 19:10",
      },
    ],
  },
];

export const INITIAL_LIABILITY_LOGS: DesignerLiabilityLog[] = [
  {
    id: "LIAB-2026-004",
    jobId: "JOB-088",
    requestCode: "REQ-2026-019",
    customerName: "Trại Cá Lăng Nha Trang",
    responsibleDesignerId: "DS-02",
    responsibleDesignerName: "Trần Minh Khoa",
    repairedByDesignerName: "Nguyễn Văn Toàn",
    versionTransition: "v3 → v5",
    addedItems: [
      {
        sku: "AIR-200",
        name: "Máy thổi khí dự phòng 200W",
        category: "Cấp Oxy",
        oldQty: 1,
        newQty: 2,
        deltaQty: 1,
        unitPriceVnd: 3_800_000,
        deltaCostVnd: 3_800_000,
      },
    ],
    extraHardwareCostVnd: 3_800_000,
    isWarrantySubsidized: true,
    customerChargeVnd: 0,
    supplementOrderCode: "SUP-2026-019",
    leadNote:
      "Tác giả bản v3 tính thiếu hệ số dự phòng oxy giờ cao điểm sau cho ăn. Miễn phí hoàn toàn phần cứng bổ sung cho khách theo chính sách bảo hành.",
    loggedAt: "10/12/2026 15:40",
    settlementStatus: "acknowledged",
  },
  {
    id: "LIAB-2026-003",
    jobId: "JOB-081",
    requestCode: "REQ-2026-014",
    customerName: "Trang trại Cá Chình Phú Yên",
    responsibleDesignerId: "DS-03",
    responsibleDesignerName: "Lê Hoàng Phúc",
    repairedByDesignerName: "Lê Hoàng Phúc",
    versionTransition: "v2 → v4",
    addedItems: [
      {
        sku: "VLV-NR75",
        name: "Van một chiều PVC D75 chống chảy ngược",
        category: "Đường ống & Van",
        oldQty: 0,
        newQty: 2,
        deltaQty: 2,
        unitPriceVnd: 420_000,
        deltaCostVnd: 840_000,
      },
    ],
    extraHardwareCostVnd: 840_000,
    isWarrantySubsidized: true,
    customerChargeVnd: 0,
    supplementOrderCode: "SUP-2026-014",
    leadNote:
      "Bổ sung van một chiều khắc phục cảnh báo dòng ngược khi mất điện đột ngột. Đã đối soát nội bộ xong.",
    loggedAt: "04/12/2026 11:20",
    settlementStatus: "settled",
  },
];

export const INITIAL_LEAD_NOTIFICATIONS: LeadNotificationItem[] = [
  {
    id: "LN-1",
    time: "5 phút trước",
    tag: "Cổng duyệt LD",
    message:
      "Lê Hoàng Phúc vừa nộp JOB-101 (v5 – bảo hành) vượt qua AI QA. Hệ thống phát hiện +2 linh kiện mới cần LD đối chiếu nguyên nhân.",
    unread: true,
  },
  {
    id: "LN-2",
    time: "22 phút trước",
    tag: "Job Unassigned",
    message:
      "REQ-2026-012 đã thanh toán phí revision_fee (650.000 VNĐ) và tạo JOB-106 (paid_revision) chờ phân việc.",
    unread: true,
  },
  {
    id: "LN-3",
    time: "1 giờ trước",
    tag: "Đặt cọc thành công",
    message:
      "Trang trại Cá Chẽm Cần Giờ đã đóng cọc 100.000 VNĐ (Đơn 1 = deposit_paid). AI đã tạo bản gốc v1 và đẩy JOB-104 lên bảng việc.",
    unread: false,
  },
];
