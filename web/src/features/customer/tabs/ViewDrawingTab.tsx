"use client";

/**
 * [UI Component] Tab xem bản vẽ 2D/3D đã bàn giao của Khách hàng
 * Mục đích: Hiển thị chi tiết các phiên bản bản vẽ đã phát hành dưới dạng sơ đồ 2D/3D tương tác, danh mục thiết bị và chuyển sang bước đặt hàng.
 */


import React, { useState } from "react";
import dynamic from "next/dynamic";
import { ConsultationRequest, ReleasedVersion } from "@/types/ras";
import { calcEquipmentWaterVolume } from "@/lib/rasEngine";
import Canvas2D from "@/components/ras-viewer/Canvas2D";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Layers,
  MessageSquare,
  Send,
} from "lucide-react";

const Viewport3D = dynamic(
  () => import("@/components/ras-viewer/Viewport3D"),
  { ssr: false }
);

interface ViewDrawingTabProps {
  releases: ReleasedVersion[];
  activeRelease: ReleasedVersion;
  linkedRequest?: ConsultationRequest;
  onSelectRelease: (releaseId: string) => void;
  onAcceptAndGoToOrders: (releaseId: string) => void;
  onSendFeedback: (releaseId: string, message: string) => void;
  onSendChatMessage: (requestId: string, text: string) => void;
}

