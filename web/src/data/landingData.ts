/**
 * [API / Mock Data] Dữ liệu cấu hình & nội dung tĩnh trang Landing
 * Mục đích: Chứa cấu hình video hero, danh sách 6 công đoạn RAS, tiêu chí chi phí, preset quy mô bể và hàm tính chi phí điện minh họa.
 */

export type RasStageId =
  | "fish_tank"
  | "mechanical_filter"
  | "biofilter"
  | "degasser"
  | "oxygen"
  | "uv";

export interface RasStageDetail {
  id: RasStageId;
  step: number;
  zone: "Khu nuôi" | "Khu xử lý nước";
  name: string;
  englishName: string;
  roleTag: string;
  keyPoints: string[];
  formula?: string;
  capacities?: string[];
}

export interface CostCriterion {
  id: string;
  title: string;
  impactTag: "CAPEX" | "OPEX" | "CAPEX & OPEX";
}

export type TankScaleKey = "10" | "20" | "50" | "90";

export interface ScaleTierEstimate {
  densityKgM3: number;
  biomassKg: number;
  flowM3h: number;
  powerKw: number;
  capexTankVnd: number;
  capexFilterVnd: number;
  capexUtilityVnd: number;
}

export interface TankScalePreset {
  key: TankScaleKey;
  volumeM3: number;
  label: string;
  footprintM2: number;
  footprintDims: string;
  standard: ScaleTierEstimate;
  intensive: ScaleTierEstimate;
}

export const ELECTRICITY_RATE_VND = 2450;

export interface LandingHighlightItem {
  title: string;
  detail: string;
}

export const HERO_VIDEO_CONFIG = {
  mp4Src: "/videos/ras-intro.mp4",
  // The same film at 720p for the page background.
  previewSrc: "/videos/ras-preview.mp4",
  posterSrc: "/videos/ras-intro.jpg",
  systemName: "Thiết kế & giả lập hệ thống RAS bằng 3D",
  shortTagline:
    "Một không gian 3D trực quan giúp người thiết kế và khách hàng cùng hình dung bố trí vật liệu, chỉ số vận hành và chi phí đầu tư — trước khi thi công thực tế.",
  references: [
    { name: "UC Davis Aquaculture", url: "https://www.youtube.com/watch?v=B56-fHaXoKY" },
    { name: "MAT-KULING", url: "https://www.youtube.com/watch?v=jCJ7y8O7LyA" },
  ],
};

/** Hạn chế khi triển khai xây dựng hệ thống RAS mà chưa có nền tảng thiết kế & giả lập 3D thống nhất */
export const WITHOUT_PLATFORM_CHALLENGES: LandingHighlightItem[] = [
  {
    title: "Phụ thuộc chuyên gia & khảo sát hiện trường nhiều vòng",
    detail:
      "Phải thuê tư vấn riêng, đi khảo sát thực tế lặp đi lặp lại để lên phương án sơ bộ, tốn nhiều thời gian và chi phí.",
  },
  {
    title: "Dùng chắp vá nhiều công cụ rời rạc",
    detail:
      "Vẽ mặt bằng bằng CAD, tính thông số thủy lực & sinh khối trên Excel, tách riêng bảng vật tư — sửa một chỗ phải tính lại toàn bộ.",
  },
  {
    title: "Khoảng cách góc nhìn giữa khách hàng và người thiết kế",
    detail:
      "Hai người làm việc trên hai ngôn ngữ khác nhau: bản vẽ 2D và bảng số liệu khô khan khiến khách hàng khó hình dung hệ thống có thật sự phù hợp mặt bằng hay không.",
  },
  {
    title: "Không biết trước hệ thống có vận hành ổn hay không",
    detail:
      "Thiếu nơi giả lập trước các tình huống sự cố (tắt bơm, mất điện, nghẹt lọc, suy giảm vi sinh) khiến sai sót chỉ lộ ra khi đã bỏ tiền thi công.",
  },
  {
    title: "Khó hình dung thiết kế vật liệu và chi phí thực tế",
    detail:
      "Khó đối chiếu trực tiếp từng thiết bị, tuyến ống trên bản vẽ với tổng vốn đầu tư (CAPEX) và chi phí điện vận hành hằng tháng (OPEX).",
  },
];

/** Giá trị RASora mang lại cho Khách hàng / Chủ trại */
export const CUSTOMER_PLATFORM_VALUES: string[] = [
  "Quan sát trực quan bố trí bể, cụm lọc và đường ống qua mô hình 3D sinh động mà không cần chuyên môn kỹ thuật sâu",
  "Nắm rõ ngay các chỉ số vận hành cốt lõi (sinh khối, lưu lượng, DO, TAN-N) gắn trực tiếp với mặt bằng thực tế",
  "Minh bạch thiết kế vật liệu (BOM), chi phí đầu tư ban đầu (CAPEX) và tiền điện vận hành 24/7 (OPEX)",
  "Xem trước kết quả giả lập rủi ro và phản hồi chỉnh sửa theo phiên bản để yên tâm chốt trước khi thi công",
];

