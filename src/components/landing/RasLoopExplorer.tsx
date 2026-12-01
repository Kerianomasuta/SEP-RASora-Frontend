"use client";

import React, { useState } from "react";
import { RAS_STAGES, RasStageId } from "@/data/landingData";
import { Check, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

export default function RasLoopExplorer() {
  const [selectedStageId, setSelectedStageId] =
    useState<RasStageId>("fish_tank");

  const activeIndex = RAS_STAGES.findIndex((s) => s.id === selectedStageId);
  const activeStage = RAS_STAGES[activeIndex] ?? RAS_STAGES[0];

  const handleStepNav = (delta: number) => {
    const nextIdx =
      (activeIndex + delta + RAS_STAGES.length) % RAS_STAGES.length;
    setSelectedStageId(RAS_STAGES[nextIdx].id);
  };

  return (
    <section
      id="thanh-phan"
      className="scroll-mt-20 border-b border-[#DCE7E3] bg-[#F4F8F6] py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#0C2A21]">
            Cấu trúc vòng tuần hoàn 6 công đoạn
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleStepNav(-1)}
              aria-label="Công đoạn trước"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE7E3] bg-white text-[#0C2A21] transition-colors hover:bg-[#E8F6F2]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleStepNav(1)}
              aria-label="Công đoạn tiếp theo"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE7E3] bg-white text-[#0C2A21] transition-colors hover:bg-[#E8F6F2]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Interactive 6-Stage Conceptual Flow (No verbose hardware SKU catalog) */}
        <div className="mt-6 rounded-2xl border border-[#DCE7E3] bg-white p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE7E3] pb-3.5 text-xs font-semibold text-[#164A3B] sm:text-sm">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 shrink-0 text-[#28947C]" />
              <span>
                Khu nuôi → Lọc cơ học → Lọc sinh học → Khử khí CO₂ → Làm giàu
                Oxy → Khử trùng & hoàn lưu
              </span>
            </div>
            <span className="text-xs font-medium text-[#5D726A]">
              2 khu vực chính: Khu nuôi & Khu xử lý nước
            </span>
          </div>

          {/* 6 Stage Selector Buttons */}
          <div
            className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
            role="tablist"
            aria-label="6 công đoạn hệ thống RAS"
          >
            {RAS_STAGES.map((stage) => {
              const isSelected = stage.id === activeStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedStageId(stage.id)}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors duration-200 ${
                    isSelected
                      ? "border-[#164A3B] bg-[#0C2A21] text-white"
                      : "border-[#DCE7E3] bg-[#FAFDFC] text-[#0C2A21] hover:border-[#28947C] hover:bg-[#EBF7F3]/60"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ras-tabular ${
                        isSelected
                          ? "bg-[#28947C] text-white"
                          : "bg-[#E8F6F2] text-[#164A3B]"
                      }`}
                    >
                      {stage.step}
                    </span>
                    <span
                      className={`text-[10px] font-medium ${
                        isSelected ? "text-[#9DF2DE]" : "text-[#5D726A]"
                      }`}
                    >
                      {stage.zone}
                    </span>
                  </div>
                  <div className="mt-2 text-sm font-bold leading-snug">
                    {stage.name}
                  </div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      isSelected ? "text-[#A9CCC1]" : "text-[#5D726A]"
                    }`}
                  >
                    {stage.englishName}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Clean Role Summary for Selected Stage */}
          <div className="mt-6 flex flex-col justify-between gap-5 border-t border-[#DCE7E3] pt-5 lg:flex-row lg:items-start">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="text-lg font-bold text-[#0C2A21] sm:text-xl">
                  {activeStage.step}. {activeStage.name}
                </h3>
                <span className="rounded-md bg-[#E8F6F2] px-2.5 py-0.5 text-xs font-semibold text-[#164A3B]">
                  {activeStage.roleTag}
                </span>
              </div>

              <ul className="space-y-2">
                {activeStage.keyPoints.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm font-medium text-[#1F342D]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#28947C]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex shrink-0 flex-col gap-2.5 lg:items-end">
              {activeStage.formula && (
                <div className="rounded-lg bg-[#0C2A21] px-4 py-2.5 font-mono text-sm font-semibold text-[#9DF2DE]">
                  {activeStage.formula}
                </div>
              )}

              {activeStage.capacities && (
                <div className="flex flex-wrap gap-2">
                  {activeStage.capacities.map((cap) => (
                    <span
                      key={cap}
                      className="rounded-lg border border-[#2E86C1]/30 bg-[#EFF7FC] px-3 py-1.5 font-mono text-xs font-semibold text-[#155682]"
                    >
                      Bể {cap}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
