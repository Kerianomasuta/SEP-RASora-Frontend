/**
 * [Types / DTO] Kiểu dữ liệu miền nghiệp vụ dùng chung toàn ứng dụng
 * Mục đích: Định nghĩa các domain model cốt lõi gồm UserSession, RasModel, RasEquipment, RasPipe, AiFinding, SimulationResult, ConsultationRequest, OrderRecord và WarehouseItem.
 */

export type UserRole = "designer" | "customer" | "admin";

export type AuthProvider = "local" | "google";

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  authProvider: AuthProvider;
}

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

export type PipeType = "gravity" | "pressure" | "air" | "drain";

export interface EquipmentCatalogItem {
  type: EquipmentType;
  category: EquipmentCategory;
  label: string;
  shortTag: string;
  description: string;
  sku: string;
  unitPrice: number;
  defaultWidth: number;
  defaultLength: number;
  defaultHeight: number;
  defaultWaterLevel: number;
  defaultPowerW: number;
  defaultCapacity: string;
  accentColor: string;
  shape: "cylinder" | "box" | "cone_cylinder" | "drum" | "tower" | "pump";
}

export interface RasEquipment {
  id: string;
  type: EquipmentType;
  name: string;
  sku: string;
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
  /** Designer's written reason for accepting each warning, keyed by finding id. */
  warningNotes?: Record<string, string>;
}

export type FindingSeverity =
  | "blocking"
  | "warning"
  | "suggestion"
  | "unable_to_verify";

export interface AiFinding {
  id: string;
  code: string;
  severity: FindingSeverity;
  targetId?: string;
  targetName?: string;
  title: string;
  evidence: string;
  aiExplanation: string;
  suggestionText: string;
  designerJustification?: string;
  resolved?: boolean;
}

export type SimulationScenario =
  | "normal"
  | "pump_off"
  | "air_off"
  | "power_outage"
  | "drum_stop"
  | "bio_drop";

export interface SimulationPoint {
  minute: number;
  doMgL: number;
  tanMgL: number;
  tssMgL: number;
  waterLevelPct: number;
}

export interface SimulationResult {
  scenario: SimulationScenario;
  scenarioLabel: string;
  passed: boolean;
  waterBalanceErrorPct: number;
  alerts: string[];
  series: SimulationPoint[];
}

export interface ChatMessage {
  id: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ConsultationRequest {
  id: string;
  customerName: string;
  /** Owner's login email: a customer only sees their own requests. */
  customerEmail?: string;
  fishSpecies: string;
  scaleKg: number;
  areaDimensions: string;
  budgetVnd: number;
  waterSource: string; // 100% Nước ngọt
  salinityPpt: number; // Always 0‰ for Freshwater project
  specialConditions: string;
  depositPaidVnd: number; // min 50,000 VND, max designFeeVnd
  designFeeVnd: number;
  aiTechnicalBrief: string;
  no2EstimateKgDay: number;
  no3EstimateKgDay: number;
  status:
    | "queued"
    | "claimed"
    | "spec_locked"
    | "released"
    | "revision_requested"
    | "accepted";
  claimedByDesigner?: string;
  specLocked: boolean;
  chatMessages: ChatMessage[];
  createdAt: string;
}

export interface ReleasedVersion {
  id: string;
  modelId: string;
  requestId: string;
  versionTag: string;
  releasedAt: string;
  designerName: string;
  problemSolvedSummary: string;
  qualitySummary: string;
  acceptedWarnings: string[];
  policyAccepted: boolean;
  status: "pending_review" | "revision_requested" | "accepted";
  customerFeedback: {
    id: string;
    author: string;
    message: string;
    createdAt: string;
  }[];
  snapshotModel: RasModel;
}

export interface WarehouseItem {
  sku: string;
  equipmentType: EquipmentType;
  name: string;
  shopId: string;
  shopName: string;
  stockQty: number;
  minThreshold: number;
  unitPrice: number;
  restockAlertSent: boolean;
  lastRestockedAt: string;
  geohash: string;
  warehouseLocation: string;
  /** Hidden by an admin: customers cannot buy it. Missing means listed. */
  hidden?: boolean;
}

export interface OrderRecord {
  id: string;
  requestId?: string;
  customerName: string;
  /** Buyer's login email: a customer only sees their own orders. */
  customerEmail?: string;
  recipientName: string;
  phone: string;
  versionTag: string;
  items: {
    sku: string;
    name: string;
    qty: number;
    unitPrice: number;
  }[];
  designBalanceDue: number; // designFee - deposit
  componentsTotal: number;
  totalAmount: number;
  paymentGateway: "PayOS";
  deliveryMethod: "pickup" | "shipping";
  address?: string;
  geohash?: string;
  nearestWarehouse?: string;
  paymentStatus: "paid" | "pending" | "failed";
  shippingStatus:
    | "pending_review"
    | "preparing"
    | "in_transit"
    | "ready_for_pickup"
    | "delivered"
    | "cancelled";
  shipperName?: string;
  shipperPhone?: string;
  trackingCode?: string;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  channel: "WebSocket.io" | "FCM" | "Nodemailer";
  title: string;
  time: string;
  unread: boolean;
}

export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  authProvider: AuthProvider;
  otpVerified: boolean;
  activeQueueCount?: number;
  status: "active" | "locked";
  joinedAt: string;
}