/** Giá trị RASora mang lại cho Người thiết kế / Kỹ sư triển khai */
export const DESIGNER_PLATFORM_VALUES: string[] = [
  "Thay thế nhiều phần mềm rời rạc bằng một không gian dựng mô hình 2D/3D đồng bộ cho 9 nhóm thiết bị chuẩn",
  "Tự động tính toán sinh khối, tải xử lý vi sinh, tổn thất cột áp và công suất điện ngay khi bố trí thiết bị",
  "Giả lập 6 kịch bản sự cố xấu nhất và kiểm định bằng AI Verifier để xác nhận độ an toàn trước khi bàn giao",
  "Đồng bộ tự động danh mục vật liệu và dự toán chi phí theo đúng phiên bản thiết kế, giảm hiểu nhầm với khách hàng",
];

export const RASORA_CORE_MESSAGE = {
  eyebrow: "Thông điệp cốt lõi của RASora",
  headline:
    "Giả lập 3D trước — thấy rõ chỉ số, thiết kế vật liệu và chi phí trước khi xây thật.",
  pillars: [
    {
      title: "Trực quan 3D sinh động",
      detail: "Ai cũng có thể hình dung hệ thống rõ ràng mà không cần đọc bản vẽ kỹ thuật phức tạp.",
    },
    {
      title: "Một nơi duy nhất cho 3 yếu tố",
      detail: "Liên kết trực tiếp mô hình thiết kế vật liệu với chỉ số kỹ thuật và dự toán chi phí.",
    },
    {
      title: "Chung góc nhìn giữa hai phía",
      detail: "Giúp người thiết kế và khách hàng kiểm chứng hệ thống khả thi trước khi xuống tiền thi công.",
    },
  ],
};

export const RAS_STAGES: RasStageDetail[] = [
  {
    id: "fish_tank",
    step: 1,
    zone: "Khu nuôi",
    name: "Bể nuôi tuần hoàn",
    englishName: "Fish Tanks",
    roleTag: "Khu thả nuôi mật độ cao",
    keyPoints: [
      "Ưu tiên bể tròn tránh nước tù đọng sinh khí độc NH₃, NO₂⁻",
      "Dòng xoáy ly tâm gom chất thải về rốn xả tâm đáy",
      "Giảm tải cho toàn bộ khu vực lọc nước phía sau",
    ],
    capacities: ["10 m³", "20 m³", "50 m³", "90 m³"],
  },
  {
    id: "mechanical_filter",
    step: 2,
    zone: "Khu xử lý nước",
    name: "Lọc cơ học",
    englishName: "Mechanical Filtration",
    roleTag: "Đặt đầu tiên trước lọc sinh học",
    keyPoints: [
      "Tách nhanh chất thải rắn lơ lửng (phân, thức ăn thừa, tảo)",
      "Ngăn chất rắn phân hủy làm tăng vọt ammonia",
      "Bảo vệ và giảm tải hữu cơ cho bể lọc sinh học",
    ],
  },
  {
    id: "biofilter",
    step: 3,
    zone: "Khu xử lý nước",
    name: "Lọc sinh học",
    englishName: "Biofiltration",
    roleTag: "Xử lý khí độc & chất hữu cơ",
    formula: "NH₃ / NH₄⁺  →  NO₂⁻  →  NO₃⁻",
    keyPoints: [
      "Màng vi sinh bám trên giá thể giảm tải hữu cơ (BOD, COD)",
      "Nitrat hóa chuyển hóa NH₃, NO₂⁻ độc hại sang NO₃⁻ ít độc hơn",
      "Kiểm soát tích tụ Nitrate bằng thay bù một phần nước định kỳ",
    ],
  },
  {
    id: "degasser",
    step: 4,
    zone: "Khu xử lý nước",
    name: "Khử khí CO₂",
    englishName: "Degassing",
    roleTag: "Ổn định pH nguồn nước",
    keyPoints: [
      "Giải phóng khí CO₂ hòa tan sinh ra từ hô hấp của cá",
      "Duy trì độ pH ổn định, bảo vệ sức khỏe vật nuôi",
      "Nâng hiệu quả hòa tan oxy ở công đoạn tiếp theo",
    ],
  },
  {
    id: "oxygen",
    step: 5,
    zone: "Khu xử lý nước",
    name: "Làm giàu Oxy",
    englishName: "Oxygen Enrichment",
    roleTag: "Duy trì DO cho mật độ cao",
    keyPoints: [
      "Bổ sung và hòa tan oxy hiệu suất cao trên dòng hồi lưu",
      "Đảm bảo nồng độ oxy hòa tan (DO) ổn định cho cá và vi sinh",
    ],
  },
  {
    id: "uv",
    step: 6,
    zone: "Khu xử lý nước",
    name: "Khử trùng & hoàn lưu",
    englishName: "Disinfection & Return",
    roleTag: "An toàn sinh học cuối tuyến",
    keyPoints: [
      "Tiêu diệt vi khuẩn, nấm và mầm bệnh bằng tia cực tím",
      "Không dùng hóa chất, trả dòng nước sạch trở lại khu nuôi",
    ],
  },
];

