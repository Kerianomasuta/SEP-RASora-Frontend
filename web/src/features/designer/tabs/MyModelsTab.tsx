"use client";

/**
 * [UI Component] Tab quản lý danh sách mô hình của Designer
 * Mục đích: Cho phép tạo mới, mở, nhân bản, xuất JSON hoặc xóa các bản thiết kế RAS đang lưu trong phiên làm việc.
 */


import React, { useState } from "react";
import { RasModel } from "@/types/ras";
import { calculateSystemMetrics } from "@/lib/rasEngine";
import { ChevronDown, ChevronUp, Copy, Download, Plus } from "lucide-react";

interface MyModelsTabProps {
  models: RasModel[];
  activeModelId: string;
  onCreateModel: () => void;
  onOpenModel: (model: RasModel) => void;
  onDuplicateModel: (model: RasModel) => void;
  onExportModelJson: (model: RasModel) => void;
}

export default function MyModelsTab({
  models,
  activeModelId,
  onCreateModel,
  onOpenModel,
  onDuplicateModel,
  onExportModelJson,
}: MyModelsTabProps) {
  const [expandedModelCardId, setExpandedModelCardId] = useState<string | null>(
    activeModelId
  );

  return (
    <div className="m-2 min-h-0 flex-1 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:mx-[18px] md:my-3.5 md:p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-aqua-950">
            Mô hình của tôi ({models.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={onCreateModel}
          className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tạo mô hình
        </button>
      </div>

      <div className="space-y-2">
        {models.map((m) => {
          const mMetrics = calculateSystemMetrics(m);
          const isCurrent = m.id === activeModelId;
          const isExpanded = expandedModelCardId === m.id;

          return (
            <div
              key={m.id}
              className={`rounded-lg border overflow-hidden transition ${
                isCurrent
                  ? "bg-aqua-50 border-aqua-600"
                  : "bg-aqua-50 border-aqua-line"
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedModelCardId(
                    expandedModelCardId === m.id ? null : m.id
                  )
                }
                aria-expanded={isExpanded}
                className="w-full p-4 flex flex-wrap gap-2 items-center justify-between text-left hover:bg-aqua-100/50 transition cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-aqua-950">
                    {m.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      m.status === "released"
                        ? "bg-aqua-100 text-aqua-700"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {m.status === "released" ? "Đã phát hành" : "Bản nháp"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-slate-600">
                    Cập nhật: {m.updatedAt}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-600" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="p-4 bg-white border-t border-aqua-line flex flex-wrap items-center justify-between gap-4 ras-animate-in">
                  <div className="flex flex-wrap items-center gap-6 text-slate-600 ras-tabular">
                    <div>
                      <strong>Loài cá nước ngọt:</strong> {m.fishLoad.species}
                    </div>
                    <div>
                      <strong>Tổng thể tích:</strong>{" "}
                      <span className="font-mono font-bold text-aqua-700">
                        {mMetrics.totalWaterVolumeM3.toFixed(1)} m³
                      </span>
                    </div>
                    <div>
                      <strong>Sinh khối mục tiêu:</strong>{" "}
                      <span className="font-mono font-bold text-aqua-700">
                        {m.fishLoad.targetBiomassKg} kg
                      </span>
                    </div>
                    <div>
                      <strong>Số cụm thiết bị:</strong> {m.equipments.length}{" "}
                      thiết bị • {m.pipes.length} ống
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenModel(m)}
                      className="px-4 py-2 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold cursor-pointer"
                    >
                      {isCurrent ? "Đang mở thiết kế" : "Mở bản thiết kế"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateModel(m)}
                      title="Nhân bản thiết kế"
                      className="p-2 rounded-full bg-aqua-50 border border-aqua-line hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportModelJson(m)}
                      title="Xuất file JSON"
                      className="p-2 rounded-full bg-aqua-50 border border-aqua-line hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
