"use client";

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
    null
  );

  return (
    <div className="flex-1 overflow-y-auto ras-card rounded-3xl p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#11241D]">
            Mô hình RAS của tôi ({models.length} bản thiết kế nước ngọt)
          </h2>
          <p className="text-slate-500">
            Bấm vào tên từng bản thiết kế để xem thông số chi tiết hoặc mở lên
            chỉnh sửa
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateModel}
          className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Tạo mô hình RAS mới
        </button>
      </div>

      <div className="space-y-3">
        {models.map((m) => {
          const mMetrics = calculateSystemMetrics(m);
          const isCurrent = m.id === activeModelId;
          const isExpanded = expandedModelCardId === m.id || isCurrent;

          return (
            <div
              key={m.id}
              className={`rounded-3xl border overflow-hidden transition ${
                isCurrent
                  ? "bg-[#F2F9F6] border-[#2EB89A]"
                  : "bg-[#F8FAF9] border-[#E5ECE9]"
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedModelCardId(
                    expandedModelCardId === m.id ? null : m.id
                  )
                }
                className="w-full p-5 flex items-center justify-between text-left hover:bg-[#EAF7F3]/50 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-sm text-[#11241D]">
                    {m.name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      m.status === "released"
                        ? "bg-[#EAF7F3] text-[#184A38]"
                        : "bg-amber-50 text-amber-800 border border-amber-200"
                    }`}
                  >
                    {m.status === "released" ? "Đã phát hành" : "Bản nháp"}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-slate-400">
                    Cập nhật: {m.updatedAt}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="p-5 bg-white border-t border-[#E5ECE9] flex flex-wrap items-center justify-between gap-4 ras-animate-in">
                  <div className="flex flex-wrap items-center gap-6 text-slate-600 ras-tabular">
                    <div>
                      <strong>Loài cá nước ngọt:</strong> {m.fishLoad.species}
                    </div>
                    <div>
                      <strong>Tổng thể tích:</strong>{" "}
                      <span className="font-mono font-bold text-[#184A38]">
                        {mMetrics.totalWaterVolumeM3.toFixed(1)} m³
                      </span>
                    </div>
                    <div>
                      <strong>Sinh khối mục tiêu:</strong>{" "}
                      <span className="font-mono font-bold text-[#184A38]">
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
                      className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold cursor-pointer"
                    >
                      {isCurrent ? "Đang mở thiết kế" : "Mở bản thiết kế"}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateModel(m)}
                      title="Nhân bản thiết kế"
                      className="p-2 rounded-full bg-[#F5F8F7] border border-[#E5ECE9] hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportModelJson(m)}
                      title="Xuất file JSON"
                      className="p-2 rounded-full bg-[#F5F8F7] border border-[#E5ECE9] hover:bg-slate-200 text-slate-700 cursor-pointer"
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
