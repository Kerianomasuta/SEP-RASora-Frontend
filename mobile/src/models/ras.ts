import type { UserRole } from "./auth";

/**
 * Core RASora domain types synchronized with `web/src/types/ras.ts`
 * so the mobile app & embedded Three.js viewer share identical payloads with FE.
 */

export type EquipmentCategory = "tank" | "treatment" | "utility";

export type EquipmentType =
  | "round_tank"
  | "rect_tank"
  | "nursery_tank"
  | "settling_basin"
  | "drum_filter"
  | "biofilter"
  | "pump_sump"
  | "water_pump"
  | "aerator"
  | "degassing_tower"
  | "uv_sterilizer"
  | "oxygen_cone";

export type EquipmentShape =
  | "cylinder"
  | "box"
  | "cone_cylinder"
  | "drum"
  | "tower"
  | "pump";

export type PipeType = "gravity" | "pressure" | "air" | "drain";

export type CameraPreset = "iso" | "top" | "front";

export type ViewerQuality = "high" | "light";

export interface RasEquipment {
  id: string;
  code: string;
  type: EquipmentType;
  category: EquipmentCategory;
  shape: EquipmentShape;
  name: string;
  shortLabel: string;
  sku: string;
  /** Position on floor plan in meters (0..floorWidthM, 0..floorLengthM). */
  x: number;
  y: number;
  width: number;
  length: number;
  height: number;
  waterLevel: number;
  elevation: number;
  rotation: number;
  powerW: number;
  unitPrice: number;
  specs: string;
  flowInfo: string;
  accentColor: string;
  flowCapacityM3h?: number;
  mediaVolumeM3?: number;
  oxygenSupplyKgDay?: number;
}

export interface RasPipe {
  id: string;
  fromId: string;
  toId: string;
  type: PipeType;
  diameterMm: number;
  extraLengthM: number;
  hasValve: boolean;
  valveOpen: boolean;
}

export interface FishLoadConfig {
  species: string;
  targetBiomassKg: number;
  stockingDensityKgM3: number;
  feedRatePct: number;
  electricityPriceVnd: number;
  operatingHoursPerDay: number;
}

export interface RasModel {
  id: string;
  name: string;
  ownerName: string;
  requestId?: string;
  status: "draft" | "verified" | "released";
  updatedAt: string;
  floorWidthM: number;
  floorLengthM: number;
  equipments: RasEquipment[];
  pipes: RasPipe[];
  fishLoad: FishLoadConfig;
}

export interface ZoneSummary {
  id: string;
  shortTitle: string;
  shortSub: string;
  fullName: string;
  flowRate: string;
  capacity: string;
  equipments: string[];
}

export interface AiStressScenario {
  scenario: string;
  statusLabel: string;
  recoveryTime: string;
  actionTaken: string;
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  createdAt: string;
}

export type ReleaseStatus = "pending_review" | "revision_requested" | "accepted";

export interface CustomerFeedbackEntry {
  id: string;
  category: string;
  message: string;
  createdAt: string;
}

export interface ReleasedVersion {
  id: string;
  requestId: string;
  versionTag: string;
  releasedAt: string;
  designerName: string;
  aiScore: number;
  problemSolvedSummary: string;
  qualitySummary: string;
  status: ReleaseStatus;
  policyAccepted: boolean;
  estimatedCapexVnd: number;
  savedCapexVnd: number;
  monthlyOpexVnd: number;
  powerEfficiencyNote: string;
  zones: ZoneSummary[];
  simulations: AiStressScenario[];
  feedbackLog: CustomerFeedbackEntry[];
  snapshotModel: RasModel;
}

export interface ConsultationRequest {
  id: string;
  customerName: string;
  fishSpecies: string;
  scaleKg: number;
  areaDimensions: string;
  budgetVnd: number;
  waterSource: string;
  salinityPpt: number;
  specialConditions: string;
  depositPaidVnd: number;
  designFeeVnd: number;
  no2EstimateKgDay: number;
  no3EstimateKgDay: number;
  aiTechnicalBrief: string;
  statusLabel: string;
  claimedByDesigner: string;
  createdAt: string;
}

export interface OrderItem {
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  requestId: string;
  versionTag: string;
  items: OrderItem[];
  designBalanceDue: number;
  componentsTotal: number;
  totalAmount: number;
  nearestWarehouse: string;
  deliveryMethodLabel: string;
  address: string;
  paymentStatusLabel: string;
  shippingStatusLabel: string;
  trackingCode: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  channel: string;
  title: string;
  time: string;
  unread: boolean;
}
