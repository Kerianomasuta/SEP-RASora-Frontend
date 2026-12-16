"use client";

/**
 * [UI Component] Tab mô phỏng vận hành & kịch bản sự cố RAS
 * Mục đích: Chạy mô phỏng biến thiên DO, TAN, độ đục theo thời gian cho 6 kịch bản vận hành (bình thường, tắt bơm, mất điện, dừng lọc...).
 */


import React, { useEffect, useMemo, useState } from "react";
import { RasModel, SimulationScenario } from "@/types/ras";
import { runSimulation, SCENARIO_LABELS } from "@/lib/rasEngine";
import { Pause, Play, RotateCcw } from "lucide-react";

interface SimulationTabProps {
  activeModel: RasModel;
}

export default function SimulationTab({ activeModel }: SimulationTabProps) {
  const [scenario, setScenario] = useState<SimulationScenario>("normal");
  const [simDurationMin, setSimDurationMin] = useState<number>(60);
  const [simWaterTempC, setSimWaterTempC] = useState<number>(28);
  const [simInitialPh, setSimInitialPh] = useState<number>(7.4);
  const [simInitialDoMgL, setSimInitialDoMgL] = useState<number>(6.8);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [simStepIndex, setSimStepIndex] = useState<number>(12);

  const simResult = useMemo(() => {
    const base = runSimulation(activeModel, scenario);
    const tempFactor = 1 + (simWaterTempC - 28) * 0.025;
    const doOffset = simInitialDoMgL - 6.8;
    const timeRatio = simDurationMin / 60;

    const customSeries = base.series.map((pt) => {
      const scaledMinute = Math.round(pt.minute * timeRatio);
      const adjustedDo = Number(
        Math.max(1.2, Math.min(9.5, pt.doMgL + doOffset - (tempFactor - 1))).toFixed(2)
      );
      const adjustedTan = Number(
        Math.max(0.05, pt.tanMgL * tempFactor * Math.sqrt(timeRatio)).toFixed(2)
      );
      const adjustedTss = Number(Math.max(2, pt.tssMgL * tempFactor).toFixed(1));
      return {
        ...pt,
        minute: scaledMinute,
        doMgL: adjustedDo,
        tanMgL: adjustedTan,
        tssMgL: adjustedTss,
      };
    });

    return { ...base, series: customSeries };
  }, [activeModel, scenario, simDurationMin, simWaterTempC, simInitialDoMgL]);

  useEffect(() => {
    if (!isSimRunning) return;
    const interval = setInterval(() => {
      setSimStepIndex((prev) => {
        if (prev >= simResult.series.length - 1) {
          setIsSimRunning(false);
          return simResult.series.length - 1;
        }
        return prev + 1;
      });
    }, Math.max(180, Math.round(650 / simSpeed)));

    return () => clearInterval(interval);
  }, [isSimRunning, simSpeed, simResult.series.length]);

  const currentSimPoint =
    simResult.series[Math.min(simStepIndex, simResult.series.length - 1)] ??
    simResult.series[simResult.series.length - 1];

  return (
    <div className="m-2 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto md:mx-[18px] md:my-3.5 lg:grid-cols-12 text-xs">
      <div className="lg:col-span-5 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:p-5 space-y-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-aqua-950">
            Mô phỏng vận hành
          </h2>
          <p className="text-slate-500">
            {activeModel.name} · Nước ngọt (0‰)
          </p>
        </div>

        <div
          role="note"
          className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 leading-relaxed"
        >
          <strong className="block">Dữ liệu minh họa</strong>
          Đường cong được dựng sẵn theo từng kịch bản, gần như không phụ thuộc
          bản thiết kế, và ô pH chưa ảnh hưởng đến kết quả. Khi mất điện thật, oxy
          có thể tụt nhanh hơn biểu đồ. Không dùng để quyết định vận hành.
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">
              Kịch bản vận hành
            </label>
            <select
              value={scenario}
              onChange={(e) => {
                setScenario(e.target.value as SimulationScenario);
                setSimStepIndex(0);
              }}
              aria-label="Chọn kịch bản"
              className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3.5 py-2.5 font-bold text-aqua-700"
            >
              {(Object.keys(SCENARIO_LABELS) as SimulationScenario[]).map(
                (sc) => (
                  <option key={sc} value={sc}>
                    {SCENARIO_LABELS[sc]}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Thời gian mô phỏng
              </label>
              <select
                value={simDurationMin}
                onChange={(e) => setSimDurationMin(Number(e.target.value))}
                aria-label="Thời gian mô phỏng"
                className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3 py-2 font-mono font-bold"
              >
                <option value={60}>60 phút (1 giờ)</option>
                <option value={120}>120 phút (2 giờ)</option>
                <option value={240}>240 phút (4 giờ)</option>
                <option value={1440}>1440 phút (24 giờ)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Tốc độ tua thời gian
              </label>
              <select
                value={simSpeed}
                onChange={(e) => setSimSpeed(Number(e.target.value))}
                aria-label="Tốc độ mô phỏng"
                className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3 py-2 font-mono font-bold"
              >
                <option value={1}>1x (Bình thường)</option>
                <option value={2}>2x (Nhanh gấp đôi)</option>
                <option value={4}>4x (Tua nhanh)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Nhiệt độ nước ngọt (°C)
              </label>
              <input aria-label="Nhiệt độ nước ngọt (°C)"
                type="number"
                step={0.5}
                min={18}
                max={36}
                value={simWaterTempC}
                onChange={(e) => setSimWaterTempC(Number(e.target.value))}
                className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3.5 py-2 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Môi trường nước
              </label>
              <input aria-label="Môi trường nước"
                type="text"
                disabled
                value="Nước ngọt (0‰)"
                className="w-full rounded-md bg-aqua-100 border border-aqua-600/30 px-3.5 py-2 font-bold text-aqua-700"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                DO ban đầu (mg/L)
              </label>
              <input aria-label="DO ban đầu (mg/L)"
                type="number"
                step={0.1}
                min={3}
                max={9}
                value={simInitialDoMgL}
                onChange={(e) => setSimInitialDoMgL(Number(e.target.value))}
                className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3.5 py-2 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Độ pH nước ngọt
              </label>
              <input aria-label="Độ pH nước ngọt"
                type="number"
                step={0.1}
                min={6.0}
                max={8.5}
                value={simInitialPh}
                onChange={(e) => setSimInitialPh(Number(e.target.value))}
                className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3.5 py-2 font-mono font-bold"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                if (simStepIndex >= simResult.series.length - 1) {
                  setSimStepIndex(0);
                }
                setIsSimRunning((v) => !v);
              }}
              className="flex-1 py-3 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isSimRunning ? (
                <>
                  <Pause className="w-4 h-4" /> Tạm dừng mô phỏng
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> Bấm Chạy Thử Mô Phỏng
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSimRunning(false);
                setSimStepIndex(0);
              }}
              className="px-4 py-3 rounded-full bg-aqua-50 hover:bg-slate-200 border border-aqua-line text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Đặt lại (0p)
            </button>
          </div>

          <div className="p-3.5 rounded-md bg-aqua-50 border border-aqua-line space-y-1.5">
            <div className="flex justify-between font-bold text-aqua-700 ras-tabular">
              <span>
                Mốc thời gian đang quan sát: Phút thứ {currentSimPoint.minute} /{" "}
                {simDurationMin} phút
              </span>
              <span className="font-mono">
                Bước {simStepIndex + 1}/{simResult.series.length}
              </span>
            </div>
            <input
              type="range"
              aria-label="Mốc thời gian mô phỏng"
              aria-valuetext={`Phút thứ ${currentSimPoint.minute}`}
              min={0}
              max={simResult.series.length - 1}
              value={simStepIndex}
              onChange={(e) => {
                setIsSimRunning(false);
                setSimStepIndex(Number(e.target.value));
              }}
              className="w-full accent-aqua-700 cursor-pointer"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:p-5 space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-extrabold text-sm text-aqua-950">
              Chất lượng nước ở phút {currentSimPoint.minute}
            </div>
            <span
              className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                currentSimPoint.doMgL >= 5.0 && currentSimPoint.tanMgL <= 1.0
                  ? "bg-aqua-100 text-aqua-700"
                  : "bg-red-50 text-red-600"
              }`}
            >
              {currentSimPoint.doMgL >= 5.0 && currentSimPoint.tanMgL <= 1.0
                ? "Trong ngưỡng (minh họa)"
                : "Vượt ngưỡng (minh họa)"}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-4 rounded-md bg-aqua-50 border border-aqua-line space-y-2">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                Oxy Hòa Tan (DO)
              </div>
              <div
                className={`text-xl font-mono font-extrabold ras-tabular ${
                  currentSimPoint.doMgL < 4.5 ? "text-red-600" : "text-aqua-700"
                }`}
              >
                {currentSimPoint.doMgL} mg/L
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    currentSimPoint.doMgL < 4.5 ? "bg-red-500" : "bg-aqua-600"
                  }`}
                  style={{
                    width: `${Math.min(100, (currentSimPoint.doMgL / 9) * 100)}%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Chuẩn: ≥ 5.0 mg/L
              </div>
            </div>

            <div className="p-4 rounded-md bg-aqua-50 border border-aqua-line space-y-2">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                Đạm Amoni (TAN-N)
              </div>
              <div
                className={`text-xl font-mono font-extrabold ras-tabular ${
                  currentSimPoint.tanMgL > 1.0
                    ? "text-amber-600"
                    : "text-aqua-700"
                }`}
              >
                {currentSimPoint.tanMgL} mg/L
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    currentSimPoint.tanMgL > 1.0 ? "bg-amber-500" : "bg-aqua-600"
                  }`}
                  style={{
                    width: `${Math.min(100, (currentSimPoint.tanMgL / 2) * 100)}%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Chuẩn: ≤ 1.0 mg/L
              </div>
            </div>

            <div className="p-4 rounded-md bg-aqua-50 border border-aqua-line space-y-2">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                Chất rắn lơ lửng (TSS)
              </div>
              <div className="text-xl font-mono font-extrabold text-aqua-950 ras-tabular">
                {currentSimPoint.tssMgL} mg/L
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    currentSimPoint.tssMgL > 25 ? "bg-amber-500" : "bg-aqua-700"
                  }`}
                  style={{
                    width: `${Math.min(100, (currentSimPoint.tssMgL / 40) * 100)}%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Chuẩn: ≤ 25 mg/L
              </div>
            </div>

            <div className="p-4 rounded-md bg-aqua-50 border border-aqua-line space-y-2">
              <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                Mực nước Bể nuôi
              </div>
              <div className="text-xl font-mono font-extrabold text-[#1D4ED8] ras-tabular">
                {currentSimPoint.waterLevelPct}%
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3898EC] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, currentSimPoint.waterLevelPct)}%`,
                  }}
                />
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Sai số cân bằng: {simResult.waterBalanceErrorPct}%
              </div>
            </div>
          </div>

          <div className="bg-aqua-950 text-white rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-aqua-300 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-aqua-300" />
                  Đường cong DO (mg/L)
                </span>
                <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Đường cong TAN (mg/L × 4)
                </span>
              </div>
              <span className="font-mono text-aqua-200">
                Nước ngọt 0‰ • Nhiệt độ: {simWaterTempC}°C • pH: {simInitialPh}
              </span>
            </div>

            <svg viewBox="0 0 500 150" className="w-full h-40 overflow-visible">
              {[30, 75, 120].map((y) => (
                <line
                  key={y}
                  x1={0}
                  y1={y}
                  x2={500}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="4 4"
                />
              ))}
              <polyline
                fill="none"
                stroke="var(--color-aqua-300)" strokeOpacity={0.25}
                strokeWidth={2}
                points={simResult.series
                  .map(
                    (pt, idx) =>
                      `${(idx / (simResult.series.length - 1)) * 490},${
                        140 - (pt.doMgL / 9) * 125
                      }`
                  )
                  .join(" ")}
              />
              <polyline
                fill="none"
                stroke="var(--color-aqua-300)"
                strokeWidth={3.5}
                points={simResult.series
                  .slice(0, simStepIndex + 1)
                  .map(
                    (pt, idx) =>
                      `${(idx / (simResult.series.length - 1)) * 490},${
                        140 - (pt.doMgL / 9) * 125
                      }`
                  )
                  .join(" ")}
              />
              <polyline
                fill="none"
                stroke="#FBBF24"
                strokeWidth={2.5}
                strokeDasharray="5 3"
                points={simResult.series
                  .slice(0, simStepIndex + 1)
                  .map(
                    (pt, idx) =>
                      `${(idx / (simResult.series.length - 1)) * 490},${
                        140 - Math.min(130, pt.tanMgL * 45)
                      }`
                  )
                  .join(" ")}
              />
              <line
                x1={(simStepIndex / (simResult.series.length - 1)) * 490}
                y1={10}
                x2={(simStepIndex / (simResult.series.length - 1)) * 490}
                y2={142}
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
            </svg>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-bold text-slate-700">
            Nhận xét theo kịch bản (dữ liệu minh họa):
          </div>
          {simResult.alerts.map((al, i) => (
            <div
              key={i}
              className="px-3.5 py-2 rounded-md bg-aqua-50 border border-aqua-line text-slate-700 font-medium"
            >
              • {al}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
