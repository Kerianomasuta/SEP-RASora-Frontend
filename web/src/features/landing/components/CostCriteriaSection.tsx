"use client";

/**
 * [UI Component] Khối tiêu chí chi phí & ước tính quy mô trên Landing Page
 * Mục đích: Hiển thị các hạng mục cấu thành chi phí hệ thống RAS và bộ chọn nhanh quy mô bể (10–90 m³) để ước tính điện năng và đầu tư.
 */


import React, { useState } from "react";
import Link from "next/link";
import {
  calcMonthlyElectricCostVnd,
  COST_CRITERIA,
  formatMillionVnd,
  TANK_SCALE_PRESETS,
  TankScaleKey,
} from "@/data/landingData";

export default function CostCriteriaSection() {
  const [scaleKey, setScaleKey] = useState<TankScaleKey>("20");
  const [tier, setTier] = useState<"standard" | "intensive">("standard");

  const preset =
    TANK_SCALE_PRESETS.find((item) => item.key === scaleKey) ??
    TANK_SCALE_PRESETS[1];
  const estimate = tier === "standard" ? preset.standard : preset.intensive;

  const totalCapexVnd =
    estimate.capexTankVnd +
    estimate.capexFilterVnd +
    estimate.capexUtilityVnd;
  const monthlyElectricVnd = calcMonthlyElectricCostVnd(estimate.powerKw);
  const capexPerM3Vnd = totalCapexVnd / preset.volumeM3;

  const tankPct = Math.round((estimate.capexTankVnd / totalCapexVnd) * 100);
  const filterPct = Math.round((estimate.capexFilterVnd / totalCapexVnd) * 100);
  const utilityPct = Math.max(0, 100 - tankPct - filterPct);

  return (
    <section
      id="gia-thanh"
      className="scroll-mt-20 border-b border-aqua-line bg-white py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-aqua-950">
          Hình dung trước chỉ số, vật liệu & chi phí theo quy mô
        </h2>

        <div className="mt-8 grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Column: 5 Concise Title-Only Pricing Criteria */}
          <div className="lg:col-span-5">
            <h3 className="text-sm font-bold text-aqua-950">
              5 yếu tố RASora quy đổi trực tiếp từ mô hình 3D
            </h3>

            <ul className="mt-4 divide-y divide-aqua-line border-y border-aqua-line">
              {COST_CRITERIA.map((criterion) => (
                <li
                  key={criterion.id}
                  className="flex items-center justify-between gap-3 py-4"
                >
                  <span className="text-sm font-semibold leading-snug text-aqua-950">
                    {criterion.title}
                  </span>
                  <span className="shrink-0 rounded-md bg-aqua-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-aqua-700">
                    {criterion.impactTag}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Column: Interactive Scale & Cost Estimator */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-aqua-line bg-aqua-50 p-5 sm:p-6">
              <div className="flex flex-col gap-3 border-b border-aqua-line pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div
                  className="grid grid-cols-4 gap-1.5 sm:flex"
                  role="tablist"
                  aria-label="Chọn dung tích bể chuẩn"
                >
                  {TANK_SCALE_PRESETS.map((item) => {
                    const active = item.key === scaleKey;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setScaleKey(item.key)}
                        className={`cursor-pointer rounded-lg px-3.5 py-2 text-sm font-bold transition-colors duration-200 ras-tabular ${
                          active
                            ? "bg-aqua-300 text-aqua-950"
                            : "border border-aqua-line bg-white text-aqua-950 hover:border-aqua-600 hover:bg-aqua-100"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="inline-flex self-start rounded-lg border border-aqua-line bg-white p-1 sm:self-auto"
                  role="tablist"
                  aria-label="Chọn cấu hình đầu tư"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tier === "standard"}
                    onClick={() => setTier("standard")}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tier === "standard"
                        ? "bg-aqua-950 text-white"
                        : "text-aqua-800 hover:text-aqua-950"
                    }`}
                  >
                    Tiêu chuẩn
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tier === "intensive"}
                    onClick={() => setTier("intensive")}
                    className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tier === "intensive"
                        ? "bg-aqua-950 text-white"
                        : "text-aqua-800 hover:text-aqua-950"
                    }`}
                  >
                    Mật độ cao
                  </button>
                </div>
              </div>

              {/* Primary Financial Readout */}
              <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-aqua-950 p-5 text-white sm:grid-cols-2">
                <div>
                  <div className="text-xs text-aqua-200">
                    Đầu tư ban đầu (CAPEX)
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tracking-tight text-white ras-tabular sm:text-3xl">
                    {formatMillionVnd(totalCapexVnd)}
                  </div>
                  <div className="mt-0.5 text-xs text-aqua-100 ras-tabular">
                    ~{formatMillionVnd(capexPerM3Vnd)} / m³
                  </div>
                </div>

                <div className="border-t border-white/15 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <div className="text-xs text-aqua-200">
                    Điện vận hành 24/7 (OPEX)
                  </div>
                  <div className="mt-1 text-2xl font-extrabold tracking-tight text-aqua-300 ras-tabular sm:text-3xl">
                    {formatMillionVnd(monthlyElectricVnd)}
                    <span className="text-sm font-medium text-aqua-200">
                      /tháng
                    </span>
                  </div>
                  <div className="mt-0.5 font-mono text-[11px] text-aqua-200 ras-tabular">
                    {estimate.powerKw.toFixed(2)} kW liên tục
                  </div>
                </div>
              </div>

              {/* 4 Key System Numbers */}
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-aqua-line bg-white p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Mặt bằng</div>
                  <div className="mt-0.5 text-sm font-bold text-aqua-950 ras-tabular">
                    {preset.footprintM2} m² ({preset.footprintDims})
                  </div>
                </div>
                <div className="rounded-xl border border-aqua-line bg-white p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Sinh khối</div>
                  <div className="mt-0.5 text-sm font-bold text-aqua-950 ras-tabular">
                    {estimate.biomassKg.toLocaleString("vi-VN")} kg
                  </div>
                </div>
                <div className="rounded-xl border border-aqua-line bg-white p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Lưu lượng</div>
                  <div className="mt-0.5 text-sm font-bold text-aqua-950 ras-tabular">
                    {estimate.flowM3h} m³/h
                  </div>
                </div>
                <div className="rounded-xl border border-aqua-line bg-white p-3">
                  <div className="text-[11px] text-[var(--text-muted)]">Mật độ</div>
                  <div className="mt-0.5 text-sm font-bold text-aqua-950 ras-tabular">
                    {estimate.densityKgM3} kg/m³
                  </div>
                </div>
              </div>

              {/* CAPEX Breakdown Proportion Bar */}
              <div className="mt-3.5 rounded-xl border border-aqua-line bg-white p-4">
                <div
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-aqua-100"
                  aria-label="Tỷ trọng chi phí đầu tư theo nhóm công năng"
                >
                  <div
                    style={{ width: `${tankPct}%` }}
                    className="bg-aqua-700 transition-all duration-300"
                  />
                  <div
                    style={{ width: `${filterPct}%` }}
                    className="bg-aqua-600 transition-all duration-300"
                  />
                  <div
                    style={{ width: `${utilityPct}%` }}
                    className="bg-[#2E86C1] transition-all duration-300"
                  />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                  <div className="flex items-center justify-between sm:block">
                    <div className="flex items-center gap-1.5 text-aqua-800">
                      <span className="h-2.5 w-2.5 rounded-xs bg-aqua-700" />
                      <span>Khu bể nuôi</span>
                    </div>
                    <div className="font-bold text-aqua-950 ras-tabular sm:mt-0.5">
                      {formatMillionVnd(estimate.capexTankVnd)} ({tankPct}%)
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <div className="flex items-center gap-1.5 text-aqua-800">
                      <span className="h-2.5 w-2.5 rounded-xs bg-aqua-600" />
                      <span>Khu lọc cơ học & vi sinh</span>
                    </div>
                    <div className="font-bold text-aqua-950 ras-tabular sm:mt-0.5">
                      {formatMillionVnd(estimate.capexFilterVnd)} ({filterPct}%)
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:block">
                    <div className="flex items-center gap-1.5 text-aqua-800">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#2E86C1]" />
                      <span>Tuần hoàn, Oxy & UV</span>
                    </div>
                    <div className="font-bold text-aqua-950 ras-tabular sm:mt-0.5">
                      {formatMillionVnd(estimate.capexUtilityVnd)} ({utilityPct}
                      %)
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-aqua-line pt-4">
                <span className="text-[11px] text-[var(--text-muted)]">
                  Mức đầu tư tham khảo theo quy mô
                </span>
                <Link
                  href="/designer"
                  className="inline-flex shrink-0 items-center justify-center rounded-xl bg-aqua-300 px-5 py-2.5 text-sm font-semibold text-aqua-950 transition-colors duration-200 hover:bg-aqua-400"
                >
                  Lập dự toán 3D trên RASora
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
