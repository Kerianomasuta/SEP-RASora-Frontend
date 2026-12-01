"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  AiFinding,
  EquipmentType,
  PipeType,
  RasEquipment,
  RasModel,
} from "@/types/ras";
import { calcEquipmentWaterVolume, SystemMetrics } from "@/lib/rasEngine";
import RasoraLogo from "@/components/common/RasoraLogo";
import Canvas2D from "../components/Canvas2D";
import EquipmentLibrarySidebar from "../components/EquipmentLibrarySidebar";
import EquipmentInspectorPanel from "../components/EquipmentInspectorPanel";
import {
  CheckCircle2,
  Columns2,
  Copy,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

const Viewport3D = dynamic(() => import("../components/Viewport3D"), {
  ssr: false,
});

interface DesignWorkspaceTabProps {
  activeModel: RasModel;
  selectedEquipment: RasEquipment | null;
  selectedEqId: string | null;
  metrics: SystemMetrics;
  findings: AiFinding[];
  blockingCount: number;
  canRelease: boolean;
  nextReleaseTag: string;
  onSelectEq: (id: string | null) => void;
  onAddEquipment: (type: EquipmentType, x?: number, y?: number) => void;
  onMoveEquipment: (id: string, x: number, y: number) => void;
  onUpdateEquipmentField: <K extends keyof RasEquipment>(
    id: string,
    field: K,
    value: RasEquipment[K]
  ) => void;
  onDuplicateEquipment: (eq: RasEquipment) => void;
  onDeleteEquipment: (id: string) => void;
  onAddPipe: (fromId: string, toId: string, type: PipeType) => void;
  onDeletePipe: (pipeId: string) => void;
  onAutoFixBlocking: () => void;
  onReleaseVersion: () => void;
}

export default function DesignWorkspaceTab({
  activeModel,
  selectedEquipment,
  selectedEqId,
  metrics,
  findings,
  blockingCount,
  canRelease,
  nextReleaseTag,
  onSelectEq,
  onAddEquipment,
  onMoveEquipment,
  onUpdateEquipmentField,
  onDuplicateEquipment,
  onDeleteEquipment,
  onAddPipe,
  onDeletePipe,
  onAutoFixBlocking,
  onReleaseVersion,
}: DesignWorkspaceTabProps) {
  const [viewMode, setViewMode] = useState<"2d" | "3d" | "split">("3d");
  const [isDesignFullscreen, setIsDesignFullscreen] = useState(false);
  const [showFullscreenInspector, setShowFullscreenInspector] = useState(false);
  const [rightInspectorTab, setRightInspectorTab] = useState<
    "properties" | "analysis"
  >("properties");

  useEffect(() => {
    if (!isDesignFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsDesignFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDesignFullscreen]);

  const handleSelectWithProps = (id: string | null) => {
    onSelectEq(id);
    if (id) setRightInspectorTab("properties");
  };

  return (
    <div
      className={
        isDesignFullscreen
          ? "fixed inset-0 z-50 bg-white flex flex-col overflow-hidden ras-animate-in"
          : "flex-1 flex gap-4 overflow-hidden"
      }
    >
      {isDesignFullscreen && (
        <div className="h-13 shrink-0 bg-white border-b border-[#E2EAE7] px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <RasoraLogo size="sm" />
            <div className="h-5 w-px bg-[#E2EAE7]" />
            <span className="text-xs font-extrabold text-[#0F1E18] truncate">
              {activeModel.name}
            </span>
            <span className="hidden md:inline-flex px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] text-[11px] font-bold ras-tabular shrink-0">
              {activeModel.equipments.length} thiết bị ·{" "}
              {activeModel.pipes.length} ống
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[#F3F7F5] p-1 rounded-2xl border border-[#E2EAE7] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("2d")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "2d"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38]"
              }`}
            >
              Mặt bằng 2D
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "3d"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38]"
              }`}
            >
              Xem 3D
            </button>
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                viewMode === "split"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38]"
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              Song song 2D + 3D
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFullscreenInspector((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                showFullscreenInspector
                  ? "bg-[#EAF7F3] border-[#2EB89A] text-[#184A38]"
                  : "bg-white border-[#E2EAE7] text-slate-600 hover:border-[#2EB89A] hover:text-[#184A38]"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Thuộc tính
            </button>

            <button
              type="button"
              onClick={() => setIsDesignFullscreen(false)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#184A38] hover:bg-[#12382B] text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Thu nhỏ (Esc)
            </button>
          </div>
        </div>
      )}

      <div
        className={
          isDesignFullscreen
            ? "flex-1 flex overflow-hidden"
            : "flex-1 flex gap-4 overflow-hidden"
        }
      >
        <EquipmentLibrarySidebar
          equipments={activeModel.equipments}
          selectedEquipmentId={selectedEquipment?.id ?? null}
          canRelease={canRelease}
          blockingCount={blockingCount}
          nextReleaseTag={nextReleaseTag}
          isFullscreen={isDesignFullscreen}
          onAddEquipment={(type) => onAddEquipment(type)}
          onSelectEquipment={handleSelectWithProps}
          onReleaseVersion={onReleaseVersion}
        />

        <main
          className={
            isDesignFullscreen
              ? "flex-1 bg-white flex flex-col overflow-hidden"
              : "flex-1 ras-card rounded-3xl flex flex-col overflow-hidden"
          }
        >
          {!isDesignFullscreen && (
            <div className="px-5 py-3 border-b border-[#E2EAE7] bg-[#FAFCFB] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 text-xs font-extrabold text-[#0F1E18]">
                <span className="w-3.5 h-3.5 rounded-full border-4 border-[#184A38] bg-[#EAF7F3]" />
                <span>
                  {viewMode === "2d"
                    ? "Mặt bằng 2D (Kéo thiết bị & Nối ống)"
                    : viewMode === "split"
                      ? "Song song Mặt bằng 2D & Không gian 3D"
                      : "Không gian 3D (Hiển thị nhãn tên từng thiết bị)"}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] text-[11px] font-bold ras-tabular">
                  {activeModel.equipments.length} thiết bị ·{" "}
                  {activeModel.pipes.length} đường ống
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1 bg-[#F3F7F5] p-1 rounded-2xl border border-[#E2EAE7]">
                  <button
                    type="button"
                    onClick={() => setViewMode("2d")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      viewMode === "2d"
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#184A38]"
                    }`}
                  >
                    Mặt bằng 2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("3d")}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      viewMode === "3d"
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#184A38]"
                    }`}
                  >
                    Xem 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("split")}
                    title="Chế độ Song song 2D + 3D"
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      viewMode === "split"
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#184A38]"
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    2D + 3D
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsDesignFullscreen(true);
                    setShowFullscreenInspector(false);
                  }}
                  title="Phóng to toàn màn hình thiết kế kiểu draw.io"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#EAF7F3] hover:bg-[#184A38] text-[#184A38] hover:text-white border border-[#2EB89A]/40 text-xs font-bold transition cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Phóng to
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-hidden relative flex">
            {viewMode === "2d" && (
              <Canvas2D
                model={activeModel}
                selectedId={selectedEqId}
                onSelect={handleSelectWithProps}
                onMoveEquipment={onMoveEquipment}
                onDropNewEquipment={onAddEquipment}
                onAddPipe={onAddPipe}
                onDeletePipe={onDeletePipe}
                findings={findings}
                fullBleed={isDesignFullscreen}
              />
            )}
            {viewMode === "3d" && (
              <Viewport3D
                model={activeModel}
                selectedId={selectedEqId}
                onSelect={handleSelectWithProps}
                onDropNewEquipment={onAddEquipment}
                onMoveEquipment={onMoveEquipment}
                findings={findings}
                fullBleed={isDesignFullscreen}
              />
            )}
            {viewMode === "split" && (
              <div className="w-full h-full grid grid-cols-2 divide-x divide-[#E2EAE7]">
                <Canvas2D
                  model={activeModel}
                  selectedId={selectedEqId}
                  onSelect={handleSelectWithProps}
                  onMoveEquipment={onMoveEquipment}
                  onDropNewEquipment={onAddEquipment}
                  onAddPipe={onAddPipe}
                  onDeletePipe={onDeletePipe}
                  findings={findings}
                  fullBleed={isDesignFullscreen}
                />
                <Viewport3D
                  model={activeModel}
                  selectedId={selectedEqId}
                  onSelect={handleSelectWithProps}
                  onDropNewEquipment={onAddEquipment}
                  onMoveEquipment={onMoveEquipment}
                  findings={findings}
                  fullBleed={isDesignFullscreen}
                />
              </div>
            )}
          </div>

          {selectedEquipment && (
            <div className="px-5 py-2.5 border-t border-[#E2EAE7] bg-[#FAFCFB] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#184A38] text-white font-mono font-extrabold text-[11px]">
                  {selectedEquipment.sku}
                </span>
                <span className="font-extrabold text-[#0F1E18] uppercase">
                  {selectedEquipment.name}
                </span>
                <span className="text-slate-500 ras-tabular">
                  · Kích thước {selectedEquipment.width}m ×{" "}
                  {selectedEquipment.length}m × Cao {selectedEquipment.height}m ·
                  Thể tích nước V ={" "}
                  <strong className="text-[#184A38]">
                    {calcEquipmentWaterVolume(selectedEquipment).toFixed(2)} m³
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-3 ras-tabular">
                <span className="font-semibold text-slate-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2EB89A]" />
                  Tọa độ ({selectedEquipment.x}m, {selectedEquipment.y}m)
                </span>
                <span className="font-mono font-bold text-[#184A38] px-2.5 py-0.5 rounded-lg bg-[#EAF7F3]">
                  Cao độ đáy: +{selectedEquipment.elevation.toFixed(2)}m
                </span>

                {isDesignFullscreen && (
                  <div className="flex items-center gap-1.5 pl-2 border-l border-[#E2EAE7]">
                    <button
                      type="button"
                      onClick={() => onDuplicateEquipment(selectedEquipment)}
                      title="Nhân bản thiết bị"
                      className="p-1.5 rounded-lg bg-white border border-[#E2EAE7] hover:border-[#2EB89A] text-slate-600 hover:text-[#184A38] transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEquipment(selectedEquipment.id)}
                      title="Xóa thiết bị"
                      className="p-1.5 rounded-lg bg-white border border-[#E2EAE7] hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFullscreenInspector(true)}
                      className="px-2.5 py-1 rounded-lg bg-[#EAF7F3] hover:bg-[#184A38] text-[#184A38] hover:text-white font-bold transition cursor-pointer"
                    >
                      Chỉnh thông số
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>

        {(!isDesignFullscreen || showFullscreenInspector) && (
          <EquipmentInspectorPanel
            selectedEquipment={selectedEquipment}
            metrics={metrics}
            findings={findings}
            blockingCount={blockingCount}
            activeTab={rightInspectorTab}
            isFullscreen={isDesignFullscreen}
            onChangeTab={setRightInspectorTab}
            onUpdateField={onUpdateEquipmentField}
            onDuplicateEquipment={onDuplicateEquipment}
            onDeleteEquipment={onDeleteEquipment}
            onAutoFixBlocking={onAutoFixBlocking}
            onSelectFindingTarget={handleSelectWithProps}
          />
        )}
      </div>
    </div>
  );
}
