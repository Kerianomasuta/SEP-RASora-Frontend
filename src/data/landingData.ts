export interface HeroVideoConfig {
  /**
   * Để thay bằng clip quay thực tế của riêng bạn:
   * 1) Đặt file vào public/videos/ras-intro.mp4 (tùy chọn thêm .webm)
   * 2) Điền mp4Src: "/videos/ras-intro.mp4"
   * Mặc định đang dùng clip hệ thống RAS thực tế qua YouTube (bFZ58uTJCto)
   * kết hợp ảnh nền thực tế /images/ras-hero-poster.jpg.
   */
  mp4Src: string;
  webmSrc: string;
  posterSrc: string;
  youtubeId: string;
  systemName: string;
  shortTagline: string;
}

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

export const HERO_VIDEO_CONFIG: HeroVideoConfig = {
  mp4Src: "",
  webmSrc: "",
  posterSrc: "/images/ras-hero-poster.jpg",
  youtubeId: "bFZ58uTJCto",
  systemName: "Hệ thống lọc nước RAS",
  shortTagline: "Nuôi trồng thủy sản tuần hoàn khép kín — RASora",
};

/** Các hạn chế phổ biến của mô hình nuôi ao/hệ thống lọc thường chưa khắc phục được */
export const TRADITIONAL_LIMITATIONS: string[] = [
  "Phụ thuộc nguồn nước tự nhiên đang ô nhiễm và khan hiếm",
  "Tiêu tốn lượng nước cấp lớn, xả thải trực tiếp ra môi trường",
  "Khó ngăn chặn mầm bệnh xâm nhập và biến động thời tiết",
  "Tích tụ chất thải đáy ao sinh khí độc NH₃, NO₂⁻, H₂S",
  "Mật độ nuôi thấp, tốn quỹ đất và thiếu kiểm thử trước khi lắp",
];

/** Tổng hợp định hướng từ tài liệu kỹ thuật hệ thống lọc nước tuần hoàn RAS (flashct.vn) */
export const RAS_OBJECTIVES: string[] = [
  "Kiểm soát chặt chất lượng nước (DO, pH, nhiệt độ, NH₃, NO₂⁻)",
  "Giải bài toán khan hiếm và ô nhiễm nguồn nước mặt",
  "Tối ưu diện tích đất, nâng cao mật độ nuôi thương phẩm",
  "Giảm tối đa lượng nước thải xả ra môi trường tự nhiên",
];

export const RAS_BENEFITS: string[] = [
  "Tái sử dụng nguồn nước tuần hoàn, tiết kiệm nước cấp tối đa",
  "An toàn sinh học cao, ngăn chặn mầm bệnh xâm nhập từ bên ngoài",
  "Nâng cao năng suất và tỷ lệ sống trên cùng đơn vị diện tích",
  "Thân thiện môi trường, hướng tới nông nghiệp tuần hoàn bền vững",
];

export const RAS_VISION = {
  headline: "Hướng tới nền thủy sản công nghệ cao, tuần hoàn và bền vững",
  pillars: [
    "Độc lập trước biến đổi khí hậu và nguồn nước suy giảm",
    "Giảm phát thải, đáp ứng tiêu chuẩn môi trường khắt khe",
    "Chuẩn hóa thiết kế số 2D/3D để tối ưu hiệu quả đầu tư",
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
    title: "Nhập mặt bằng & mục tiêu nuôi với AI",
  },
  {
    step: "2",
    title: "Thiết kế 2D/3D & kiểm định 6 kịch bản sự cố",
  },
  {
    step: "3",
    title: "Nhận báo giá tổng thể & triển khai lắp đặt",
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
