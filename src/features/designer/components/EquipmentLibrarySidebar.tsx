"use client";

import React, { useState } from "react";
import { EquipmentCategory, EquipmentType, RasEquipment } from "@/types/ras";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import { ChevronDown, ChevronUp, Plus, Rocket } from "lucide-react";

const CATEGORY_META: {
  key: EquipmentCategory;
  title: string;
  badgeColor: string;
}[] = [
  {
    key: "tank",
    title: "1. Nhóm Bể Nuôi & Bồn Chứa",
    badgeColor: "#0284C7",
  },
  {
    key: "treatment",
    title: "2. Nhóm Lọc Cơ Học & Vi Sinh",
    badgeColor: "#059669",
  },
  {
    key: "utility",
    title: "3. Nhóm Bơm & Thiết Bị Oxy",
    badgeColor: "#EA580C",
  },
];

interface EquipmentLibrarySidebarProps {
  equipments: RasEquipment[];
  selectedEquipmentId: string | null;
  canRelease: boolean;
  blockingCount: number;
  nextReleaseTag: string;
  isFullscreen: boolean;
  onAddEquipment: (type: EquipmentType) => void;
  onSelectEquipment: (id: string) => void;
  onReleaseVersion: () => void;
}

export default function EquipmentLibrarySidebar({
  equipments,
  selectedEquipmentId,
  canRelease,
  blockingCount,
  nextReleaseTag,
  isFullscreen,
  onAddEquipment,
  onSelectEquipment,
  onReleaseVersion,
}: EquipmentLibrarySidebarProps) {
  const [openCategories, setOpenCategories] = useState<
    Record<EquipmentCategory, boolean>
  >({
    tank: true,
    treatment: true,
    utility: true,
  });

  return (
    <aside
      className={
        isFullscreen
          ? "w-68 shrink-0 bg-white border-r border-[#E2EAE7] p-3.5 flex flex-col justify-between overflow-hidden text-xs"
          : "w-72 shrink-0 ras-card rounded-3xl p-4 flex flex-col justify-between overflow-hidden text-xs"
      }
    >
      <div className="space-y-3 overflow-y-auto pr-1">
        <div className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          Thư viện Thiết bị Phân loại (12 loại)
        </div>

        {CATEGORY_META.map((catMeta) => {
          const itemsInCat = EQUIPMENT_CATALOG.filter(
            (i) => i.category === catMeta.key
          );
          const isOpen = openCategories[catMeta.key];

          return (
            <div
              key={catMeta.key}
              className="rounded-2xl border border-[#E2EAE7] bg-[#F7FAF9] overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenCategories((prev) => ({
                    ...prev,
                    [catMeta.key]: !prev[catMeta.key],
                  }))
                }
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-extrabold text-[#0F1E18] hover:bg-[#EAF7F3]/60 transition cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: catMeta.badgeColor }}
                  />
                  <span className="truncate">{catMeta.title}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="px-1.5 py-0.5 rounded-full bg-white border border-[#E2EAE7] text-[10px] font-bold text-[#184A38] ras-tabular">
                    {itemsInCat.length}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="p-2 bg-white border-t border-[#E2EAE7] space-y-1">
                  {itemsInCat.map((item) => (
                    <div
                      key={item.type}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          "application/ras-equipment",
                          item.type
                        );
                      }}
                      onClick={() => onAddEquipment(item.type)}
                      className="group flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#EAF7F3]/60 border border-transparent hover:border-[#2EB89A]/25 transition cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                          style={{ backgroundColor: item.accentColor }}
                        />
                        <div className="truncate">
                          <div className="font-semibold text-slate-800 group-hover:text-[#184A38] truncate transition">
                            {item.label}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {item.defaultCapacity}
                          </div>
                        </div>
                      </div>
                      <span className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 group-hover:bg-[#184A38] group-hover:text-white transition shrink-0">
                        <Plus className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        <div className="pt-2.5 border-t border-[#E2EAE7]">
          <div className="px-1 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#184A38]">
            Đang đặt trên mặt bằng ({equipments.length})
          </div>
          <div className="space-y-1.5 mt-1.5">
            {equipments.map((eq, idx) => {
              const isSelected = selectedEquipmentId === eq.id;
              return (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => onSelectEquipment(eq.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-left font-bold transition cursor-pointer ${
                    isSelected
                      ? "bg-[#184A38] text-white shadow-sm"
                      : "bg-[#F7FAF9] hover:bg-[#EAF7F3] text-slate-700 border border-transparent hover:border-[#2EB89A]/30"
                  }`}
                >
                  <span className="truncate">
                    {idx + 1}. {eq.name}
                  </span>
                  <span
                    className={`font-mono text-[10px] ras-tabular ${
                      isSelected ? "text-emerald-200" : "text-slate-400"
                    }`}
                  >
                    +{eq.elevation}m
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={!canRelease}
        onClick={onReleaseVersion}
        className="w-full py-2.5 rounded-2xl font-bold text-xs text-white bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer mt-3 shrink-0"
      >
        <Rocket className="w-3.5 h-3.5" />
        {canRelease
          ? `Phát hành Bản ${nextReleaseTag}`
          : `Còn ${blockingCount} lỗi chặn`}
      </button>
    </aside>
  );
}
