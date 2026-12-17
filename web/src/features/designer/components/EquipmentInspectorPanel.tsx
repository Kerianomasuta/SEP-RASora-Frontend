"use client";

/**
 * [UI Component] Bảng thuộc tính thiết bị đang chọn (Inspector)
 * Mục đích: Cho phép chỉnh sửa kích thước, công suất, thông số kỹ thuật, nhân bản hoặc xóa thiết bị đang được chọn trong không gian thiết kế.
 */


import React, { useState } from "react";
import styles from "../DesignerWorkspace.module.css";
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
    <aside className={styles.sidebar} aria-label="Thông số hệ thống">
      <h2 className={styles.panelTitle}>Thông số</h2>
      <div className={styles.sections}>
        <button
          type="button"
          onClick={() => onChangeTab("properties")}
          aria-pressed={activeTab === "properties"}
        >
          Thuộc tính
        </button>
        <button
          type="button"
          onClick={() => onChangeTab("analysis")}
          aria-pressed={activeTab === "analysis"}
        >
          Phân tích <small>{findings.length}</small>
        </button>
      </div>

      {activeTab === "properties" && !selectedEquipment && (
        <p className="p-4 text-sm text-slate-600 leading-relaxed">
          Chưa chọn thiết bị nào. Bấm vào một thiết bị trên bản vẽ (hoặc dùng
          phím Tab rồi Enter) để xem và sửa thuộc tính.
        </p>
      )}
      {activeTab === "properties" && selectedEquipment && (
        <div className="flex-1 overflow-y-auto space-y-3 p-3">
          <div className="p-3.5 rounded-lg bg-aqua-50 border border-aqua-line flex items-center justify-between">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                Thiết bị đang chọn
              </div>
              <div className="font-extrabold text-sm text-aqua-950 mt-0.5">
                {selectedEquipment.name}
              </div>
              <div className="font-mono text-[11px] font-bold text-aqua-700 mt-0.5 ras-tabular">
                {selectedEquipment.sku} • {formatVnd(selectedEquipment.unitPrice)}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onDuplicateEquipment(selectedEquipment)}
                title="Nhân bản thiết bị"
                className="p-2 rounded-md bg-white border border-aqua-line hover:border-aqua-600 hover:text-aqua-700 text-slate-600 transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteEquipment(selectedEquipment.id)}
                title="Xóa thiết bị"
                className="p-2 rounded-md bg-white border border-aqua-line hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-600 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-lg bg-aqua-50 border border-aqua-line overflow-hidden">
            <button
              type="button"
              aria-expanded={openGroups.size}
              onClick={() => setOpenGroups((p) => ({ ...p, size: !p.size }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-bold text-xs text-aqua-700 cursor-pointer"
            >
              <span>Thông tin & kích thước</span>
              {openGroups.size ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.size && (
              <div className="p-3.5 bg-white border-t border-aqua-line space-y-3">
                <div>
                  <label htmlFor="designer-name" className="block text-slate-500 mb-1">
                    Tên hiển thị trên bản vẽ 2D/3D
                  </label>
                  <input id="designer-name"
                    type="text"
                    value={selectedEquipment.name}
                    onChange={(e) =>
                      onUpdateField(selectedEquipment.id, "name", e.target.value)
                    }
                    className="w-full rounded-md bg-aqua-50 border border-aqua-line px-3 py-2 font-bold text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="designer-width" className="block text-slate-500 mb-1">
                      Đường kính / Rộng (m)
                    </label>
                    <input id="designer-width"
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
                      className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label htmlFor="designer-length" className="block text-slate-500 mb-1">
                      Chiều dài (m)
                    </label>
                    <input id="designer-length"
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
                      className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label htmlFor="designer-height" className="block text-slate-500 mb-1">
                      Chiều cao thành (m)
                    </label>
                    <input id="designer-height"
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
                      className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  <div>
                    <label htmlFor="designer-waterLevel" className="block text-slate-500 mb-1">
                      Mực nước (m)
                    </label>
                    <input id="designer-waterLevel"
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
                      className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold text-[#1D4ED8]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-aqua-700 font-bold mb-1">
                    <span>Cao độ đáy +Z (m) [Tự chảy]</span>
                    <span className="font-mono ras-tabular">
                      +{selectedEquipment.elevation}m
                    </span>
                  </div>
                  <input
                    aria-label="Cao độ đáy (m)"
                    type="range"
                    aria-valuetext={`+${selectedEquipment.elevation} m`}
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
                    className="w-full accent-aqua-700 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-aqua-50 border border-aqua-line overflow-hidden">
            <button
              type="button"
              aria-expanded={openGroups.pos}
              onClick={() => setOpenGroups((p) => ({ ...p, pos: !p.pos }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-bold text-xs text-aqua-700 cursor-pointer"
            >
              <span>Vị trí & góc xoay</span>
              {openGroups.pos ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.pos && (
              <div className="p-3.5 bg-white border-t border-aqua-line grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="designer-x" className="block text-slate-500 mb-1">Tọa độ X</label>
                  <input id="designer-x"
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
                    className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2 py-1.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="designer-y" className="block text-slate-500 mb-1">Tọa độ Y</label>
                  <input id="designer-y"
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
                    className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2 py-1.5 font-mono font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="designer-rotation" className="block text-slate-500 mb-1">Góc (°)</label>
                  <input id="designer-rotation"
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
                    className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2 py-1.5 font-mono font-bold"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-aqua-50 border border-aqua-line overflow-hidden">
            <button
              type="button"
              aria-expanded={openGroups.tech}
              onClick={() => setOpenGroups((p) => ({ ...p, tech: !p.tech }))}
              className="w-full px-3.5 py-2.5 flex items-center justify-between font-bold text-xs text-aqua-700 cursor-pointer"
            >
              <span>Thông số vận hành</span>
              {openGroups.tech ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {openGroups.tech && (
              <div className="p-3.5 bg-white border-t border-aqua-line space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="designer-powerW" className="block text-slate-500 mb-1">
                      Công suất điện (W)
                    </label>
                    <input id="designer-powerW"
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
                      className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>

                  {(selectedEquipment.type === "water_pump" ||
                    selectedEquipment.type === "drum_filter") && (
                    <div>
                      <label htmlFor="designer-flowCapacityM3h" className="block text-slate-500 mb-1">
                        Lưu lượng (m³/h)
                      </label>
                      <input id="designer-flowCapacityM3h"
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
                        className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold text-aqua-700"
                      />
                    </div>
                  )}

                  {selectedEquipment.type === "biofilter" && (
                    <div>
                      <label htmlFor="designer-mediaVolumeM3" className="block text-slate-500 mb-1">
                        Giá thể Kaldnes (m³)
                      </label>
                      <input id="designer-mediaVolumeM3"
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
                        className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold text-aqua-700"
                      />
                    </div>
                  )}

                  {(selectedEquipment.type === "aerator" ||
                    selectedEquipment.type === "oxygen_cone") && (
                    <div>
                      <label htmlFor="designer-oxygenSupplyKgDay" className="block text-slate-500 mb-1">
                        Cấp Oxy (kg O₂/ngày)
                      </label>
                      <input id="designer-oxygenSupplyKgDay"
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
                        className="w-full rounded-md bg-aqua-50 border border-aqua-line px-2.5 py-1.5 font-mono font-bold text-aqua-700"
                      />
                    </div>
                  )}
                </div>

                <div className="p-3 rounded-md bg-aqua-100 border border-aqua-600/30 flex items-center justify-between ras-tabular">
                  <span className="font-bold text-aqua-700">
                    Thể tích nước hữu dụng
                  </span>
                  <span className="font-mono text-base font-extrabold text-aqua-700">
                    {calcEquipmentWaterVolume(selectedEquipment).toFixed(3)} m³
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "analysis" && (
        <div className="flex-1 overflow-y-auto space-y-3 p-3 ras-tabular">
          <div className="p-3.5 rounded-lg bg-aqua-50 border border-aqua-line space-y-2">
            <div className="font-bold text-xs text-aqua-700">
              Phân tích Thủy lực & Tuần hoàn
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Lưu lượng bơm tổng:</span>
              <strong className="font-mono text-slate-900">
                {metrics.estimatedFlowM3h.toFixed(1)} m³/h
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tần suất tuần hoàn bể:</span>
              <strong className="font-mono text-aqua-700">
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

          <div className="p-3.5 rounded-lg bg-aqua-50 border border-aqua-line space-y-2">
            <div className="font-bold text-xs text-aqua-700">
              Cân bằng Vi sinh (TAN/NO₂) & Oxy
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

          <div className="p-3.5 rounded-lg bg-aqua-50 border border-aqua-line space-y-2">
            <div className="font-bold text-xs text-aqua-700">
              Điện năng & Dự toán Thiết bị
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
            <div className="flex justify-between pt-1.5 border-t border-aqua-line">
              <span className="font-bold text-aqua-700">
                Tổng giá trị thiết bị (BOM):
              </span>
              <strong className="font-mono text-aqua-700">
                {formatVnd(metrics.totalBomCostVnd)}
              </strong>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-aqua-700">
                AI Design Verifier ({findings.length})
              </span>
              {blockingCount > 0 && (
                <button
                  type="button"
                  onClick={onAutoFixBlocking}
                  className="px-2.5 py-1 rounded-full bg-aqua-300 text-aqua-950 font-bold text-[10px] cursor-pointer"
                >
                  Tự sửa lỗi
                </button>
              )}
            </div>
            {findings.map((f) => (
              <button type="button" disabled={!f.targetId}
                key={f.id}
                onClick={() => {
                  if (f.targetId) onSelectFindingTarget(f.targetId);
                }}
                className={`block w-full text-left p-3 rounded-lg border space-y-1 cursor-pointer ${
                  f.severity === "blocking"
                    ? "bg-red-50/70 border-red-200 text-red-950"
                    : "bg-aqua-50 border-aqua-line text-slate-700"
                }`}
              >
                <span className="block font-bold">{f.title}</span>
                <span className="block text-[11px] opacity-80">{f.suggestionText}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
