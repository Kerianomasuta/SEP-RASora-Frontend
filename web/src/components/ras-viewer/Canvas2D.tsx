"use client";

/**
 * [UI Component] Trình vẽ & bố trí sơ đồ mặt bằng 2D
 * Mục đích: Cho phép kéo-thả thiết bị, vẽ/xóa đường ống nối cổng và hiển thị cảnh báo lỗi kỹ thuật trực tiếp trên mặt bằng 2D.
 */


import React, { useEffect, useRef, useState } from "react";
import {
  AiFinding,
  EquipmentType,
  PipeType,
  RasEquipment,
  RasModel,
} from "@/types/ras";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Link2,
  MousePointer,
} from "lucide-react";

interface Canvas2DProps {
  model: RasModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onMoveEquipment: (id: string, x: number, y: number) => void;
  onDropNewEquipment: (type: EquipmentType, x: number, y: number) => void;
  onAddPipe: (fromId: string, toId: string, type: PipeType) => void;
  onDeletePipe: (pipeId: string) => void;
  findings: AiFinding[];
  readOnly?: boolean;
  fullBleed?: boolean;
}

const PIXELS_PER_METER = 64;

export default function Canvas2D({
  model,
  selectedId,
  onSelect,
  onMoveEquipment,
  onDropNewEquipment,
  onAddPipe,
  onDeletePipe,
  findings,
  readOnly = false,
  fullBleed = false,
}: Canvas2DProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const paneRef = useRef<HTMLDivElement | null>(null);
  const [paneSize, setPaneSize] = useState<{ w: number; h: number } | null>(
    null
  );
  // 1 = the whole floor plan fits the pane.
  const [zoom, setZoom] = useState(1);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ dx: 0, dy: 0 });
  const [toolMode, setToolMode] = useState<"select" | "connect">("select");
  const [newPipeType, setNewPipeType] = useState<PipeType>("gravity");
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(
    null
  );
  const [isDragOver, setIsDragOver] = useState(false);
  // A pipe is selected first and deleted with a separate button or key.
  const [selectedPipeId, setSelectedPipeId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  const canvasWidthPx = model.floorWidthM * PIXELS_PER_METER;
  const canvasHeightPx = model.floorLengthM * PIXELS_PER_METER;

  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const observer = new ResizeObserver(() =>
      setPaneSize({ w: pane.clientWidth, h: pane.clientHeight })
    );
    observer.observe(pane);
    return () => observer.disconnect();
  }, []);

  const panePadding = fullBleed ? 104 : 56;
  const fitScale = paneSize
    ? Math.max(
        0.25,
        Math.min(
          (paneSize.w - panePadding) / canvasWidthPx,
          (paneSize.h - panePadding) / canvasHeightPx
        )
      )
    : 1;
  const scale = fitScale * zoom;

  // Uses the matrix the browser actually draws with, so the result stays right
  // whatever size the SVG ends up on screen.
  const clientToMeter = (clientX: number, clientY: number) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return { x: 2, y: 2 };
    const pt = new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse());
    return { x: pt.x / PIXELS_PER_METER, y: pt.y / PIXELS_PER_METER };
  };

  // Rounds to 0.1 m and keeps a margin (metres) between the point and the walls.
  const placeOnFloor = (x: number, y: number, marginX: number, marginY: number) => {
    const fit = (value: number, size: number, margin: number) =>
      margin * 2 >= size
        ? size / 2
        : Math.max(margin, Math.min(size - margin, Math.round(value * 10) / 10));
    return {
      x: fit(x, model.floorWidthM, marginX),
      y: fit(y, model.floorLengthM, marginY),
    };
  };

  const handlePointerDownEquipment = (
    e: React.PointerEvent,
    eq: RasEquipment
  ) => {
    e.stopPropagation();
    if (readOnly) {
      onSelect(eq.id);
      return;
    }

    if (toolMode === "connect") {
      if (!connectFromId) {
        setConnectFromId(eq.id);
      } else if (connectFromId !== eq.id) {
        onAddPipe(connectFromId, eq.id, newPipeType);
        setConnectFromId(null);
      }
      return;
    }

    onSelect(eq.id);
    const pt = clientToMeter(e.clientX, e.clientY);
    // Keeps the drag alive when the pointer leaves the drawing.
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(eq.id);
    setDragOffset({ dx: pt.x - eq.x, dy: pt.y - eq.y });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const pt = clientToMeter(e.clientX, e.clientY);
    setCursorPos(pt);
    const dragged = model.equipments.find((eq) => eq.id === draggingId);
    if (dragged && !readOnly) {
      const next = placeOnFloor(
        pt.x - dragOffset.dx,
        pt.y - dragOffset.dy,
        dragged.width / 2,
        dragged.length / 2
      );
      if (next.x !== dragged.x || next.y !== dragged.y) {
        onMoveEquipment(dragged.id, next.x, next.y);
      }
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (readOnly) return;
    const eqType = e.dataTransfer.getData(
      "application/ras-equipment"
    ) as EquipmentType;
    if (!eqType) return;
    const cat = EQUIPMENT_CATALOG.find((c) => c.type === eqType);
    const raw = clientToMeter(e.clientX, e.clientY);
    const pt = placeOnFloor(
      raw.x,
      raw.y,
      (cat?.defaultWidth ?? 1.6) / 2,
      (cat?.defaultLength ?? 1.6) / 2
    );
    onDropNewEquipment(eqType, pt.x, pt.y);
  };

  const pipeColors: Record<PipeType, string> = {
    gravity: "#0284C7",
    pressure: "var(--brand-primary)",
    air: "#06B6D4",
    drain: "#F59E0B",
  };

  const connectFromEq = model.equipments.find((e) => e.id === connectFromId);
  const selectedPipe = model.pipes.find((p) => p.id === selectedPipeId);
  const nameOf = (id: string) =>
    model.equipments.find((e) => e.id === id)?.name ?? "?";

  const deleteSelectedPipe = () => {
    if (!selectedPipe || readOnly) return;
    onDeletePipe(selectedPipe.id);
    setSelectedPipeId(null);
  };

  // Arrow keys move the focused equipment 0.1 m (0.5 m with Shift).
  const handleEquipmentKeyDown = (e: React.KeyboardEvent, eq: RasEquipment) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!readOnly && toolMode === "connect") {
        if (!connectFromId) setConnectFromId(eq.id);
        else if (connectFromId !== eq.id) {
          onAddPipe(connectFromId, eq.id, newPipeType);
          setConnectFromId(null);
        }
      } else {
        onSelect(eq.id);
      }
      return;
    }
    const step = e.shiftKey ? 0.5 : 0.1;
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = delta[e.key];
    if (!move || readOnly) return;
    e.preventDefault();
    onSelect(eq.id);
    const next = placeOnFloor(
      eq.x + move[0],
      eq.y + move[1],
      eq.width / 2,
      eq.length / 2
    );
    if (next.x !== eq.x || next.y !== eq.y) {
      onMoveEquipment(eq.id, next.x, next.y);
    }
  };

  return (
    <div
      ref={paneRef}
      className={`relative w-full h-full flex flex-col overflow-hidden select-none ${
        fullBleed ? "bg-white cad-grid" : "bg-aqua-50"
      }`}
    >
      {/* Minimal Floating Toolbar */}
      {!readOnly && (
        <div className="plan-actions absolute top-3.5 left-4 z-20 flex items-center gap-1.5 ras-glass border border-aqua-line shadow-sm rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              setToolMode("select");
              setConnectFromId(null);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              toolMode === "select"
                ? "bg-aqua-300 text-aqua-950 shadow-xs"
                : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
            }`}
          >
            <MousePointer className="w-3.5 h-3.5" />
            Di chuyển
          </button>
          <button
            type="button"
            onClick={() => {
              setToolMode("connect");
              setConnectFromId(null);
            }}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              toolMode === "connect"
                ? "bg-aqua-300 text-aqua-950 shadow-xs"
                : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            Nối ống
          </button>

          {toolMode === "connect" && (
            <div className="flex items-center gap-1 pl-1.5 pr-1 border-l border-aqua-line">
              {(
                [
                  ["gravity", "Tự chảy"],
                  ["pressure", "Có áp"],
                  ["air", "Khí O₂"],
                ] as [PipeType, string][]
              ).map(([pt, label]) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setNewPipeType(pt)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    newPipeType === pt
                      ? "bg-aqua-100 text-aqua-700"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Drag-over Drop Banner */}
      {isDragOver && !readOnly && (
        <div className="pointer-events-none absolute top-3.5 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-aqua-300 text-aqua-950 text-xs font-bold shadow-lg border border-aqua-600 ras-animate-in">
          Thả thiết bị để đặt lên bảng vẽ 2D
        </div>
      )}

      {selectedPipe && !readOnly && (
        <div
          role="group"
          aria-label="Ống đang chọn"
          className="absolute bottom-3.5 left-4 z-20 flex items-center gap-2 ras-glass border border-aqua-line shadow-sm rounded-2xl pl-3 pr-1 py-1 text-xs"
        >
          <span className="font-semibold text-slate-700">
            Ống {nameOf(selectedPipe.fromId)} → {nameOf(selectedPipe.toId)}
          </span>
          <button
            type="button"
            onClick={deleteSelectedPipe}
            className="px-3 py-1 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold cursor-pointer"
          >
            Xóa ống
          </button>
          <button
            type="button"
            onClick={() => setSelectedPipeId(null)}
            className="px-2.5 py-1 rounded-xl text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
          >
            Bỏ chọn
          </button>
        </div>
      )}

      {/* Minimal Zoom Controls */}
      <div className="absolute bottom-3.5 right-4 z-20 flex items-center gap-1 ras-glass border border-aqua-line shadow-sm rounded-2xl px-2 py-1">
        <button
          type="button"
          onClick={() =>
            setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))
          }
          title="Thu nhỏ"
          aria-label="Thu nhỏ"
          className="p-1.5 text-slate-600 hover:text-aqua-700 hover:bg-aqua-100/70 rounded-xl transition cursor-pointer"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <span className="text-[11px] font-mono font-bold text-aqua-700 min-w-[42px] text-center ras-tabular">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() =>
            setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))
          }
          title="Phóng to"
          aria-label="Phóng to"
          className="p-1.5 text-slate-600 hover:text-aqua-700 hover:bg-aqua-100/70 rounded-xl transition cursor-pointer"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          title="Vừa khung nhìn"
          aria-label="Vừa khung nhìn"
          className="p-1.5 text-slate-600 hover:text-aqua-700 hover:bg-aqua-100/70 rounded-xl transition cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Draw.io-style Whiteboard Canvas Surface */}
      <div
        ref={paneRef}
        className={`plan-scroll flex-1 overflow-auto flex ${
          fullBleed ? "p-12" : "p-6"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!readOnly) setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          if (e.currentTarget === e.target) setIsDragOver(false);
        }}
        onDrop={handleDrop}
      >
        <div
          className={`relative m-auto shrink-0 ${
            fullBleed
              ? `rounded-2xl bg-white/85 border-2 border-dashed ${
                  isDragOver
                    ? "border-aqua-600 ring-4 ring-aqua-600/20 bg-aqua-100/20"
                    : "border-aqua-200 shadow-[0_8px_30px_-14px_rgba(13,48,54,0.14)]"
                }`
              : `rounded-3xl bg-white shadow-[0_6px_24px_-8px_rgba(13,48,54,0.1)] border ${
                  isDragOver
                    ? "border-aqua-600 ring-4 ring-aqua-600/20"
                    : "border-aqua-line"
                }`
          }`}
          style={{
            width: canvasWidthPx * scale,
            height: canvasHeightPx * scale,
          }}
        >
          {/* Floor boundary dimension label (Draw.io page tag) */}
          <div className="pointer-events-none absolute -top-6 left-1 flex items-center gap-2 text-[11px] font-mono font-bold text-slate-600 ras-tabular">
            <span>
              Mặt bằng {model.floorWidthM}m × {model.floorLengthM}m (1 ô = 1m)
            </span>
          </div>

          <svg
            ref={svgRef}
            viewBox={`0 0 ${canvasWidthPx} ${canvasHeightPx}`}
            className={`w-full h-full ${
              fullBleed ? "rounded-2xl" : "cad-grid rounded-3xl"
            }`}
            onPointerMove={handlePointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerCancel={() => setDraggingId(null)}
            onClick={() => {
              setSelectedPipeId(null);
              if (toolMode === "select") onSelect(null);
            }}
          >
            <defs>
              <marker
                id="arrow-flow"
                viewBox="0 0 10 10"
                refX="7"
                refY="5"
                markerWidth="4.5"
                markerHeight="4.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="var(--brand-primary)" />
              </marker>
            </defs>

            {/* Clean Pipes */}
            {model.pipes.map((pipe) => {
              const from = model.equipments.find((e) => e.id === pipe.fromId);
              const to = model.equipments.find((e) => e.id === pipe.toId);
              if (!from || !to) return null;

              const x1 = from.x * PIXELS_PER_METER;
              const y1 = from.y * PIXELS_PER_METER;
              const x2 = to.x * PIXELS_PER_METER;
              const y2 = to.y * PIXELS_PER_METER;
              const midX = (x1 + x2) / 2;
              const midY = (y1 + y2) / 2;
              const color = pipeColors[pipe.type];

              const hasGravityError =
                pipe.type === "gravity" &&
                from.elevation + from.waterLevel <
                  to.elevation + to.waterLevel - 0.02;

              return (
                <g
                  key={pipe.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!readOnly) setSelectedPipeId(pipe.id);
                  }}
                  onKeyDown={(e) => {
                    if (readOnly) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedPipeId(pipe.id);
                    } else if (
                      (e.key === "Delete" || e.key === "Backspace") &&
                      selectedPipeId === pipe.id
                    ) {
                      e.preventDefault();
                      deleteSelectedPipe();
                    }
                  }}
                  onFocus={() => setFocusedId(pipe.id)}
                  onBlur={() => setFocusedId(null)}
                  tabIndex={readOnly ? undefined : 0}
                  role={readOnly ? undefined : "button"}
                  aria-pressed={readOnly ? undefined : selectedPipeId === pipe.id}
                  aria-label={`Ống ${from.name} → ${to.name}`}
                  className={readOnly ? "" : "cursor-pointer group outline-none"}
                >
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={hasGravityError ? "#EF4444" : color}
                    strokeOpacity={
                      selectedPipeId === pipe.id || focusedId === pipe.id
                        ? 0.45
                        : 0.14
                    }
                    strokeWidth={
                      selectedPipeId === pipe.id || focusedId === pipe.id ? 14 : 10
                    }
                    strokeLinecap="round"
                  />
                  <line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={hasGravityError ? "#EF4444" : color}
                    strokeWidth={2.5}
                    strokeDasharray={pipe.type === "air" ? "4 4" : "none"}
                    markerEnd="url(#arrow-flow)"
                  />
                  {/* Midpoint handle: click to select the pipe */}
                  <circle
                    cx={midX}
                    cy={midY}
                    r={4.5}
                    fill="#FFFFFF"
                    stroke={hasGravityError ? "#EF4444" : color}
                    strokeWidth={2}
                  />
                </g>
              );
            })}

            {/* Rubber-band line when connecting */}
            {toolMode === "connect" && connectFromEq && cursorPos && (
              <line
                x1={connectFromEq.x * PIXELS_PER_METER}
                y1={connectFromEq.y * PIXELS_PER_METER}
                x2={cursorPos.x * PIXELS_PER_METER}
                y2={cursorPos.y * PIXELS_PER_METER}
                stroke="var(--color-aqua-600)"
                strokeWidth={2.2}
                strokeDasharray="5 5"
              />
            )}

            {/* Clean Equipment Shapes */}
            {model.equipments.map((eq) => {
              const cat = EQUIPMENT_CATALOG.find((c) => c.type === eq.type);
              const accent = cat?.accentColor ?? "#0284C7";
              const isSelected = selectedId === eq.id;
              const isConnectSource = connectFromId === eq.id;
              const hasBlocking = findings.some(
                (f) => f.targetId === eq.id && f.severity === "blocking"
              );

              const cx = eq.x * PIXELS_PER_METER;
              const cy = eq.y * PIXELS_PER_METER;
              const wPx = eq.width * PIXELS_PER_METER;
              const lPx = eq.length * PIXELS_PER_METER;
              const isRound =
                eq.type === "round_tank" ||
                eq.type === "nursery_tank" ||
                eq.type === "settling_basin" ||
                eq.type === "pump_sump" ||
                eq.type === "degassing_tower" ||
                eq.type === "oxygen_cone";
              const pillWidth = Math.max(88, eq.name.length * 6.8 + 22);

              return (
                <g
                  key={eq.id}
                  transform={`translate(${cx}, ${cy})`}
                  onPointerDown={(e) => handlePointerDownEquipment(e, eq)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPipeId(null);
                  }}
                  onKeyDown={(e) => handleEquipmentKeyDown(e, eq)}
                  onFocus={() => setFocusedId(eq.id)}
                  onBlur={() => setFocusedId(null)}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSelected}
                  aria-label={`${eq.name}, tọa độ ${eq.x} m, ${eq.y} m${
                    hasBlocking ? ", có lỗi chặn" : ""
                  }. Phím mũi tên để di chuyển.`}
                  className="cursor-pointer touch-none outline-none"
                >
                  {focusedId === eq.id && (
                    <rect
                      x={-wPx / 2 - 9}
                      y={-lPx / 2 - 9}
                      width={wPx + 18}
                      height={lPx + 18}
                      rx={18}
                      fill="none"
                      stroke="#0F1E18"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                    />
                  )}
                  {(isSelected || isConnectSource || hasBlocking) &&
                    (isRound ? (
                      <circle
                        r={wPx / 2 + 6}
                        fill="none"
                        stroke={hasBlocking ? "#EF4444" : "var(--brand-primary)"}
                        strokeWidth={2.5}
                      />
                    ) : (
                      <rect
                        x={-wPx / 2 - 5}
                        y={-lPx / 2 - 5}
                        width={wPx + 10}
                        height={lPx + 10}
                        rx={16}
                        fill="none"
                        stroke={hasBlocking ? "#EF4444" : "var(--brand-primary)"}
                        strokeWidth={2.5}
                      />
                    ))}

                  {isRound ? (
                    <>
                      <circle
                        r={wPx / 2}
                        fill={accent}
                        fillOpacity={0.14}
                        stroke={accent}
                        strokeWidth={2.2}
                      />
                      <circle
                        r={Math.max(6, (wPx / 2) * 0.65)}
                        fill={accent}
                        fillOpacity={0.12}
                      />
                    </>
                  ) : (
                    <rect
                      x={-wPx / 2}
                      y={-lPx / 2}
                      width={wPx}
                      height={lPx}
                      rx={12}
                      fill={accent}
                      fillOpacity={0.15}
                      stroke={accent}
                      strokeWidth={2.2}
                    />
                  )}

                  {/* Adaptive Clean Pill Label */}
                  <rect
                    x={-pillWidth / 2}
                    y={-12}
                    width={pillWidth}
                    height={24}
                    rx={12}
                    fill={isSelected ? "var(--color-aqua-300)" : "white"}
                    fillOpacity={0.96}
                    stroke={
                      hasBlocking
                        ? "#EF4444"
                        : isSelected
                          ? "var(--color-aqua-600)"
                          : "var(--border-subtle)"
                    }
                    strokeWidth={1.2}
                  />
                  <text
                    x={0}
                    y={3.8}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontWeight={700}
                    fill="var(--text-primary)"
                  >
                    {eq.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
