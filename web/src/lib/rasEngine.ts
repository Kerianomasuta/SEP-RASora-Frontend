/**
 * [Domain Engine] Động cơ tính toán kỹ thuật, AI Verifier & mô phỏng RAS
 * Mục đích: Tính thể tích nước, tải sinh học, kiểm định các quy tắc kỹ thuật (AI findings), chạy mô phỏng 6 kịch bản sự cố và định dạng tiền tệ.
 */

import type {
  AiFinding,
  RasEquipment,
  RasModel,
  SimulationPoint,
  SimulationResult,
  SimulationScenario,
} from "@/types/ras";

export interface SystemMetrics {
  tankWaterVolumeM3: number;
  treatmentWaterVolumeM3: number;
  totalWaterVolumeM3: number;
  targetBiomassKg: number;
  maxSafeBiomassKg: number;
  dailyFeedKg: number;
  tanProductionKgDay: number;
  biofilterCapacityKgDay: number;
  biofilterCapacityKgTanDay: number;
  oxygenDemandKgDay: number;
  oxygenSupplyKgDay: number;
  estimatedFlowM3h: number;
  recirculationTurnsPerHour: number;
  headLossM: number;
  totalPowerW: number;
  dailyKwh: number;
  dailyElectricityCostVnd: number;
  monthlyElectricCostVnd: number;
  totalBomCostVnd: number;
  overallStatus: "passed" | "insufficient_data" | "failed";
}

/** Tank water must pass through treatment at least this many times an hour. */
export const MIN_TANK_TURNS_PER_HOUR = 0.8;

export function calcEquipmentWaterVolume(eq: RasEquipment): number {
  if (eq.waterLevel <= 0) return 0;
  if (
    eq.type === "round_tank" ||
    eq.type === "nursery_tank" ||
    eq.type === "pump_sump" ||
    eq.type === "settling_basin" ||
    eq.type === "oxygen_cone"
  ) {
    const r = eq.width / 2;
    return Math.PI * r * r * eq.waterLevel;
  }
  return eq.width * eq.length * eq.waterLevel;
}

