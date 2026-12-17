"use client";

/**
 * [UI Component] Tab cấu hình thông số trại nuôi & mật độ cá
 * Mục đích: Cho phép Designer nhập kích thước nhà xưởng, loài cá, sinh khối mục tiêu, tỷ lệ cho ăn và xem tóm tắt tải sinh học.
 */


import React from "react";
import { RasModel } from "@/types/ras";
import { formatVnd, SystemMetrics } from "@/lib/rasEngine";
import { Layers, Settings2, Sparkles } from "lucide-react";

interface FarmConfigTabProps {
  activeModel: RasModel;
  metrics: SystemMetrics;
  onUpdateModel: (updater: (prev: RasModel) => RasModel) => void;
  onBackToDesign: () => void;
}

export default function FarmConfigTab({
  activeModel,
  metrics,
  onUpdateModel,
  onBackToDesign,
}: FarmConfigTabProps) {
  return (
    <div className="m-2 min-h-0 flex-1 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:mx-[18px] md:my-3.5 md:p-5 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-aqua-950">
            Cấu hình nuôi & mặt bằng
          </h2>
          <p className="text-slate-600">
            {activeModel.name} · Thay đổi được lưu ngay khi nhập và tự tính lại
            tải lượng sinh học (TAN, NO₂, NO₃), nhu cầu Oxy và kiểm định AI.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToDesign}
          className="px-4 py-2 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition cursor-pointer"
        >
          Trở về bản vẽ
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="p-4 rounded-lg bg-aqua-50 border border-aqua-line space-y-3.5">
          <div className="font-extrabold text-sm text-aqua-700 flex items-center gap-1.5">
            <Layers className="w-4 h-4" /> Thông tin & Kích thước Mặt bằng
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Tên mô hình hệ thống RAS
            </label>
            <input aria-label="Tên mô hình hệ thống RAS"
              type="text"
              value={activeModel.name}
              onChange={(e) =>
                onUpdateModel((m) => ({ ...m, name: e.target.value }))
              }
              className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-bold"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Chiều rộng đất (m)
              </label>
              <input aria-label="Chiều rộng đất (m)"
                type="number"
                min={6}
                max={40}
                value={activeModel.floorWidthM}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    floorWidthM: Number(e.target.value),
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Chiều dài đất (m)
              </label>
              <input aria-label="Chiều dài đất (m)"
                type="number"
                min={6}
                max={40}
                value={activeModel.floorLengthM}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    floorLengthM: Number(e.target.value),
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
              />
            </div>
          </div>
          <div className="p-3.5 rounded-md bg-white border border-aqua-line text-slate-600">
            Tổng diện tích mặt bằng thiết kế:{" "}
            <strong className="font-mono text-aqua-700 ras-tabular">
              {activeModel.floorWidthM * activeModel.floorLengthM} m²
            </strong>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-aqua-50 border border-aqua-line space-y-3.5">
          <div className="font-extrabold text-sm text-aqua-700 flex items-center gap-1.5">
            <Settings2 className="w-4 h-4" /> Đối tượng Cá Nước Ngọt
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Loài thủy sản nước ngọt (0‰)
            </label>
            <select
              value={activeModel.fishLoad.species}
              onChange={(e) =>
                onUpdateModel((m) => ({
                  ...m,
                  fishLoad: { ...m.fishLoad, species: e.target.value },
                }))
              }
              aria-label="Loài cá nước ngọt"
              className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-bold"
            >
              <option value="Cá Chình Bông Nước Ngọt">
                Cá Chình Bông Nước Ngọt
              </option>
              <option value="Cá Lăng Nha Nước Ngọt">
                Cá Lăng Nha Nước Ngọt
              </option>
              <option value="Cá Rô Phi Đơn Tính Công Nghệ Cao">
                Cá Rô Phi Đơn Tính Công Nghệ Cao
              </option>
              <option value="Cá Tầm Nước Ngọt">Cá Tầm Nước Ngọt</option>
              <option value="Cá Trê Phi Nước Ngọt">Cá Trê Phi Nước Ngọt</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Sinh khối mục tiêu (kg)
              </label>
              <input aria-label="Sinh khối mục tiêu (kg)"
                type="number"
                min={50}
                step={25}
                value={activeModel.fishLoad.targetBiomassKg}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    fishLoad: {
                      ...m.fishLoad,
                      targetBiomassKg: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold text-aqua-700 ras-tabular"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Mật độ chuẩn (kg/m³)
              </label>
              <input aria-label="Mật độ chuẩn (kg/m³)"
                type="number"
                min={5}
                max={80}
                value={activeModel.fishLoad.stockingDensityKgM3}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    fishLoad: {
                      ...m.fishLoad,
                      stockingDensityKgM3: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Tỷ lệ cho ăn (% sinh khối / ngày)
            </label>
            <input aria-label="Tỷ lệ cho ăn (% sinh khối / ngày)"
              type="number"
              step={0.1}
              min={0.5}
              max={6}
              value={activeModel.fishLoad.feedRatePct}
              onChange={(e) =>
                onUpdateModel((m) => ({
                  ...m,
                  fishLoad: {
                    ...m.fishLoad,
                    feedRatePct: Number(e.target.value),
                  },
                }))
              }
              className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
            />
          </div>
        </div>

        <div className="p-4 rounded-lg bg-aqua-50 border border-aqua-line space-y-3.5">
          <div className="font-extrabold text-sm text-aqua-700 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> Điện năng & Tải thải tự động
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Đơn giá điện (đ/kWh)
              </label>
              <input aria-label="Đơn giá điện (đ/kWh)"
                type="number"
                step={100}
                value={activeModel.fishLoad.electricityPriceVnd}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    fishLoad: {
                      ...m.fishLoad,
                      electricityPriceVnd: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1.5">
                Giờ chạy máy / ngày
              </label>
              <input aria-label="Giờ chạy máy / ngày"
                type="number"
                min={1}
                max={24}
                value={activeModel.fishLoad.operatingHoursPerDay}
                onChange={(e) =>
                  onUpdateModel((m) => ({
                    ...m,
                    fishLoad: {
                      ...m.fishLoad,
                      operatingHoursPerDay: Number(e.target.value),
                    },
                  }))
                }
                className="w-full rounded-md bg-white border border-aqua-line px-3.5 py-2.5 font-mono font-bold ras-tabular"
              />
            </div>
          </div>

          <div className="p-4 rounded-md bg-aqua-100 border border-aqua-600/30 space-y-2 text-aqua-950 ras-tabular">
            <div className="flex justify-between">
              <span>Thức ăn mỗi ngày:</span>
              <strong className="font-mono">
                {metrics.dailyFeedKg.toFixed(2)} kg/ngày
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Phát thải TAN-N:</span>
              <strong className="font-mono">
                {(metrics.tanProductionKgDay * 1000).toFixed(1)} g/ngày
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Nhu cầu Oxy tối thiểu:</span>
              <strong className="font-mono">
                {metrics.oxygenDemandKgDay.toFixed(2)} kg O₂/ngày
              </strong>
            </div>
            <div className="flex justify-between">
              <span>Chi phí điện ước tính:</span>
              <strong className="font-mono text-aqua-700">
                {formatVnd(metrics.monthlyElectricCostVnd)}/tháng
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
