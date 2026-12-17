"use client";

/**
 * [UI Component] Khung hiển thị mô hình RAS 3D tương tác
 * Mục đích: Gắn kết vòng đời React với lớp RasScene (Three.js), cung cấp thanh điều khiển góc camera, chế độ nước, chất lượng đồ họa và xuất ảnh.
 */


import React, { useEffect, useRef, useState } from "react";
import { AiFinding, EquipmentType, RasModel } from "@/types/ras";
import { CameraPreset, Quality, RasScene } from "./three/RasScene";
import { Move, Download, Gauge, Home, Orbit } from "lucide-react";

interface Viewport3DProps {
  model: RasModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  findings: AiFinding[];
  onDropNewEquipment?: (type: EquipmentType, x: number, y: number) => void;
  onMoveEquipment?: (id: string, x: number, y: number) => void;
  fullBleed?: boolean;
  /** Called when WebGL is missing or the 3D scene fails to start. */
  onUnavailable?: () => void;
}

function hasWebgl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") || canvas.getContext("webgl")
    );
  } catch {
    return false;
  }
}

export default function Viewport3D({
  model,
  selectedId,
  onSelect,
  findings,
  onDropNewEquipment,
  onMoveEquipment,
  fullBleed = false,
  onUnavailable,
}: Viewport3DProps) {
  const onUnavailableRef = useRef(onUnavailable);
  onUnavailableRef.current = onUnavailable;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<RasScene | null>(null);

  const [activeCam, setActiveCam] = useState<CameraPreset>("iso");
  const [showWater, setShowWater] = useState(true);
  const [showFlow, setShowFlow] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [quality, setQuality] = useState<Quality>("high");
  const [interactionMode, setInteractionMode] = useState<"orbit" | "move">(
    "orbit"
  );
  const [isDragOver, setIsDragOver] = useState(false);

  // The scene lives as long as the component; the effects below feed it.
  useEffect(() => {
    if (!containerRef.current) return;
    let scene: RasScene;
    try {
      if (!hasWebgl()) throw new Error("WebGL is not available");
      scene = new RasScene(containerRef.current);
    } catch (error) {
      console.warn("3D view unavailable, falling back to 2D:", error);
      onUnavailableRef.current?.();
      return;
    }
    sceneRef.current = scene;
    return () => {
      sceneRef.current = null;
      scene.dispose();
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.onSelect = onSelect;
    scene.onMove = onMoveEquipment ?? null;
    scene.moveMode = interactionMode === "move";
  }, [onSelect, onMoveEquipment, interactionMode]);

  useEffect(() => {
    sceneRef.current?.setView({
      water: showWater,
      flow: showFlow,
      labels: showLabels,
      quality,
    });
  }, [showWater, showFlow, showLabels, quality]);

  useEffect(() => sceneRef.current?.setModel(model), [model]);
  useEffect(() => sceneRef.current?.setFindings(findings), [findings]);
  useEffect(() => sceneRef.current?.setSelected(selectedId), [selectedId]);

  const setCameraPreset = (preset: CameraPreset) => {
    setActiveCam(preset);
    sceneRef.current?.setCamera(preset);
  };

  const handleDropOn3D = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!onDropNewEquipment) return;
    const eqType = e.dataTransfer.getData(
      "application/ras-equipment"
    ) as EquipmentType;
    if (!eqType) return;
    const spot = sceneRef.current?.floorPointAt(e.clientX, e.clientY) ?? {
      x: Number((model.floorWidthM / 2).toFixed(1)),
      y: Number((model.floorLengthM / 2).toFixed(1)),
    };
    onDropNewEquipment(eqType, spot.x, spot.y);
  };

  const handleExportPng = () => {
    if (!sceneRef.current) return;
    const a = document.createElement("a");
    a.href = sceneRef.current.toPng();
    a.download = `${model.id}-3d.png`;
    a.click();
  };

  return (
    <div
      className={`designer-viewport relative w-full h-full overflow-hidden select-none transition-all ${
        fullBleed ? "bg-white" : "bg-aqua-50"
      } ${isDragOver ? "ring-4 ring-inset ring-aqua-600/50" : ""}`}
      onDragOver={(e) => {
        if (!onDropNewEquipment) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={handleDropOn3D}
    >
      {/* Drag-over Drop Banner */}
      {isDragOver && onDropNewEquipment && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-aqua-300 text-aqua-950 text-xs font-bold shadow-lg border border-aqua-600 ras-animate-in">
          Thả thiết bị để đặt xuống mặt sàn 3D
        </div>
      )}

      {/* Top Sub-Header inside Viewport */}
      <div className="viewport-camera absolute top-3.5 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="ras-glass border border-aqua-line rounded-2xl px-3.5 py-2 shadow-xs leading-tight">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-aqua-950">
            <span className="w-2 h-2 rounded-full bg-aqua-600" />
            {onMoveEquipment ? "Mặt bằng nước ngọt" : "LIVE 3D (Nước Ngọt)"}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
            {onMoveEquipment ? "" : "WebGL · "}1 ô = 1 m ·{" "}
            {interactionMode === "move"
              ? "Đang bật kéo thả thiết bị trên sàn"
              : showLabels
                ? "Đang bật nhãn tên"
                : "Đang ẩn nhãn tên"}
          </div>
        </div>

        {/* Camera Segmented Pill: Phối cảnh | Từ trên | Mặt đứng | Home */}
        <div className="flex items-center gap-1 ras-glass border border-aqua-line rounded-2xl p-1 shadow-sm pointer-events-auto">
          <button
            type="button"
            onClick={() => setCameraPreset("iso")}
            aria-pressed={activeCam === "iso"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "iso"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Phối cảnh
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("top")}
            aria-pressed={activeCam === "top"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "top"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Từ trên
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("front")}
            aria-pressed={activeCam === "front"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "front"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Mặt đứng
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("iso")}
            title="Về góc chuẩn"
            className="p-1.5 rounded-xl text-slate-500 hover:text-aqua-700 hover:bg-aqua-100/70 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Three.js Canvas */}
      <div
        ref={containerRef}
        className={`w-full h-full ${
          interactionMode === "move"
            ? "cursor-move"
            : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* Bottom Floating Control Pill */}
      <div className="viewport-actions absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 w-max max-w-[calc(100%-1rem)] overflow-x-auto whitespace-nowrap flex items-center gap-1.5 ras-glass border border-aqua-line rounded-2xl p-1.5 shadow-md">
        {onMoveEquipment ? (
          <>
            <button
              type="button"
              onClick={() => setInteractionMode("orbit")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                interactionMode === "orbit"
                  ? "bg-aqua-100 text-aqua-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              Xoay 3D
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode("move")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                interactionMode === "move"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Kéo thiết bị
            </button>
          </>
        ) : (
          <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-600">
            <Move className="w-3.5 h-3.5 text-aqua-700" />
            Xoay / Di chuyển
          </span>
        )}
        <div className="w-px h-4 bg-aqua-line" />
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-pressed={showLabels}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showLabels
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Nhãn tên
        </button>
        <button
          type="button"
          onClick={() => setShowWater((v) => !v)}
          aria-pressed={showWater}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showWater
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Nước
        </button>
        <button
          type="button"
          onClick={() => setShowFlow((v) => !v)}
          aria-pressed={showFlow}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showFlow
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Dòng chảy
        </button>
        <button
          type="button"
          onClick={() => setQuality((q) => (q === "high" ? "light" : "high"))}
          title="Chế độ Nhẹ tắt bóng đổ, cá và bọt để chạy mượt trên máy yếu"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700 transition cursor-pointer"
        >
          <Gauge className="w-3.5 h-3.5" />
          {quality === "high" ? "Đẹp" : "Nhẹ"}
        </button>
        <div className="w-px h-4 bg-aqua-line" />
        <button
          type="button"
          onClick={handleExportPng}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-aqua-700 hover:bg-aqua-100 transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Ảnh
        </button>
      </div>
    </div>
  );
}
