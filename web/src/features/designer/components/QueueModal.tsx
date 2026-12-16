"use client";

/**
 * [UI Component] Modal hàng chờ yêu cầu thiết kế của Designer
 * Mục đích: Hiển thị các yêu cầu khách hàng đang chờ nhận và cho phép Designer nhận việc hoặc chuyển sang yêu cầu đang phụ trách.
 */


import React, { useState } from "react";
import { ConsultationRequest } from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import { ChevronDown, ChevronUp } from "lucide-react";
import Modal from "@/components/common/Modal";

interface QueueModalProps {
  requests: ConsultationRequest[];
  myClaimedCount: number;
  onClose: () => void;
  onClaimRequest: (req: ConsultationRequest) => void;
  onLockSpec: (requestId: string) => void;
  onSendChat: (requestId: string, text: string) => void;
}

export default function QueueModal({
  requests,
  myClaimedCount,
  onClose,
  onClaimRequest,
  onLockSpec,
  onSendChat,
}: QueueModalProps) {
  const [expandedQueueReqId, setExpandedQueueReqId] = useState<string | null>(
    requests[0]?.id ?? null
  );
  const [chatDraft, setChatDraft] = useState("");

  return (
    <Modal
      title="Hàng đợi yêu cầu thiết kế (tối đa 3 yêu cầu/Designer)"
      description={
        <>
          Đang nhận: <strong>{myClaimedCount}/3</strong> • Bấm vào từng yêu cầu
          để xem chi tiết
        </>
      }
      onClose={onClose}
      widthClass="max-w-2xl"
    >
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {requests.map((req) => {
            const isExpanded = expandedQueueReqId === req.id;
            return (
              <div
                key={req.id}
                className="rounded-2xl bg-aqua-50 border border-aqua-line overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() =>
                    setExpandedQueueReqId(isExpanded ? null : req.id)
                  }
                  className="w-full p-3 flex flex-wrap gap-2 items-center justify-between text-left hover:bg-aqua-100/50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-extrabold text-aqua-700">
                      {req.id}
                    </span>
                    <span className="font-bold text-slate-900">
                      {req.customerName} • {req.fishSpecies} ({req.scaleKg}kg)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold ras-tabular">
                      Cọc: {formatVnd(req.depositPaidVnd)}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-slate-600" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-600" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="p-4 bg-white border-t border-aqua-line space-y-3 ras-animate-in">
                    <p className="text-slate-700 font-medium leading-relaxed">
                      {req.aiTechnicalBrief}
                    </p>
                    <div className="text-slate-500">
                      Nguồn nước: <strong>{req.waterSource}</strong> • Diện tích:{" "}
                      <strong>{req.areaDimensions}</strong>
                    </div>

                    {req.status === "queued" ? (
                      <button
                        type="button"
                        disabled={myClaimedCount >= 3}
                        onClick={() => onClaimRequest(req)}
                        className="px-4 py-2 rounded-full bg-aqua-300 hover:bg-aqua-400 disabled:bg-slate-200 disabled:text-slate-600 text-aqua-950 font-bold cursor-pointer"
                      >
                        Nhận yêu cầu từ Queue & Tạo Workspace →
                      </button>
                    ) : (
                      <div className="space-y-2 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <span className="text-aqua-700 font-bold">
                            ✓ Đã nhận bởi: {req.claimedByDesigner}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onLockSpec(req.id);
                              onClose();
                            }}
                            className="px-3 py-1 rounded-full bg-aqua-300 text-aqua-950 font-bold cursor-pointer"
                          >
                            {req.specLocked
                              ? "✓ Đã chốt thông số bản vẽ"
                              : "Chốt bản vẽ & Bắt đầu thiết kế"}
                          </button>
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            aria-label={`Tin nhắn gửi khách hàng về ${req.id}`}
                            value={chatDraft}
                            onChange={(e) => setChatDraft(e.target.value)}
                            placeholder="Trao đổi với Customer để bổ sung yêu cầu..."
                            className="flex-1 rounded-full bg-aqua-50 border border-aqua-line px-3.5 py-1.5"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!chatDraft.trim()) return;
                              onSendChat(req.id, chatDraft.trim());
                              setChatDraft("");
                            }}
                            className="px-4 py-1.5 rounded-full bg-aqua-300 text-aqua-950 font-bold cursor-pointer"
                          >
                            Nhắn
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
    </Modal>
  );
}
