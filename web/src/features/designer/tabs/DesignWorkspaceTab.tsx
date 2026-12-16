"use client";

/**
 * [UI Component] Tab không gian thiết kế chính 2D/3D của Designer
 * Mục đích: Kết hợp thư viện thiết bị, khung Canvas 2D / Viewport 3D và bảng Inspector để thao tác trực tiếp trên mô hình RAS.
 */


import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  AiFinding,
  EquipmentType,
  PipeType,
  RasEquipment,
  RasModel,
} from "@/types/ras";
import { calcEquipmentWaterVolume, SystemMetrics } from "@/lib/rasEngine";
import styles from "../DesignerWorkspace.module.css";
import Canvas2D from "@/components/ras-viewer/Canvas2D";
import EquipmentLibrarySidebar from "../components/EquipmentLibrarySidebar";
import EquipmentInspectorPanel from "../components/EquipmentInspectorPanel";
import {
  Box,
  Columns2,
  Copy,
  DraftingCompass,
  Layers3,
  Maximize2,
  Minimize2,
  PanelRight,
  PanelsTopLeft,
  Redo2,
  Rocket,
  SlidersHorizontal,
  Trash2,
  Undo2,
} from "lucide-react";

const Viewport3D = dynamic(
  () => import("@/components/ras-viewer/Viewport3D"),
  {
    ssr: false,
  },
);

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
  unjustifiedWarnings: number;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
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
  unjustifiedWarnings,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: DesignWorkspaceTabProps) {
  const [viewMode, setViewMode] = useState<"2d" | "3d" | "split">("3d");
  const [panel, setPanel] = useState<"drawing" | "library" | "inspector">(
    "drawing"
  );
  const [fullscreen, setFullscreen] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"properties" | "analysis">(
    "properties"
  );

  useEffect(() => {
    if (!fullscreen) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [fullscreen]);

  const selectEquipment = useCallback(
    (id: string | null) => {
      onSelectEq(id);
      if (id) setInspectorTab("properties");
    },
    [onSelectEq]
  );

  const [webglFailed, setWebglFailed] = useState(false);
  // Without WebGL the 3D view cannot start: fall back to the 2D plan.
  const handleWebglUnavailable = () => {
    setWebglFailed(true);
    setViewMode("2d");
  };

  const releaseLabel = canRelease
    ? `Phát hành ${nextReleaseTag}`
    : blockingCount > 0
      ? `${blockingCount} lỗi chặn`
      : unjustifiedWarnings > 0
        ? `Chờ giải trình (${unjustifiedWarnings})`
        : "Chờ giải trình";

  const undoButtons = (
    <div className="flex items-center gap-1" role="group" aria-label="Hoàn tác">
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        title="Hoàn tác (Ctrl+Z)"
        aria-label="Hoàn tác (Ctrl+Z)"
        className={styles.action}
      >
        <Undo2 size={15} aria-hidden />
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        title="Làm lại (Ctrl+Y)"
        aria-label="Làm lại (Ctrl+Y)"
        className={styles.action}
      >
        <Redo2 size={15} aria-hidden />
      </button>
    </div>
  );

  return (
    <section
      aria-label="Bản vẽ thiết kế"
      className={styles.workspace}
      data-fullscreen={fullscreen}
      data-panel={panel}
      data-inspector={!fullscreen || showInspector}
    >
      <header className={styles.project}>
        <div className={styles.identity}>
          <span className={styles.projectIcon}>
            <DraftingCompass size={22} />
          </span>
          <div className="min-w-0">
            <h1 className="text-base font-bold leading-snug tracking-tight sm:text-lg">
              {activeModel.name}
            </h1>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              {activeModel.floorWidthM} × {activeModel.floorLengthM} m ·{" "}
              {activeModel.equipments.length} thiết bị ·{" "}
              {activeModel.pipes.length} đường ống
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            className={styles.release}
            onClick={onReleaseVersion}
            disabled={!canRelease}
            title={
              canRelease
                ? "Phát hành phiên bản"
                : `Chưa thể phát hành · ${releaseLabel}`
            }
          >
            <Rocket size={15} />
            {releaseLabel}
          </button>
          <button
            type="button"
            className={styles.action}
            title={fullscreen ? "Thu nhỏ (Esc)" : "Toàn màn hình"}
            aria-pressed={fullscreen}
            onClick={() => {
              setFullscreen(!fullscreen);
              setShowInspector(false);
            }}
          >
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </header>
      <div className={styles.panelNav} aria-label="Khu vực bản vẽ">
        {(
          [
            ["drawing", "Bản vẽ", DraftingCompass],
            ["library", "Thiết bị", Layers3],
            ["inspector", "Thông số", SlidersHorizontal],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            type="button"
            key={key}
            aria-pressed={key === panel}
            onClick={() => setPanel(key)}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>
      <div className={styles.body}>
        <div className={styles.library}>
          <EquipmentLibrarySidebar
            equipments={activeModel.equipments}
            selectedEquipmentId={selectedEquipment?.id ?? null}
            onAddEquipment={(type) => {
              onAddEquipment(type);
              setPanel("drawing");
            }}
            onSelectEquipment={(id) => {
              selectEquipment(id);
              setPanel("inspector");
            }}
          />
        </div>
        <div className={styles.drawing}>
          <div className={styles.tools}>
            <div className={styles.viewSwitch} aria-label="Chế độ xem">
              {(
                [
                  ["2d", "Mặt bằng 2D", PanelsTopLeft],
                  ["3d", "Không gian 3D", Box],
                  ["split", "Song song", Columns2],
                ] as const
              ).map(([key, label, Icon]) => (
                <button
                  key={key}
                  type="button"
                  disabled={key !== "2d" && webglFailed}
                  aria-pressed={viewMode === key}
                  onClick={() => setViewMode(key)}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              {undoButtons}
              {fullscreen && (
                <button
                  type="button"
                  className={styles.inspectorSwitch}
                  aria-pressed={showInspector}
                  onClick={() => setShowInspector(!showInspector)}
                  title="Bảng thông số"
                >
                  <PanelRight size={16} />
                </button>
              )}
            </div>
          </div>
          {webglFailed && (
            <p
              role="status"
              className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs font-semibold text-amber-900"
            >
              Trình duyệt này không chạy được 3D (WebGL), nên đang hiện mặt bằng
              2D. Mọi chức năng thiết kế vẫn dùng được.
            </p>
          )}
          <div className={styles.stage} data-split={viewMode === "split"}>
            {viewMode !== "3d" && (
              <Canvas2D
                model={activeModel}
                selectedId={selectedEqId}
                onSelect={selectEquipment}
                onMoveEquipment={onMoveEquipment}
                onDropNewEquipment={onAddEquipment}
                onAddPipe={onAddPipe}
                onDeletePipe={onDeletePipe}
                findings={findings}
                fullBleed={fullscreen}
              />
            )}
            {viewMode !== "2d" && (
              <Viewport3D
                model={activeModel}
                selectedId={selectedEqId}
                onSelect={selectEquipment}
                onDropNewEquipment={onAddEquipment}
                onMoveEquipment={onMoveEquipment}
                findings={findings}
                fullBleed={fullscreen}
                onUnavailable={handleWebglUnavailable}
              />
            )}
          </div>
          {selectedEquipment && (
            <footer className={styles.selection}>
              <strong>{selectedEquipment.name}</strong>
              <span>{selectedEquipment.sku}</span>
              <span>
                {selectedEquipment.width} × {selectedEquipment.length} ×{" "}
                {selectedEquipment.height} m
              </span>
              <span>
                {calcEquipmentWaterVolume(selectedEquipment).toFixed(2)} m³
              </span>
              <span>
                X {selectedEquipment.x} · Y {selectedEquipment.y} · Z +
                {selectedEquipment.elevation.toFixed(2)} m
              </span>
              {fullscreen && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    title="Nhân bản thiết bị"
                    onClick={() => onDuplicateEquipment(selectedEquipment)}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    title="Xóa thiết bị"
                    onClick={() => onDeleteEquipment(selectedEquipment.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    type="button"
                    title="Chỉnh thông số"
                    onClick={() => {
                      setShowInspector(true);
                      setPanel("inspector");
                      setInspectorTab("properties");
                    }}
                  >
                    <SlidersHorizontal size={14} />
                  </button>
                </div>
              )}
            </footer>
          )}
        </div>
        <div className={styles.inspector}>
          <EquipmentInspectorPanel
            selectedEquipment={selectedEquipment}
            metrics={metrics}
            findings={findings}
            blockingCount={blockingCount}
            activeTab={inspectorTab}
            onChangeTab={setInspectorTab}
            onUpdateField={onUpdateEquipmentField}
            onDuplicateEquipment={onDuplicateEquipment}
            onDeleteEquipment={onDeleteEquipment}
            onAutoFixBlocking={onAutoFixBlocking}
            onSelectFindingTarget={selectEquipment}
          />
        </div>
      </div>
    </section>
  );
}
