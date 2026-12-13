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
    <div className="m-2 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto md:mx-[18px] md:my-3.5 lg:grid-cols-12 text-xs">
      <div className="lg:col-span-6 min-w-0 rounded-lg border border-[var(--border-subtle)] bg-white p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap gap-2 items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-aqua-950">
              Kiểm định thiết kế ({findings.length})
            </h2>
            <p className="text-slate-500">
              Mở một kết quả để xem bằng chứng và gợi ý sửa.
            </p>
          </div>
          {blockingCount > 0 && (
            <button
              type="button"
              onClick={onAutoFixBlocking}
              className="px-4 py-1.5 rounded-md bg-aqua-300 hover:bg-aqua-400 text-aqua-950 font-bold flex items-center gap-1.5 transition cursor-pointer"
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
                    <p className="text-aqua-700 font-semibold">
                      <strong>Gợi ý AI:</strong> {f.suggestionText}
                    </p>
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
            className="px-4 py-1.5 rounded-md bg-aqua-300 hover:bg-aqua-400 disabled:bg-slate-200 text-aqua-950 font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" /> Phát hành Bản{" "}
            {nextReleaseTag}
          </button>
        </div>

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
                <span className="text-slate-500">{rel.releasedAt}</span>
              </div>
              <p className="text-slate-700">{rel.problemSolvedSummary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
