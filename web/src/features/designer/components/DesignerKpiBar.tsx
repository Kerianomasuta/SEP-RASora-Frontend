"use client";

/**
 * [UI Component] Thanh chỉ số kỹ thuật & điều hướng tab của Designer
 * Mục đích: Hiển thị các KPI thời gian thực (thể tích nước, mật độ, DO, TAN, điện năng, lỗi AI) và chuyển giữa 5 tab làm việc của Designer.
 */


import React, { useState } from "react";
import { RasModel } from "@/types/ras";
import { SystemMetrics } from "@/lib/rasEngine";
import {
  Activity,
  Box,
  ChartNoAxesCombined,
  ChevronDown,
  DraftingCompass,
  Droplets,
  Fish,
  FlaskConical,
  Settings2,
  ShieldCheck,
  Waves,
} from "lucide-react";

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
  const [showMetrics, setShowMetrics] = useState(false);
  const tabs = [
    { key: "design", label: "Bản vẽ", icon: DraftingCompass },
    { key: "my_models", label: "Mô hình", icon: Box, count: modelsCount },
    { key: "config", label: "Cấu hình nuôi", icon: Settings2 },
    { key: "simulation", label: "Mô phỏng", icon: Activity },
    {
      key: "versions",
      label: "Kiểm định & phiên bản",
      icon: ShieldCheck,
      count: `${findingsCount} / ${releasesCount}`,
    },
  ] as const;
  const indicators = [
    {
      label: "Thể tích nước",
      icon: Waves,
      value: metrics.totalWaterVolumeM3.toFixed(1),
      unit: "m³",
      detail: `Bể nuôi ${metrics.tankWaterVolumeM3.toFixed(1)} · Khu lọc ${metrics.treatmentWaterVolumeM3.toFixed(1)} m³`,
    },
    {
      label: "Sinh khối nuôi",
      icon: Fish,
      value: metrics.targetBiomassKg,
      unit: "kg",
      detail: `${(metrics.targetBiomassKg / Math.max(1, metrics.tankWaterVolumeM3)).toFixed(1)} kg/m³ · ${activeModel.fishLoad.species}`,
    },
    {
      label: "Lưu lượng tuần hoàn",
      icon: Droplets,
      value: metrics.estimatedFlowM3h.toFixed(1),
      unit: "m³/h",
      detail: `${metrics.recirculationTurnsPerHour.toFixed(1)} vòng/giờ · ${blockingCount ? `${blockingCount} lỗi chặn` : "Không có lỗi chặn"}`,
      alert: blockingCount > 0,
    },
    {
      label: "Phát thải TAN",
      icon: FlaskConical,
      value: (metrics.tanProductionKgDay * 1000).toFixed(1),
      unit: "g/ngày",
      detail: `Thức ăn ${metrics.dailyFeedKg.toFixed(1)} kg/ngày · Lọc ${(metrics.biofilterCapacityKgTanDay * 1000).toFixed(0)} g/ngày`,
    },
  ];
  return (
    <div className="shrink-0 bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-3 sm:px-5">
        <nav
          aria-label="Không gian Designer"
          className="hidden min-w-0 gap-5 overflow-x-auto md:flex"
        >
          {tabs.map(({ key, icon: Icon, label, ...tab }) => (
            <button
              key={key}
              type="button"
              aria-current={activeTab === key ? "page" : undefined}
              onClick={() => onSelectTab(key)}
              className={`flex shrink-0 items-center gap-2 border-b-2 py-3 text-xs font-bold transition-colors ${activeTab === key ? "border-[var(--brand-primary)] text-[var(--brand-primary)]" : "border-transparent text-slate-600 hover:text-[var(--brand-primary)]"}`}
            >
              <Icon size={15} />
              {label}
              {"count" in tab && (
                <span className="text-[11px] font-medium tabular-nums text-slate-600">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
        <select
          aria-label="Không gian Designer"
          value={activeTab}
          onChange={(e) => onSelectTab(e.target.value as DesignerTabKey)}
          className="my-1 min-h-11 min-w-0 max-w-[65%] bg-white text-sm font-bold md:hidden"
        >
          {tabs.map((tab) => (
            <option key={tab.key} value={tab.key}>
              {tab.label}
              {"count" in tab && ` (${tab.count})`}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-expanded={showMetrics}
          aria-controls="designer-metrics"
          onClick={() => setShowMetrics((v) => !v)}
          className="flex min-h-11 items-center gap-1.5 whitespace-nowrap text-xs font-semibold md:hidden"
        >
          <ChartNoAxesCombined size={15} /> Chỉ số{" "}
          <ChevronDown size={13} className={showMetrics ? "rotate-180" : ""} />
        </button>
      </div>
      <dl
        id="designer-metrics"
        className={`${showMetrics ? "grid" : "hidden"} grid-cols-2 gap-y-3 border-b border-[var(--border-subtle)] py-3 md:grid md:grid-cols-4`}
      >
        {indicators.map(({ label, icon: Icon, value, unit, detail, alert }) => (
          <div
            key={label}
            className="min-w-0 border-l border-[var(--border-subtle)] px-3 first:border-l-0 sm:px-5"
          >
            <dt className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
              <Icon size={14} />
              {label}
            </dt>
            <dd className="my-0.5 text-[23px] font-bold leading-tight tracking-tight tabular-nums">
              {value}{" "}
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {unit}
              </span>
            </dd>
            <dd
              className={`text-[11px] leading-snug ${alert ? "text-red-700" : "text-[var(--text-muted)]"}`}
            >
              {detail}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
