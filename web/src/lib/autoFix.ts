/**
 * [Domain Engine] Bộ đề xuất tự động sửa lỗi bản vẽ RAS (Auto-Fix)
 * Mục đích: Phân tích bản vẽ đang có lỗi Blocking và tạo bản sao mô hình đã tự cân chỉnh bơm, oxy, lọc sinh học mà không làm thay đổi bản gốc.
 */

import type { AiFinding, RasEquipment, RasModel } from "@/types/ras";

export interface AutoFixProposal {
  model: RasModel;
  /** One line per change, in Vietnamese, for the preview. */
  changes: string[];
  blockingBefore: number;
  blockingAfter: number;
}

const isTank = (eq: RasEquipment) =>
  eq.type === "round_tank" ||
  eq.type === "rect_tank" ||
  eq.type === "nursery_tank";

type Step = (model: RasModel) => { model: RasModel; changes: string[] } | null;

const raiseTanks: Step = (model) => {
  const changes: string[] = [];
  const equipments = model.equipments.map((eq) => {
    if (!isTank(eq) || eq.elevation >= 0.3) return eq;
    changes.push(
      `Nâng cao độ đáy ${eq.name} từ +${eq.elevation.toFixed(2)} m lên +0.30 m`
    );
    return { ...eq, elevation: 0.3 };
  });
  return changes.length ? { model: { ...model, equipments }, changes } : null;
};

const enlargeBiofilter: Step = (model) => {
  const changes: string[] = [];
  const equipments = model.equipments.map((eq) => {
    if (eq.type !== "biofilter" || (eq.mediaVolumeM3 ?? 0) >= 2.2) return eq;
    changes.push(
      `Tăng giá thể ${eq.name} từ ${(eq.mediaVolumeM3 ?? 0).toFixed(1)} m³ lên 2.2 m³`
    );
    return { ...eq, mediaVolumeM3: 2.2 };
  });
  return changes.length ? { model: { ...model, equipments }, changes } : null;
};

const addPump: Step = (model) => {
  if (model.equipments.some((e) => e.type === "water_pump")) return null;
  const pump: RasEquipment = {
    id: `eq-pump-auto-${Date.now().toString(36)}`,
    type: "water_pump",
    name: "BƠM NƯỚC 01",
    sku: "SKU-PUMP-20",
    x: Math.min(11.2, model.floorWidthM - 1),
    y: Math.min(5.2, model.floorLengthM - 1),
    width: 0.7,
    length: 0.5,
    height: 0.6,
    waterLevel: 0,
    elevation: 0,
    rotation: 0,
    powerW: 750,
    unitPrice: 5600000,
    flowCapacityM3h: 25,
  };
  const changes = ["Thêm Bơm nước 25 m³/h"];
  const pipes = [...model.pipes];
  const last = model.equipments[model.equipments.length - 1];
  if (last) {
    pipes.push({
      id: `p-auto-pump-${Date.now().toString(36)}`,
      fromId: last.id,
      toId: pump.id,
      type: "pressure",
      diameterMm: 90,
      extraLengthM: 1.0,
      hasValve: true,
      valveOpen: true,
    });
    changes.push(`Nối ống có áp từ ${last.name} tới bơm`);
  }
  return {
    model: { ...model, equipments: [...model.equipments, pump], pipes },
    changes,
  };
};

const addAerator: Step = (model) => {
  if (
    model.equipments.some(
      (e) => e.type === "aerator" || e.type === "oxygen_cone"
    )
  ) {
    return null;
  }
  const aerator: RasEquipment = {
    id: `eq-air-auto-${Date.now().toString(36)}`,
    type: "aerator",
    name: "SỤC KHÍ 01",
    sku: "SKU-OXY-800",
    x: Math.min(5.2, model.floorWidthM - 1),
    y: 1.5,
    width: 0.8,
    length: 0.6,
    height: 0.7,
    waterLevel: 0,
    elevation: 0.2,
    rotation: 0,
    powerW: 550,
    unitPrice: 8900000,
    oxygenSupplyKgDay: 6.5,
  };
  const changes = ["Thêm máy sục khí 6.5 kg O₂/ngày"];
  const pipes = [...model.pipes];
  const tank = model.equipments.find(isTank) ?? model.equipments[0];
  if (tank) {
    pipes.push({
      id: `p-auto-air-${Date.now().toString(36)}`,
      fromId: aerator.id,
      toId: tank.id,
      type: "air",
      diameterMm: 34,
      extraLengthM: 1.5,
      hasValve: true,
      valveOpen: true,
    });
    changes.push(`Nối ống khí từ máy sục khí tới ${tank.name}`);
  }
  return {
    model: { ...model, equipments: [...model.equipments, aerator], pipes },
    changes,
  };
};

const STEPS: Step[] = [addPump, addAerator, enlargeBiofilter, raiseTanks];

/**
 * Works out the changes "Tự động sửa" would make without applying them, so
 * the designer can review them first. A step is kept only when it lowers the
 * number of blocking findings, so a sound design is left alone.
 */
export function proposeAutoFix(
  model: RasModel,
  verify: (m: RasModel) => AiFinding[]
): AutoFixProposal {
  const countBlocking = (m: RasModel) =>
    verify(m).filter((f) => f.severity === "blocking").length;

  const blockingBefore = countBlocking(model);
  let current = model;
  let currentCount = blockingBefore;
  const changes: string[] = [];

  for (const step of STEPS) {
    if (currentCount === 0) break;
    const result = step(current);
    if (!result) continue;
    const nextCount = countBlocking(result.model);
    if (nextCount < currentCount) {
      current = result.model;
      currentCount = nextCount;
      changes.push(...result.changes);
    }
  }

  return {
    model: current,
    changes,
    blockingBefore,
    blockingAfter: currentCount,
  };
}
