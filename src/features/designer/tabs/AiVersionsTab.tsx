"use client";

import React, { useState } from "react";
import { AiFinding, ReleasedVersion } from "@/types/ras";
import { ChevronDown, ChevronUp, Rocket, Wrench } from "lucide-react";

interface AiVersionsTabProps {
  findings: AiFinding[];
  blockingCount: number;
  releases: ReleasedVersion[];
  canRelease: boolean;
  nextReleaseTag: string;
  onAutoFixBlocking: () => void;
  onReleaseVersion: () => void;
}

export default function AiVersionsTab({
  findings,
  blockingCount,
  releases,
  canRelease,
  nextReleaseTag,
  onAutoFixBlocking,
  onReleaseVersion,
}: AiVersionsTabProps) {
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(
    null
  );

  return (
    <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
      <div className="lg:col-span-6 ras-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#11241D]">
              Kết quả Kiểm định AI Design Verifier ({findings.length})
            </h2>
            <p className="text-slate-400">
              Bấm vào từng mục để mở bằng chứng kỹ thuật & gợi ý sửa
            </p>
          </div>
          {blockingCount > 0 && (
            <button
              type="button"
              onClick={onAutoFixBlocking}
              className="px-4 py-1.5 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" /> Tự động sửa {blockingCount} lỗi
              chặn
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {findings.map((f) => {
            const isOpen = expandedFindingId === f.id;
            return (
              <div
                key={f.id}
                className={`rounded-2xl border overflow-hidden ${
                  f.severity === "blocking"
                    ? "bg-red-50/60 border-red-200 text-red-950"
                    : "bg-[#F8FAF9] border-[#E5ECE9] text-slate-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedFindingId(isOpen ? null : f.id)}
                  className="w-full p-3.5 flex items-center justify-between text-left font-bold cursor-pointer"
                >
                  <span>
                    [{f.code}] {f.title}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="uppercase text-[10px]">{f.severity}</span>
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
                    <p className="text-[#184A38] font-semibold">
                      <strong>Gợi ý AI:</strong> {f.suggestionText}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-6 ras-card rounded-3xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#11241D]">
            Các Phiên bản Final đã gửi Customer ({releases.length})
          </h2>
          <button
            type="button"
            disabled={!canRelease}
            onClick={onReleaseVersion}
            className="px-4 py-1.5 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 text-white font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" /> Phát hành Bản{" "}
            {nextReleaseTag}
          </button>
        </div>

        <div className="space-y-2.5">
          {releases.map((rel) => (
            <div
              key={rel.id}
              className="p-4 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-1.5 leading-relaxed"
            >
              <div className="flex justify-between font-bold text-[#184A38]">
                <span>
                  Bản {rel.versionTag} • Yêu cầu {rel.requestId}
                </span>
                <span className="text-slate-400">{rel.releasedAt}</span>
              </div>
              <p className="text-slate-700">{rel.problemSolvedSummary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