export function calculateSystemMetrics(model: RasModel): SystemMetrics {
  const tanks = model.equipments.filter(
    (e) =>
      e.type === "round_tank" ||
      e.type === "rect_tank" ||
      e.type === "nursery_tank"
  );
  const tankWaterVolumeM3 = tanks.reduce(
    (sum, t) => sum + calcEquipmentWaterVolume(t),
    0
  );
  const totalWaterVolumeM3 = model.equipments.reduce(
    (sum, e) => sum + calcEquipmentWaterVolume(e),
    0
  );

  const targetBiomassKg = model.fishLoad.targetBiomassKg;
  const dailyFeedKg = (targetBiomassKg * model.fishLoad.feedRatePct) / 100;
  // ~3% of feed becomes TAN-N
  const tanProductionKgDay = dailyFeedKg * 0.03;

  const biofilters = model.equipments.filter((e) => e.type === "biofilter");
  const totalMediaM3 = biofilters.reduce(
    (sum, b) => sum + (b.mediaVolumeM3 ?? calcEquipmentWaterVolume(b) * 0.55),
    0
  );
  // MBBR K1 handles ~0.35 kg TAN-N / m3 media / day
  const biofilterCapacityKgDay = totalMediaM3 * 0.35;

  // Oxygen demand ~0.35 kg O2 per kg feed + fish respiration
  const oxygenDemandKgDay = dailyFeedKg * 0.45 + targetBiomassKg * 0.005;
  const aerators = model.equipments.filter(
    (e) => e.type === "aerator" || e.type === "oxygen_cone"
  );
  const oxygenSupplyKgDay = aerators.reduce(
    (sum, a) =>
      sum + (a.oxygenSupplyKgDay ?? (a.type === "oxygen_cone" ? 8.0 : 4.2)),
    0
  );

  const pumps = model.equipments.filter((e) => e.type === "water_pump");
  const headLossM =
    1.4 +
    model.pipes.reduce((sum, p) => sum + (p.extraLengthM * 0.08 + (p.hasValve ? 0.15 : 0)), 0) *
      0.15;
  const nominalPumpFlow = pumps.reduce((sum, p) => sum + (p.flowCapacityM3h ?? 20), 0);
  const estimatedFlowM3h = pumps.length > 0 ? Math.max(0, nominalPumpFlow - headLossM * 1.1) : 0;

  const totalPowerW = model.equipments.reduce((sum, e) => sum + e.powerW, 0);
  const dailyKwh = (totalPowerW / 1000) * model.fishLoad.operatingHoursPerDay;
  const dailyElectricityCostVnd = dailyKwh * model.fishLoad.electricityPriceVnd;

  const maxSafeDensityVol = tankWaterVolumeM3 * model.fishLoad.stockingDensityKgM3;
  const bioLimitKg =
    biofilterCapacityKgDay > 0
      ? (biofilterCapacityKgDay / Math.max(0.001, (model.fishLoad.feedRatePct / 100) * 0.03))
      : 0;
  const oxyLimitKg =
    oxygenSupplyKgDay > 0
      ? oxygenSupplyKgDay / Math.max(0.001, (model.fishLoad.feedRatePct / 100) * 0.45 + 0.005)
      : 0;

  const hasCoreData =
    tanks.length > 0 && biofilters.length > 0 && aerators.length > 0 && pumps.length > 0;

  const maxSafeBiomassKg = hasCoreData
    ? Math.min(maxSafeDensityVol, bioLimitKg, oxyLimitKg)
    : 0;

  let overallStatus: SystemMetrics["overallStatus"] = "passed";
  // Every condition below has a matching blocking finding in runAiVerification.
  if (!hasCoreData) {
    overallStatus = "insufficient_data";
  } else if (
    biofilterCapacityKgDay < tanProductionKgDay ||
    oxygenSupplyKgDay < oxygenDemandKgDay ||
    estimatedFlowM3h < tankWaterVolumeM3 * MIN_TANK_TURNS_PER_HOUR ||
    targetBiomassKg > maxSafeDensityVol
  ) {
    overallStatus = "failed";
  }

  const treatmentWaterVolumeM3 = Math.max(
    0,
    totalWaterVolumeM3 - tankWaterVolumeM3
  );
  const recirculationTurnsPerHour =
    tankWaterVolumeM3 > 0 ? estimatedFlowM3h / tankWaterVolumeM3 : 0;
  const monthlyElectricCostVnd = dailyElectricityCostVnd * 30;
  const totalBomCostVnd = model.equipments.reduce(
    (sum, e) => sum + e.unitPrice,
    0
  );

  return {
    tankWaterVolumeM3,
    treatmentWaterVolumeM3,
    totalWaterVolumeM3,
    targetBiomassKg,
    maxSafeBiomassKg,
    dailyFeedKg,
    tanProductionKgDay,
    biofilterCapacityKgDay,
    biofilterCapacityKgTanDay: biofilterCapacityKgDay,
    oxygenDemandKgDay,
    oxygenSupplyKgDay,
    estimatedFlowM3h,
    recirculationTurnsPerHour,
    headLossM,
    totalPowerW,
    dailyKwh,
    dailyElectricityCostVnd,
    monthlyElectricCostVnd,
    totalBomCostVnd,
    overallStatus,
  };
}

