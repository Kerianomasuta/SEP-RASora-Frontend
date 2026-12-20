import type { RasEquipment } from "../models";

export function formatVnd(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = rounded
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${formatted} đ`;
}

export function formatMillionVnd(amount: number): string {
  const millions = amount / 1_000_000;
  if (Math.abs(millions - Math.round(millions)) < 0.001) {
    return `${Math.round(millions)} Triệu`;
  }
  return `${millions.toFixed(1).replace(".", ",")} Triệu`;
}

export function formatDecimal(value: number, fractionDigits = 1): string {
  return value.toFixed(fractionDigits).replace(".", ",");
}

/**
 * Matches `calcEquipmentWaterVolume` in `web/src/lib/rasEngine.ts`.
 */
export function calcEquipmentWaterVolume(eq: RasEquipment): number {
  if (eq.waterLevel <= 0) return 0;
  switch (eq.shape) {
    case "cylinder":
    case "drum": {
      const r = eq.width / 2;
      return Math.PI * r * r * eq.waterLevel;
    }
    case "cone_cylinder": {
      const r = eq.width / 2;
      return Math.PI * r * r * eq.waterLevel * 0.82;
    }
    case "box":
    case "tower":
    case "pump":
      return eq.width * eq.length * eq.waterLevel;
  }
}