export default function ViewDrawingTab({
  releases,
  activeRelease,
  linkedRequest,
  onSelectRelease,
  onAcceptAndGoToOrders,
  onSendFeedback,
  onSendChatMessage,
}: ViewDrawingTabProps) {
  const [previewMode, setPreviewMode] = useState<"2d" | "3d">("3d");
  const [selectedPreviewEqId, setSelectedPreviewEqId] = useState<string | null>(
    null
  );
  const [policyChecked, setPolicyChecked] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [chatInput, setChatInput] = useState("");

  const selectedPreviewEq =
    activeRelease.snapshotModel.equipments.find(
      (e) => e.id === selectedPreviewEqId
    ) ??
    activeRelease.snapshotModel.equipments[0] ??
    null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 ras-card rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
              Phiên bản bàn giao:
            </span>
            {releases.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectRelease(rel.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  activeRelease.id === rel.id
                    ? "bg-aqua-300 text-aqua-950 shadow-xs"
                    : "bg-aqua-50 text-slate-600 border border-aqua-line hover:border-aqua-600/50"
                }`}
              >
                Bản {rel.versionTag} (
                {rel.status === "accepted"
                  ? "Đã duyệt"
                  : rel.status === "revision_requested"
                    ? "Yêu cầu sửa"
                    : "Chờ duyệt"}
                )
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-aqua-50 p-1 rounded-2xl border border-aqua-line">
            <button
              type="button"
              onClick={() => setPreviewMode("2d")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                previewMode === "2d"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700"
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Mặt bằng 2D
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("3d")}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                previewMode === "3d"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:text-aqua-700"
              }`}
            >
              <Box className="w-3.5 h-3.5" /> Mô hình 3D (Có nhãn tên)
            </button>
          </div>
        </div>

        <div className="h-[440px] rounded-2xl overflow-hidden border border-aqua-line shadow-inner">
          {previewMode === "3d" ? (
            <Viewport3D
              model={activeRelease.snapshotModel}
              selectedId={selectedPreviewEq?.id ?? null}
              onSelect={setSelectedPreviewEqId}
              findings={[]}
            />
          ) : (
            <Canvas2D
              model={activeRelease.snapshotModel}
              selectedId={selectedPreviewEq?.id ?? null}
              onSelect={setSelectedPreviewEqId}
              onMoveEquipment={() => {}}
              onDropNewEquipment={() => {}}
              onAddPipe={() => {}}
              onDeletePipe={() => {}}
              findings={[]}
              readOnly
            />
          )}
        </div>

        {selectedPreviewEq && (
          <div className="px-4 py-3 rounded-2xl bg-aqua-50 border border-aqua-line flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-aqua-300 text-aqua-950 font-mono font-bold">
                {selectedPreviewEq.sku}
              </span>
              <strong className="text-slate-900 text-sm">
                {selectedPreviewEq.name}
              </strong>
              <span className="text-slate-500 ras-tabular">
                · Kích thước {selectedPreviewEq.width}m ×{" "}
                {selectedPreviewEq.length}m × Cao {selectedPreviewEq.height}m ·
                Thể tích nước:{" "}
                <strong>
                  {calcEquipmentWaterVolume(selectedPreviewEq).toFixed(2)} m³
                </strong>
              </span>
            </div>
            <span className="font-mono font-bold text-aqua-700 ras-tabular">
              Cao độ đáy: +{selectedPreviewEq.elevation.toFixed(2)}m
            </span>
          </div>
        )}

        <div className="p-4 rounded-2xl bg-aqua-100 border border-aqua-600/30 space-y-1.5 text-xs leading-relaxed">
          <div className="font-extrabold text-aqua-700">
            Mô tả giải pháp kỹ thuật & kiểm định AI (Bản{" "}
            {activeRelease.versionTag} - Designer: {activeRelease.designerName}
            ):
          </div>
          <p className="text-slate-700">
            {activeRelease.problemSolvedSummary} —{" "}
            <strong>{activeRelease.qualitySummary}</strong>
          </p>
        </div>
      </div>

      <div className="lg:col-span-4 space-y-4 text-xs">
        <div className="ras-card rounded-3xl p-5 space-y-4">
          <h3 className="text-sm font-extrabold text-aqua-950">
            Nghiệm thu Bản vẽ {activeRelease.versionTag}
          </h3>

          <div className="p-4 rounded-2xl bg-aqua-100/60 border border-aqua-600/30 space-y-3">
            <div className="font-extrabold text-aqua-700">
              Nhánh (1) — Đồng ý nghiệm thu bản vẽ:
            </div>
            <label className="flex items-start gap-2.5 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={policyChecked || activeRelease.policyAccepted}
                onChange={(e) => setPolicyChecked(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-aqua-700"
              />
              <span className="text-[11px] leading-relaxed font-medium">
                <strong>Cam kết Policy:</strong> Tôi xác nhận đã đọc kỹ thông số
                bản vẽ nước ngọt và đồng ý không phàn nàn khi hệ thống vận hành
                đúng thiết kế.
              </span>
            </label>

            <button
              type="button"
              disabled={!policyChecked && !activeRelease.policyAccepted}
              onClick={() => onAcceptAndGoToOrders(activeRelease.id)}
              className="w-full py-2.5 rounded-full bg-aqua-300 hover:bg-aqua-400 disabled:bg-slate-200 disabled:text-slate-400 text-aqua-950 font-bold shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Đồng ý Bản vẽ & Chuyển sang Đặt hàng
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
            <div className="font-extrabold text-amber-900">
              Nhánh (2) — Chưa đồng ý (Yêu cầu chỉnh sửa):
            </div>
            <textarea
              rows={2}
              aria-label="Nội dung yêu cầu chỉnh sửa"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Nhập điểm cần thay đổi theo tình hình thực tế của bạn để Designer sửa lại..."
              className="w-full rounded-xl bg-white border border-amber-200 px-3 py-2 text-xs leading-relaxed"
            />
            <button
              type="button"
              onClick={() => {
                if (!feedbackText.trim()) return;
                onSendFeedback(activeRelease.id, feedbackText.trim());
                setFeedbackText("");
              }}
              className="w-full py-2 rounded-full bg-amber-700 hover:bg-amber-800 text-white font-bold shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Gửi phản hồi cho Designer sửa lại
            </button>
          </div>
        </div>

        {linkedRequest && (
          <div className="ras-card rounded-3xl p-5 space-y-3">
            <div className="font-extrabold text-aqua-950 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-aqua-600" />
                Trao đổi với Designer
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-aqua-50 text-aqua-700 border border-aqua-line">
                {linkedRequest.id}
              </span>
            </div>
            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {linkedRequest.chatMessages.map((m) => {
                const isCustomerMsg = m.senderRole === "customer";
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${
                      isCustomerMsg ? "items-end" : "items-start"
                    }`}
                  >
                    <span className="text-[10px] font-bold text-slate-600 px-1.5 mb-0.5">
                      {m.senderName}
                    </span>
                    <div
                      className={`max-w-[88%] px-3.5 py-2 rounded-2xl leading-relaxed ${
                        isCustomerMsg
                          ? "bg-aqua-300 text-aqua-950 rounded-br-sm"
                          : "bg-aqua-50 text-slate-700 border border-aqua-line rounded-bl-sm"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                aria-label="Tin nhắn cho Designer"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Nhắn tin cho Designer..."
                className="flex-1 rounded-full bg-aqua-50 border border-aqua-line px-3.5 py-2"
              />
              <button
                type="button"
                onClick={() => {
                  if (!chatInput.trim()) return;
                  onSendChatMessage(linkedRequest.id, chatInput.trim());
                  setChatInput("");
                }}
                className="px-4 py-2 rounded-full bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold transition cursor-pointer"
              >
                Gửi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