export function runAiVerification(model: RasModel): AiFinding[] {
  const findings: AiFinding[] = [];
  const metrics = calculateSystemMetrics(model);

  const hasPump = model.equipments.some((e) => e.type === "water_pump");
  const hasBio = model.equipments.some((e) => e.type === "biofilter");
  const hasOxygenSource = model.equipments.some(
    (e) => e.type === "aerator" || e.type === "oxygen_cone"
  );
  const firstTank = model.equipments.find(
    (e) =>
      e.type === "round_tank" ||
      e.type === "rect_tank" ||
      e.type === "nursery_tank"
  );
  const hasMech = model.equipments.some(
    (e) => e.type === "drum_filter" || e.type === "settling_basin"
  );

  if (!firstTank) {
    findings.push({
      id: "F-NO-TANK",
      code: "REQ-TANK-01",
      severity: "blocking",
      title: "Thiếu bể nuôi trong hệ thống",
      evidence: "Không tìm thấy bể tròn, bể chữ nhật hoặc bể ương nào.",
      aiExplanation:
        "Không có bể nuôi thì không xác định được mật độ, lưu lượng và tải xử lý.",
      suggestionText: "Kéo thả thêm bể nuôi từ thư viện bên trái.",
    });
  }

  if (!hasBio) {
    findings.push({
      id: "F-NO-BIO",
      code: "REQ-BIO-01",
      severity: "blocking",
      title: "Thiếu lọc vi sinh trong hệ thống",
      evidence: `Tải TAN-N = ${metrics.tanProductionKgDay.toFixed(3)} kg/ngày nhưng năng lực xử lý = 0 kg/ngày.`,
      aiExplanation:
        "Không có vi khuẩn nitrat hóa thì amoni tích tụ trong nước tuần hoàn và gây độc cho cá.",
      suggestionText: "Thêm 'Lọc vi sinh' sau công đoạn lọc cơ học và nối ống.",
    });
  }

  if (!hasPump) {
    findings.push({
      id: "F-NO-PUMP",
      code: "REQ-PUMP-01",
      severity: "blocking",
      title: "Thiếu bơm tuần hoàn trong hệ thống",
      evidence: `Số lượng thiết bị nhóm water_pump = 0 (Tổng thiết bị: ${model.equipments.length})`,
      aiExplanation:
        "Hệ thống RAS bắt buộc phải có bơm tuần hoàn để duy trì lưu lượng nước quay vòng từ bồn bơm lên bể nuôi.",
      suggestionText: "Kéo thả thêm 'Bơm tuần hoàn' từ thư viện bên trái và nối ống có áp.",
    });
  }

  if (!hasOxygenSource) {
    findings.push({
      id: "F-NO-OXY",
      code: "REQ-OXY-01",
      severity: "blocking",
      title: "Thiếu thiết bị cấp khí / Oxy hòa tan",
      evidence: `Oxy cung cấp = 0 kg/ngày trong khi nhu cầu = ${metrics.oxygenDemandKgDay.toFixed(2)} kg/ngày`,
      aiExplanation:
        "Không có nguồn cấp oxy cho cá và vi sinh hiếu khí trong bể MBBR; DO sẽ tụt dưới ngưỡng nguy hiểm sau < 25 phút.",
      suggestionText: "Thêm 'Máy sục khí & Oxy' và nối tuyến ống khí vào bể nuôi và lọc vi sinh.",
    });
  }

  if (!hasMech) {
    findings.push({
      id: "F-NO-MECH",
      code: "FIL-MECH-01",
      severity: "warning",
      title: "Chưa có công đoạn tách phân / lọc cặn cơ học",
      evidence: "Không tìm thấy Drum Filter hoặc Bể lắng xoáy trước lọc vi sinh.",
      aiExplanation:
        "Phân cá và thức ăn dư đi thẳng vào lọc vi sinh sẽ gây bít tắc giá thể và tăng nhu cầu oxy sinh học.",
      suggestionText: "Nên đặt Bể lắng hoặc Drum Filter ngay sau tuyến thoát đáy bể nuôi.",
    });
  }

  // Check spatial overlap & floor bounds
  for (let i = 0; i < model.equipments.length; i++) {
    const a = model.equipments[i];
    if (
      a.x - a.width / 2 < 0 ||
      a.y - a.length / 2 < 0 ||
      a.x + a.width / 2 > model.floorWidthM ||
      a.y + a.length / 2 > model.floorLengthM
    ) {
      findings.push({
        id: `F-BOUND-${a.id}`,
        code: "GEO-BND-01",
        severity: "blocking",
        targetId: a.id,
        targetName: a.name,
        title: `${a.name} vượt ra ngoài ranh giới mặt bằng`,
        evidence: `Tâm (${a.x.toFixed(1)}, ${a.y.toFixed(1)}) với kích thước ${a.width}x${a.length}m vượt khung ${model.floorWidthM}x${model.floorLengthM}m.`,
        aiExplanation: "Thiết bị nằm ngoài mặt bằng thực tế của khách hàng, không thể thi công.",
        suggestionText: "Kéo thiết bị vào trong vùng lưới mặt bằng.",
      });
    }

    for (let j = i + 1; j < model.equipments.length; j++) {
      const b = model.equipments[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      if (dx < (a.width + b.width) / 2 - 0.05 && dy < (a.length + b.length) / 2 - 0.05) {
        findings.push({
          id: `F-OVL-${a.id}-${b.id}`,
          code: "GEO-OVL-02",
          severity: "blocking",
          targetId: a.id,
          targetName: `${a.name} & ${b.name}`,
          title: `Chồng lấn vị trí giữa ${a.name} và ${b.name}`,
          evidence: `Khoảng cách tâm Δx=${dx.toFixed(2)}m, Δy=${dy.toFixed(2)}m nhỏ hơn tổng bán kính/cạnh.`,
          aiExplanation: "Hai thiết bị giao cắt nhau trên mặt bằng 2D/3D.",
          suggestionText: "Kéo tách một trong hai thiết bị ra khoảng cách tối thiểu 0.3m để chừa lối bảo trì.",
        });
      }
    }
  }

  // Check gravity flow elevation
  for (const pipe of model.pipes) {
    if (pipe.type === "gravity") {
      const from = model.equipments.find((e) => e.id === pipe.fromId);
      const to = model.equipments.find((e) => e.id === pipe.toId);
      if (from && to && from.elevation + from.waterLevel < to.elevation + to.waterLevel - 0.02) {
        findings.push({
          id: `F-GRAV-${pipe.id}`,
          code: "HYD-GRV-01",
          severity: "blocking",
          targetId: to.id,
          targetName: `${from.name} → ${to.name}`,
          title: `Nguy cơ chảy ngược / ứ nước trên tuyến tự chảy`,
          evidence: `Mực nước ${from.name} (${(from.elevation + from.waterLevel).toFixed(2)}m) thấp hơn ${to.name} (${(to.elevation + to.waterLevel).toFixed(2)}m).`,
          aiExplanation:
            "Đường ống tự chảy không có bơm áp; nếu mực nước đầu vào thấp hơn đầu ra, nước sẽ ngừng chảy hoặc dâng ngược về bể.",
          suggestionText: `Tăng cao độ đáy của ${from.name} hoặc hạ cao độ ${to.name} ít nhất 0.15m.`,
        });
      }
    }
  }

  // Check Biofilter capacity
  if (hasBio && metrics.biofilterCapacityKgDay < metrics.tanProductionKgDay) {
    const bio = model.equipments.find((e) => e.type === "biofilter");
    findings.push({
      id: "F-BIO-CAP",
      code: "BIO-TAN-01",
      severity: "blocking",
      targetId: bio?.id,
      targetName: bio?.name ?? "Lọc vi sinh",
      title: "Thiếu công suất xử lý TAN-N tại Lọc vi sinh",
      evidence: `Tải TAN-N = ${metrics.tanProductionKgDay.toFixed(3)} kg/ngày > Năng lực xử lý = ${metrics.biofilterCapacityKgDay.toFixed(3)} kg/ngày.`,
      aiExplanation:
        "Nồng độ Amoniac (NH₃/TAN-N) sẽ tích tụ vượt ngưỡng độc cho cá sau 24-48 giờ cho ăn đủ tải.",
      suggestionText: "Tăng kích thước bể lọc vi sinh hoặc bổ sung thêm 1 module MBBR.",
    });
  }

  // Check oxygen capacity
  if (
    hasOxygenSource &&
    metrics.oxygenSupplyKgDay < metrics.oxygenDemandKgDay
  ) {
    const source = model.equipments.find(
      (e) => e.type === "aerator" || e.type === "oxygen_cone"
    );
    findings.push({
      id: "F-OXY-CAP",
      code: "OXY-CAP-01",
      severity: "blocking",
      targetId: source?.id,
      targetName: source?.name,
      title: "Thiếu công suất cấp oxy",
      evidence: `Nhu cầu oxy = ${metrics.oxygenDemandKgDay.toFixed(2)} kg/ngày > Khả năng cấp = ${metrics.oxygenSupplyKgDay.toFixed(2)} kg/ngày.`,
      aiExplanation:
        "Oxy cấp vào ít hơn lượng cá và vi sinh tiêu thụ thì DO giảm dần ngay cả khi thiết bị chạy bình thường.",
      suggestionText:
        "Bổ sung máy sục khí hoặc côn oxy, hoặc giảm sinh khối mục tiêu.",
    });
  }

  // Check recirculation flow
  const minFlowM3h = metrics.tankWaterVolumeM3 * MIN_TANK_TURNS_PER_HOUR;
  if (hasPump && firstTank && metrics.estimatedFlowM3h < minFlowM3h) {
    const pump = model.equipments.find((e) => e.type === "water_pump");
    findings.push({
      id: "F-FLOW-CAP",
      code: "HYD-FLW-01",
      severity: "blocking",
      targetId: pump?.id,
      targetName: pump?.name,
      title: "Lưu lượng tuần hoàn quá thấp",
      evidence: `Lưu lượng ước tính = ${metrics.estimatedFlowM3h.toFixed(1)} m³/h < Mức tối thiểu = ${minFlowM3h.toFixed(1)} m³/h (${MIN_TANK_TURNS_PER_HOUR} vòng/giờ).`,
      aiExplanation:
        "Nước quay vòng chậm làm chất thải và amoni lưu lại lâu trong bể nuôi.",
      suggestionText: "Chọn bơm lớn hơn, thêm bơm, hoặc giảm tổn thất đường ống.",
    });
  }

  // Check stocking density
  const densityKgM3 =
    metrics.tankWaterVolumeM3 > 0
      ? metrics.targetBiomassKg / metrics.tankWaterVolumeM3
      : 0;
  if (firstTank && densityKgM3 > model.fishLoad.stockingDensityKgM3) {
    findings.push({
      id: "F-DENSITY",
      code: "BIO-DEN-01",
      severity: "blocking",
      targetId: firstTank.id,
      targetName: firstTank.name,
      title: "Mật độ nuôi vượt mức đã khai báo",
      evidence: `${metrics.targetBiomassKg} kg / ${metrics.tankWaterVolumeM3.toFixed(1)} m³ = ${densityKgM3.toFixed(1)} kg/m³ > Mật độ cho phép ${model.fishLoad.stockingDensityKgM3} kg/m³.`,
      aiExplanation:
        "Thể tích bể không đủ cho sinh khối mục tiêu ở mật độ mà thiết kế đã đặt ra.",
      suggestionText:
        "Thêm bể nuôi, giảm sinh khối mục tiêu, hoặc xem lại mật độ khai báo.",
    });
  }

  // Check disconnected equipments
  if (model.equipments.length > 1) {
    const connectedIds = new Set<string>();
    model.pipes.forEach((p) => {
      connectedIds.add(p.fromId);
      connectedIds.add(p.toId);
    });
    model.equipments.forEach((eq) => {
      if (!connectedIds.has(eq.id)) {
        findings.push({
          id: `F-DISC-${eq.id}`,
          code: "NET-CON-01",
          severity: "blocking",
          targetId: eq.id,
          targetName: eq.name,
          title: `${eq.name} chưa được nối đường ống`,
          evidence: `ID ${eq.id} không xuất hiện trong danh sách ${model.pipes.length} tuyến ống.`,
          aiExplanation: "Thiết bị cô lập trên mặt bằng sẽ không tham gia vòng tuần hoàn nước/khí.",
          suggestionText: "Bật chế độ 'Nối ống' trên thanh công cụ 2D để kết nối thiết bị này.",
        });
      }
    });
  }

  // Standard operational warning (power outage UPS) if system otherwise looks good
  if (hasPump && hasOxygenSource) {
    findings.push({
      id: "F-WARN-UPS",
      code: "SCN-PWR-02",
      severity: "warning",
      targetId: model.equipments.find(
        (e) => e.type === "aerator" || e.type === "oxygen_cone"
      )?.id,
      targetName: "Hệ thống điện dự phòng",
      title: "Cảnh báo kịch bản mất điện lưới (Power Outage)",
      evidence: `Tổng công suất tải = ${metrics.totalPowerW}W; mất điện làm ngừng cấp oxy, DO có thể xuống mức nguy hiểm trong chưa đầy 20 phút.`,
      aiExplanation:
        "Kịch bản mất điện làm dừng đồng thời bơm tuần hoàn và máy sục khí. Cần có giải trình hoặc thiết bị lưu điện UPS / máy phát.",
      suggestionText: "Xác nhận khách hàng có UPS/máy phát dự phòng hoặc giải trình trước khi phát hành.",
    });
  }

  // Helpful suggestion
  if (!model.equipments.some((e) => e.type === "degassing_tower")) {
    findings.push({
      id: "F-SUG-DEGAS",
      code: "OPT-GAS-01",
      severity: "suggestion",
      title: "Gợi ý bổ sung Tháp khử khí CO₂",
      evidence: "Hệ thống hiện chưa có degassing_tower trước khi hồi nước về bể nuôi.",
      aiExplanation: "Nuôi mật độ cao sinh ra nhiều CO₂ hòa tan làm giảm pH; tháp khử khí giúp ổn định pH và tăng hiệu quả hấp thụ oxy.",
      suggestionText: "Cân nhắc thêm Tháp khử khí ở nhánh sau bơm tuần hoàn.",
    });
  }

  return findings;
}

export const SCENARIO_LABELS: Record<SimulationScenario, string> = {
  normal: "Vận hành bình thường (100% tải)",
  pump_off: "Sự cố: Tắt bơm tuần hoàn",
  air_off: "Sự cố: Mất sục khí / Oxy",
  power_outage: "Sự cố: Mất điện toàn hệ thống",
  drum_stop: "Sự cố: Dừng Drum Filter",
  bio_drop: "Sự cố: Suy giảm 50% vi sinh",
};

export function runSimulation(
  model: RasModel,
  scenario: SimulationScenario
): SimulationResult {
  const metrics = calculateSystemMetrics(model);
  const series: SimulationPoint[] = [];
  const alerts: string[] = [];

  let doVal = 6.8;
  let tanVal = 0.25;
  let tssVal = 8.0;
  let levelPct = 85;

  for (let m = 0; m <= 60; m += 5) {
    if (scenario === "normal") {
      doVal = 6.7 + Math.sin(m / 10) * 0.15;
      tanVal = 0.24 + (metrics.biofilterCapacityKgDay < metrics.tanProductionKgDay ? m * 0.015 : 0.02);
      tssVal = 7.5 + Math.cos(m / 12) * 0.8;
      levelPct = 85;
    } else if (scenario === "pump_off") {
      doVal = Math.max(3.6, 6.8 - m * 0.045);
      tanVal = 0.25 + m * 0.012;
      tssVal = 8.0 + m * 0.35;
      levelPct = Math.min(99, 85 + m * 0.22); // water rises slightly in sump
    } else if (scenario === "air_off") {
      doVal = Math.max(1.8, 6.8 - m * 0.095);
      tanVal = 0.25 + m * 0.008;
      tssVal = 8.2;
      levelPct = 85;
    } else if (scenario === "power_outage") {
      doVal = Math.max(1.4, 6.8 - m * 0.11);
      tanVal = 0.25 + m * 0.018;
      tssVal = 8.0 + m * 0.4;
      levelPct = 88;
    } else if (scenario === "drum_stop") {
      doVal = Math.max(4.8, 6.8 - m * 0.02);
      tanVal = 0.25 + m * 0.01;
      tssVal = 8.0 + m * 0.85;
      levelPct = Math.max(62, 85 - m * 0.35);
    } else if (scenario === "bio_drop") {
      doVal = 6.3;
      tanVal = 0.25 + m * 0.028;
      tssVal = 9.0;
      levelPct = 85;
    }

    series.push({
      minute: m,
      doMgL: Number(doVal.toFixed(2)),
      tanMgL: Number(tanVal.toFixed(2)),
      tssMgL: Number(tssVal.toFixed(1)),
      waterLevelPct: Number(levelPct.toFixed(1)),
    });
  }

  const last = series[series.length - 1];
  if (last.doMgL < 4.5) {
    alerts.push(`Cảnh báo DO tụt xuống ${last.doMgL} mg/L (< ngưỡng an toàn 4.5 mg/L) tại phút 60.`);
  }
  if (last.tanMgL > 1.0) {
    alerts.push(`Cảnh báo TAN-N vượt ${last.tanMgL} mg/L (> 1.0 mg/L), nguy cơ ngộ độc cá.`);
  }
  if (last.tssMgL > 25) {
    alerts.push(`Cảnh báo cặn lơ lửng TSS đạt ${last.tssMgL} mg/L gây đục nước và nghẹt mang.`);
  }
  if (last.waterLevelPct >= 97) {
    alerts.push("Cảnh báo mực nước bồn bơm tiệm cận ngưỡng tràn (97%+).");
  }

  return {
    scenario,
    scenarioLabel: SCENARIO_LABELS[scenario],
    passed: alerts.length === 0,
    waterBalanceErrorPct: scenario === "normal" ? 0.4 : 1.8,
    alerts,
    series,
  };
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}

