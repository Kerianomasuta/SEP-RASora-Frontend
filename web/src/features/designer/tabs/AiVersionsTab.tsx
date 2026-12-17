"use client";

/**
 * [UI Component] Tab kiểm tra AI Verifier & phát hành phiên bản
 * Mục đích: Liệt kê các phát hiện lỗi/cảnh báo kỹ thuật từ AI, kích hoạt Auto-Fix và phát hành phiên bản bản vẽ mới cho khách hàng.
 */


import React, { useState } from "react";
import { AiFinding, ReleasedVersion } from "@/types/ras";
import { ChevronDown, ChevronUp, Rocket, Wrench } from "lucide-react";

interface AiVersionsTabProps {
  findings: AiFinding[];
  blockingCount: number;
  releases: ReleasedVersion[];
  canRelease: boolean;
  nextReleaseTag: string;
  warningNotes: Record<string, string>;
  unjustifiedWarnings: number;
  onUpdateWarningNote: (findingId: string, note: string) => void;
  onAutoFixBlocking: () => void;
  onReleaseVersion: () => void;
}

export default function AiVersionsTab({
  findings,
  blockingCount,
  releases,
  canRelease,
  nextReleaseTag,
  warningNotes,
  unjustifiedWarnings,
  onUpdateWarningNote,
  onAutoFixBlocking,
  onReleaseVersion,
}: AiVersionsTabProps) {
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(
    null
  );

  return (
    <div className="m-2 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto md:mx-[18px] md:my-3.5 lg:grid-cols-12 text-xs">
      <div className="lg:col-span-6 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-aqua-950">
              Kiểm định thiết kế ({findings.length})
            </h2>
            <p className="text-slate-600">
              Bấm vào từng mục để mở bằng chứng kỹ thuật & gợi ý sửa. Mỗi cảnh
              báo cần một giải trình trước khi phát hành.
            </p>
          </div>
          {blockingCount > 0 && (
            <button
              type="button"
              onClick={onAutoFixBlocking}
              className="px-4 py-1.5 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" aria-hidden /> Xem đề xuất sửa{" "}
              {blockingCount} lỗi chặn
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {findings.map((f) => {
            const isOpen = expandedFindingId === f.id;
            return (
              <div
                key={f.id}
                className={`rounded-md border overflow-hidden ${
                  f.severity === "blocking"
                    ? "bg-red-50/60 border-red-200 text-red-950"
                    : "bg-aqua-50 border-aqua-line text-slate-700"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpandedFindingId(isOpen ? null : f.id)}
                  className="w-full p-3.5 flex flex-wrap gap-2 items-center justify-between text-left font-bold cursor-pointer"
                >
                  <span>
                    [{f.code}] {f.title}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px]">
                      {f.severity === "blocking"
                        ? "Lỗi chặn"
                        : f.severity === "warning"
                          ? (warningNotes[f.id] ?? "").trim().length >= 10
                            ? "Cảnh báo · đã giải trình"
                            : "Cảnh báo · cần giải trình"
                          : "Thông tin"}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/60 bg-white space-y-1.5 text-slate-600 ras-animate-in">
                    <p>
                      <strong>Bằng chứng:</strong> {f.evidence}
                    </p>
                    <p className="text-aqua-700 font-semibold">
                      <strong>Gợi ý AI:</strong> {f.suggestionText}
                    </p>
                  </div>
                )}
                {f.severity === "warning" && (
                  <div className="px-3.5 pb-3.5 pt-2 bg-white border-t border-slate-200/60 space-y-1">
                    <label
                      htmlFor={`note-${f.id}`}
                      className="block font-bold text-slate-700"
                    >
                      Giải trình khi chấp nhận cảnh báo (ít nhất 10 ký tự)
                    </label>
                    <textarea
                      id={`note-${f.id}`}
                      rows={2}
                      value={warningNotes[f.id] ?? ""}
                      onChange={(e) => onUpdateWarningNote(f.id, e.target.value)}
                      placeholder="Ví dụ: Trang trại có máy phát 5 kVA tự khởi động khi mất điện."
                      className="w-full rounded-xl bg-[#F8FAF9] border border-[#E5ECE9] px-3 py-2 text-slate-800"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-6 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-aqua-950">
            Phiên bản đã gửi khách hàng ({releases.length})
          </h2>
          <button
            type="button"
            disabled={!canRelease}
            onClick={onReleaseVersion}
            className="px-4 py-1.5 rounded-md bg-aqua-300 hover:bg-aqua-400 disabled:bg-slate-200 disabled:text-slate-600 disabled:cursor-not-allowed text-aqua-950 font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" aria-hidden /> Phát hành Bản{" "}
            {nextReleaseTag}
          </button>
        </div>
        {!canRelease && (
          <p className="text-red-800 font-semibold">
            {blockingCount > 0
              ? `Chưa phát hành được: còn ${blockingCount} lỗi chặn.`
              : `Chưa phát hành được: còn ${unjustifiedWarnings} cảnh báo chưa có giải trình.`}
          </p>
        )}

        <div className="space-y-2.5">
          {releases.map((rel) => (
            <div
              key={rel.id}
              className="p-4 rounded-md bg-aqua-50 border border-aqua-line space-y-1.5 leading-relaxed"
            >
              <div className="flex justify-between font-bold text-aqua-700">
                <span>
                  Bản {rel.versionTag} • Yêu cầu {rel.requestId}
                </span>
                <span className="text-slate-600">{rel.releasedAt}</span>
              </div>
              <p className="text-slate-700">{rel.problemSolvedSummary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
