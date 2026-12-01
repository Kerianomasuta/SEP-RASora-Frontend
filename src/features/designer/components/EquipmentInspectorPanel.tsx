"use client";

import React, { useState } from "react";
import { AiFinding, RasEquipment } from "@/types/ras";
import {
  calcEquipmentWaterVolume,
  formatVnd,
  SystemMetrics,
} from "@/lib/rasEngine";
import { ChevronDown, ChevronUp, Copy, Trash2 } from "lucide-react";

interface EquipmentInspectorPanelProps {
  selectedEquipment: RasEquipment | null;
  metrics: SystemMetrics;
  findings: AiFinding[];
  blockingCount: number;
  activeTab: "properties" | "analysis";
  isFullscreen: boolean;
  onChangeTab: (tab: "properties" | "analysis") => void;
  onUpdateField: <K extends keyof RasEquipment>(
    id: string,
    field: K,
    value: RasEquipment[K]
  ) => void;
  onDuplicateEquipment: (eq: RasEquipment) => void;
  onDeleteEquipment: (id: string) => void;
  onAutoFixBlocking: () => void;
  onSelectFindingTarget: (targetId: string) => void;
}

export default function EquipmentInspectorPanel({
  selectedEquipment,
  metrics,
  findings,
  blockingCount,
  activeTab,
  isFullscreen,
  onChangeTab,
  onUpdateField,
  onDuplicateEquipment,
  onDeleteEquipment,
  onAutoFixBlocking,
  onSelectFindingTarget,
}: EquipmentInspectorPanelProps) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    size: true,
    pos: false,
    tech: true,
  });

  return (
    <aside
      className={
        isFullscreen
          ? "w-80 shrink-0 bg-white border-l border-[#E2EAE7] p-4 flex flex-col justify-between overflow-hidden text-xs ras-animate-in"
          : "w-80 shrink-0 ras-card rounded-3xl p-4 flex flex-col justify-between overflow-hidden text-xs"
      }
    >
      <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F7F5] rounded-2xl border border-[#E2EAE7] shrink-0 mb-3">
        <button
          type="button"
          onClick={() => onChangeTab("properties")}
          className={`py-2 rounded-xl font-extrabold transition cursor-pointer ${
            activeTab === "properties"
              ? "bg-white text-[#184A38] shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Thuộc tính thiết bị
        </button>
        <button
          type="button"
          onClick={() => onChangeTab("analysis")}
          className={`py-2 rounded-xl font-extrabold transition cursor-pointer ${
            activeTab === "analysis"
              ? "bg-white text-[#184A38] shadow-xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          Phân tích hệ ({findings.length})
        </button>
      </div>

      {activeTab === "properties" && selectedEquipment && (
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          <div className="p-3.5 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Thiết bị đang chọn
              </div>
              <div className="font-extrabold text-sm text-[#0F1E18] mt-0.5">
                {selectedEquipment.name}
              </div>
              <div className="font-mono text-[11px] font-bold text-[#184A38] mt-0.5 ras-tabular">
                {selectedEquipment.sku} • {formatVnd(selectedEquipment.unitPrice)}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDuplicateEquipment(selectedEquipment)}
                title="Nhân bản thiết bị"
                className="p-2 rounded-xl bg-white border border-[#E2EAE7] hover:border-[#2EB89A] hover:text-[#184A38] text-slate-600 transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteEquipment(selectedEquipment.id)}
                title="Xóa thiết bị"
                className="p-2 rounded-xl bg-white border border-[#E2EAE7] hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenGroups((p) => ({ ...p, size: !p.size }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
            >
              <span>1. Thông tin & Kích thước</span>
              {openGroups.size ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.size && (
              <div className="p-3.5 bg-white border-t border-[#E5ECE9] space-y-3">
                <div>
                  <label className="block text-slate-500 mb-1">
                    Tên hiển thị trên bản vẽ 2D/3D
                  </label>
                  <input
                    type="text"
                    value={selectedEquipment.name}
                    onChange={(e) =>
                      onUpdateField(selectedEquipment.id, "name", e.target.value)
                    }
                    className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-2 font-bold text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-500 mb-1">
                      Đường kính / Rộng (m)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.4}
                      max={10}
                      value={selectedEquipment.width}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        onUpdateField(selectedEquipment.id, "width", v);
                        if (
                          selectedEquipment.type === "round_tank" ||
                          selectedEquipment.type === "nursery_tank"
                        ) {
                          onUpdateField(selectedEquipment.id, "length", v);
                        }
                      }}
                      className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">
                      Chiều dài (m)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.4}
                      max={10}
                      value={selectedEquipment.length}
                      onChange={(e) =>
                        onUpdateField(
                          selectedEquipment.id,
                          "length",
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">
                      Chiều cao thành (m)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.4}
                      max={5}
                      value={selectedEquipment.height}
                      onChange={(e) =>
                        onUpdateField(
                          selectedEquipment.id,
                          "height",
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-500 mb-1">
                      Mực nước (m)
                    </label>
                    <input
                      type="number"
                      step={0.05}
                      min={0}
                      max={selectedEquipment.height}
                      value={selectedEquipment.waterLevel}
                      onChange={(e) =>
                        onUpdateField(
                          selectedEquipment.id,
                          "waterLevel",
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[#184A38] font-bold mb-1">
                    <span>Cao độ đáy +Z (m) [Tự chảy]</span>
                    <span className="font-mono ras-tabular">
                      +{selectedEquipment.elevation}m
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={selectedEquipment.elevation}
                    onChange={(e) =>
                      onUpdateField(
                        selectedEquipment.id,
                        "elevation",
                        Number(e.target.value)
                      )
                    }
                    className="w-full accent-[#184A38] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenGroups((p) => ({ ...p, pos: !p.pos }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
            >
              <span>2. Vị trí trên mặt bằng (X, Y, Xoay)</span>
              {openGroups.pos ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.pos && (
              <div className="p-3.5 bg-white border-t border-[#E5ECE9] grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-slate-500 mb-1">Tọa độ X</label>
                  <input
                    type="number"
                    step={0.1}
                    value={selectedEquipment.x}
                    onChange={(e) =>
                      onUpdateField(
                        selectedEquipment.id,
                        "x",
                        Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Tọa độ Y</label>
                  <input
                    type="number"
                    step={0.1}
                    value={selectedEquipment.y}
                    onChange={(e) =>
                      onUpdateField(
                        selectedEquipment.id,
                        "y",
                        Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">Góc (°)</label>
                  <input
                    type="number"
                    step={15}
                    value={selectedEquipment.rotation}
                    onChange={(e) =>
                      onUpdateField(
                        selectedEquipment.id,
                        "rotation",
                        Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenGroups((p) => ({ ...p, tech: !p.tech }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
            >
              <span>3. Thông số Vận hành & Kỹ thuật</span>
              {openGroups.tech ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.tech && (
              <div className="p-3.5 bg-white border-t border-[#E5ECE9] space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-slate-500 mb-1">
                      Công suất điện (W)
                    </label>
                    <input
                      type="number"
                      step={50}
                      value={selectedEquipment.powerW}
                      onChange={(e) =>
                        onUpdateField(
                          selectedEquipment.id,
                          "powerW",
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  {(selectedEquipment.type === "water_pump" ||
                    selectedEquipment.type === "drum_filter") && (
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Lưu lượng (m³/h)
                      </label>
                      <input
                        type="number"
                        step={1}
                        value={selectedEquipment.flowCapacityM3h ?? 20}
                        onChange={(e) =>
                          onUpdateField(
                            selectedEquipment.id,
                            "flowCapacityM3h",
                            Number(e.target.value)
                          )
                        }
                        className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                      />
                    </div>
                  )}

                  {selectedEquipment.type === "biofilter" && (
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Giá thể Kaldnes (m³)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        value={selectedEquipment.mediaVolumeM3 ?? 1.2}
                        onChange={(e) =>
                          onUpdateField(
                            selectedEquipment.id,
                            "mediaVolumeM3",
                            Number(e.target.value)
                          )
                        }
                        className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                      />
                    </div>
                  )}

                  {(selectedEquipment.type === "aerator" ||
                    selectedEquipment.type === "oxygen_cone") && (
                    <div>
                      <label className="block text-slate-500 mb-1">
                        Cấp Oxy (kg O₂/ngày)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        value={selectedEquipment.oxygenSupplyKgDay ?? 5.5}
                        onChange={(e) =>
                          onUpdateField(
                            selectedEquipment.id,
                            "oxygenSupplyKgDay",
                            Number(e.target.value)
                          )
                        }
                        className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                      />
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[#EAF7F3] border border-[#2EB89A]/30 flex items-center justify-between ras-tabular">
                  <span className="font-bold text-[#184A38]">
                    Thể tích nước hữu dụng
                  </span>
                  <span className="font-mono text-base font-extrabold text-[#184A38]">
                    {calcEquipmentWaterVolume(selectedEquipment).toFixed(3)} m³
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "analysis" && (
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 ras-tabular">
          <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
            <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
              1. Phân tích Thủy lực & Tuần hoàn
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Lưu lượng bơm tổng:</span>
              <strong className="font-mono text-slate-900">
                {metrics.estimatedFlowM3h.toFixed(1)} m³/h
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tần suất tuần hoàn bể:</span>
              <strong className="font-mono text-[#184A38]">
                {metrics.recirculationTurnsPerHour.toFixed(2)} vòng/giờ
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng tổn thất cột áp:</span>
              <strong className="font-mono text-slate-900">
                {metrics.headLossM.toFixed(2)} m
              </strong>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
            <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
              2. Cân bằng Vi sinh (TAN/NO₂) & Oxy
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">
                Phát thải TAN / Khả năng lọc:
              </span>
              <strong className="font-mono text-slate-900">
                {(metrics.tanProductionKgDay * 1000).toFixed(0)}g /{" "}
                {(metrics.biofilterCapacityKgTanDay * 1000).toFixed(0)}g
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Nhu cầu O₂ / Cấp O₂:</span>
              <strong className="font-mono text-slate-900">
                {metrics.oxygenDemandKgDay.toFixed(1)} /{" "}
                {metrics.oxygenSupplyKgDay.toFixed(1)} kg/ngày
              </strong>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
            <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
              3. Điện năng & Dự toán Thiết bị
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Điện tiêu thụ mỗi ngày:</span>
              <strong className="font-mono text-slate-900">
                {metrics.dailyKwh.toFixed(1)} kWh/ngày
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Chi phí điện hàng tháng:</span>
              <strong className="font-mono text-slate-900">
                {formatVnd(metrics.monthlyElectricCostVnd)}
              </strong>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-[#E5ECE9]">
              <span className="font-bold text-[#184A38]">
                Tổng giá trị thiết bị (BOM):
              </span>
              <strong className="font-mono text-[#184A38]">
                {formatVnd(metrics.totalBomCostVnd)}
              </strong>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
                4. AI Design Verifier ({findings.length})
              </span>
              {blockingCount > 0 && (
                <button
                  type="button"
                  onClick={onAutoFixBlocking}
                  className="px-2.5 py-1 rounded-full bg-[#184A38] text-white font-bold text-[10px] cursor-pointer"
                >
                  Tự sửa lỗi
                </button>
              )}
            </div>
            {findings.map((f) => (
              <div
                key={f.id}
                onClick={() => {
                  if (f.targetId) onSelectFindingTarget(f.targetId);
                }}
                className={`p-3 rounded-2xl border space-y-1 cursor-pointer ${
                  f.severity === "blocking"
                    ? "bg-red-50/70 border-red-200 text-red-950"
                    : "bg-[#F8FAF9] border-[#E5ECE9] text-slate-700"
                }`}
              >
                <div className="font-bold">{f.title}</div>
                <div className="text-[11px] opacity-80">{f.suggestionText}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
