"use client";

import React from "react";
import { RasModel } from "@/types/ras";
import { SystemMetrics } from "@/lib/rasEngine";
import { Activity, Gauge, Sparkles, Waves } from "lucide-react";

export type DesignerTabKey =
  | "design"
  | "my_models"
  | "config"
  | "simulation"
  | "versions";

interface DesignerKpiBarProps {
  activeModel: RasModel;
  metrics: SystemMetrics;
  blockingCount: number;
  findingsCount: number;
  modelsCount: number;
  releasesCount: number;
  activeTab: DesignerTabKey;
  onSelectTab: (tab: DesignerTabKey) => void;
}

export default function DesignerKpiBar({
  activeModel,
  metrics,
  blockingCount,
  findingsCount,
  modelsCount,
  releasesCount,
  activeTab,
  onSelectTab,
}: DesignerKpiBarProps) {
  return (
    <div className="shrink-0 space-y-3.5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              1. Thể tích nước hệ thống
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
              <Waves className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
            {metrics.totalWaterVolumeM3.toFixed(1)}{" "}
            <span className="text-base font-bold text-slate-400">m³</span>
          </div>
          <div className="text-xs text-slate-500 leading-relaxed ras-tabular">
            Bể nuôi:{" "}
            <strong className="text-[#184A38]">
              {metrics.tankWaterVolumeM3.toFixed(1)} m³
            </strong>{" "}
            · Khu lọc:{" "}
            <strong className="text-slate-700">
              {metrics.treatmentWaterVolumeM3.toFixed(1)} m³
            </strong>
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              2. Sinh khối & Mật độ nuôi
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
              <Gauge className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
            {metrics.targetBiomassKg}{" "}
            <span className="text-base font-bold text-slate-400">kg</span>
          </div>
          <div className="text-xs text-slate-500 leading-relaxed truncate ras-tabular">
            Mật độ:{" "}
            <strong className="text-[#184A38]">
              {(
                metrics.targetBiomassKg / Math.max(1, metrics.tankWaterVolumeM3)
              ).toFixed(1)}{" "}
              kg/m³
            </strong>{" "}
            · {activeModel.fishLoad.species}
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              3. Lưu lượng tuần hoàn & AI
            </span>
            <span
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                blockingCount === 0
                  ? "bg-[#EAF7F3] text-[#184A38]"
                  : "bg-red-50 text-red-600"
              }`}
            >
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
            {metrics.estimatedFlowM3h.toFixed(1)}{" "}
            <span className="text-base font-bold text-slate-400">m³/h</span>
          </div>
          <div
            className={`text-xs font-bold leading-relaxed flex items-center gap-1.5 ras-tabular ${
              blockingCount === 0 ? "text-[#18794E]" : "text-red-600"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                blockingCount === 0 ? "bg-[#2EB89A]" : "bg-red-500"
              }`}
            />
            {metrics.recirculationTurnsPerHour.toFixed(1)} vòng/giờ ·{" "}
            {blockingCount === 0
              ? "AI đã duyệt chuẩn"
              : `${blockingCount} lỗi chặn cần sửa`}
          </div>
        </div>

        <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              4. Thức ăn & Phát thải Đạm (TAN)
            </span>
            <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
          </div>
          <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
            {(metrics.tanProductionKgDay * 1000).toFixed(1)}{" "}
            <span className="text-base font-bold text-slate-400">g/ngày</span>
          </div>
          <div className="text-xs text-slate-500 leading-relaxed ras-tabular">
            Thức ăn:{" "}
            <strong className="text-[#184A38]">
              {metrics.dailyFeedKg.toFixed(1)} kg/ngày
            </strong>{" "}
            · Lọc VS:{" "}
            <strong className="text-slate-700">
              {(metrics.biofilterCapacityKgTanDay * 1000).toFixed(0)} g/ngày
            </strong>
          </div>
        </div>
      </div>

      <div className="w-full bg-white rounded-2xl p-1.5 border border-[#E2EAE7] shadow-2xs">
        <div className="grid grid-cols-5 gap-1 w-full">
          {(
            [
              ["design", "01 · Thiết kế 2D/3D"],
              ["my_models", `02 · Mô hình RAS của tôi (${modelsCount})`],
              ["config", "03 · Cấu hình nuôi & Mặt bằng"],
              ["simulation", "04 · Mô phỏng theo thời gian"],
              [
                "versions",
                `05 · Kiểm định AI (${findingsCount}) & Phiên bản (${releasesCount})`,
              ],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition text-center relative cursor-pointer truncate ${
                activeTab === key
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-500 hover:text-[#184A38] hover:bg-[#F4F8F6]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