export const COST_CRITERIA: CostCriterion[] = [
  {
    id: "scale",
    title: "Quy mô dung tích bể nuôi (10 / 20 / 50 / 90 m³)",
    impactTag: "CAPEX",
  },
  {
    id: "bioload",
    title: "Mật độ thả nuôi & tải lượng xử lý sinh học",
    impactTag: "CAPEX",
  },
  {
    id: "refinement",
    title: "Mức độ tự động hóa lọc tinh, oxy hóa & khử trùng",
    impactTag: "CAPEX",
  },
  {
    id: "opex",
    title: "Điện năng tuần hoàn 24/7 & lượng nước cấp bù",
    impactTag: "OPEX",
  },
  {
    id: "hydraulics",
    title: "Bố trí mặt bằng tự chảy & giải pháp điện dự phòng",
    impactTag: "CAPEX & OPEX",
  },
];

export const TANK_SCALE_PRESETS: TankScalePreset[] = [
  {
    key: "10",
    volumeM3: 10,
    label: "10 m³",
    footprintM2: 45,
    footprintDims: "9m × 5m",
    standard: {
      densityKgM3: 30,
      biomassKg: 300,
      flowM3h: 15,
      powerKw: 1.15,
      capexTankVnd: 26500000,
      capexFilterVnd: 45800000,
      capexUtilityVnd: 16500000,
    },
    intensive: {
      densityKgM3: 42,
      biomassKg: 420,
      flowM3h: 20,
      powerKw: 1.52,
      capexTankVnd: 26500000,
      capexFilterVnd: 51200000,
      capexUtilityVnd: 28000000,
    },
  },
  {
    key: "20",
    volumeM3: 20,
    label: "20 m³",
    footprintM2: 85,
    footprintDims: "12m × 7m",
    standard: {
      densityKgM3: 32,
      biomassKg: 640,
      flowM3h: 30,
      powerKw: 1.97,
      capexTankVnd: 49900000,
      capexFilterVnd: 58400000,
      capexUtilityVnd: 23400000,
    },
    intensive: {
      densityKgM3: 45,
      biomassKg: 900,
      flowM3h: 38,
      powerKw: 2.48,
      capexTankVnd: 49900000,
      capexFilterVnd: 69200000,
      capexUtilityVnd: 38900000,
    },
  },
  {
    key: "50",
    volumeM3: 50,
    label: "50 m³",
    footprintM2: 180,
    footprintDims: "18m × 10m",
    standard: {
      densityKgM3: 35,
      biomassKg: 1750,
      flowM3h: 70,
      powerKw: 3.85,
      capexTankVnd: 112000000,
      capexFilterVnd: 118500000,
      capexUtilityVnd: 52000000,
    },
    intensive: {
      densityKgM3: 48,
      biomassKg: 2400,
      flowM3h: 85,
      powerKw: 4.65,
      capexTankVnd: 112000000,
      capexFilterVnd: 139000000,
      capexUtilityVnd: 84000000,
    },
  },
  {
    key: "90",
    volumeM3: 90,
    label: "90 m³",
    footprintM2: 310,
    footprintDims: "26m × 12m",
    standard: {
      densityKgM3: 38,
      biomassKg: 3420,
      flowM3h: 120,
      powerKw: 6.4,
      capexTankVnd: 196000000,
      capexFilterVnd: 192000000,
      capexUtilityVnd: 88000000,
    },
    intensive: {
      densityKgM3: 50,
      biomassKg: 4500,
      flowM3h: 150,
      powerKw: 7.65,
      capexTankVnd: 196000000,
      capexFilterVnd: 228000000,
      capexUtilityVnd: 134000000,
    },
  },
];

export const PLATFORM_WORKFLOW_STEPS = [
  {
    step: "1",
    title: "Nhập mặt bằng, mục tiêu nuôi & ngân sách để AI khởi tạo cấu hình",
  },
  {
    step: "2",
    title: "Thiết kế & giả lập 3D trực quan, kiểm định chỉ số và 6 kịch bản sự cố",
  },
  {
    step: "3",
    title: "Chốt thiết kế vật liệu (BOM), minh bạch chi phí & sẵn sàng triển khai",
  },
];

export function calcMonthlyElectricCostVnd(powerKw: number): number {
  return Math.round(powerKw * 24 * 30 * ELECTRICITY_RATE_VND);
}

export function formatMillionVnd(amount: number): string {
  const millions = amount / 1_000_000;
  return `${millions.toLocaleString("vi-VN", {
    minimumFractionDigits: millions % 1 === 0 ? 0 : 1,
    maximumFractionDigits: 1,
  })} triệu đ`;
}
