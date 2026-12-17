"use client";

/**
 * [UI Component] Màn hình điều phối chính của Lead Designer (/lead)
 * Mục đích: Hiển thị header, dải 4 KPI nhanh, thanh chuyển 4 tab nghiệp vụ và điều khiển 2 modal Phân việc / Kiểm duyệt.
 */

import React, { useState } from "react";
import { useLeadDesignerBoard } from "./hooks/useLeadDesignerBoard";
import type { LeadDesignJob } from "./types";
import LeadHeader from "./components/LeadHeader";
import AssignJobModal from "./components/AssignJobModal";
import ReviewJobDrawerModal from "./components/ReviewJobDrawerModal";
import UnassignedQueueTab from "./tabs/UnassignedQueueTab";
import ReviewGateTab from "./tabs/ReviewGateTab";
import DesignerCapacityTab from "./tabs/DesignerCapacityTab";
import LiabilityLogsTab from "./tabs/LiabilityLogsTab";
import {
  CheckCircle2,
  ClipboardCheck,
  Inbox,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";

type LeadTabKey = "unassigned" | "review" | "capacity" | "liability";

export default function LeadDesignerConsole() {
  const board = useLeadDesignerBoard();
  const [activeTab, setActiveTab] = useState<LeadTabKey>("unassigned");
  const [assigningJob, setAssigningJob] = useState<LeadDesignJob | null>(null);
  const [reviewingJob, setReviewingJob] = useState<LeadDesignJob | null>(null);

  const tabs: { key: LeadTabKey; label: string; count: number; icon: React.ReactNode }[] = [
    {
      key: "unassigned",
      label: "Chờ phân việc",
      count: board.unassignedJobs.length,
      icon: <Inbox className="h-3.5 w-3.5" />,
    },
    {
      key: "review",
      label: "Cổng duyệt",
      count: board.pendingReviewJobs.length,
      icon: <ClipboardCheck className="h-3.5 w-3.5" />,
    },
    {
      key: "capacity",
      label: "Đội ngũ",
      count: board.designers.length,
      icon: <Users className="h-3.5 w-3.5" />,
    },
    {
      key: "liability",
      label: "Trách nhiệm",
      count: board.liabilityLogs.length,
      icon: <ShieldAlert className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-aqua-50 text-aqua-950">
      <LeadHeader
        notifications={board.notifications}
        onMarkNotificationsRead={board.markNotificationsRead}
      />

      {board.toast && (
        <div
          role="status"
          className={`ras-animate-in fixed top-5 right-5 z-[90] flex w-[min(92vw,380px)] items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md ${
            board.toast.tone === "success"
              ? "border-emerald-200 bg-white text-emerald-950"
              : board.toast.tone === "warning"
                ? "border-amber-200 bg-white text-amber-950"
                : "border-red-200 bg-white text-red-900"
          }`}
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="leading-relaxed">{board.toast.text}</span>
          </div>
          <button
            type="button"
            onClick={board.dismissToast}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg p-1 opacity-60 transition hover:bg-slate-100 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">

        {/* Compact KPI Row */}
        <section
          aria-label="Chỉ số nhanh"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          <button
            type="button"
            onClick={() => setActiveTab("unassigned")}
            className="ras-card cursor-pointer rounded-2xl px-4 py-3.5 text-left transition hover:border-aqua-300"
          >
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Chờ phân việc
            </div>
            <div className="mt-1 text-2xl font-extrabold text-aqua-950 ras-tabular">
              {board.unassignedJobs.length}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("review")}
            className="ras-card cursor-pointer rounded-2xl px-4 py-3.5 text-left transition hover:border-aqua-300"
          >
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Chờ duyệt
            </div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700 ras-tabular">
              {board.pendingReviewJobs.length}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("capacity")}
            className="ras-card cursor-pointer rounded-2xl px-4 py-3.5 text-left transition hover:border-aqua-300"
          >
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Slot đang dùng
            </div>
            <div className="mt-1 text-2xl font-extrabold text-aqua-950 ras-tabular">
              {board.activeSlotsSummary.used}/{board.activeSlotsSummary.total}
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("liability")}
            className="ras-card cursor-pointer rounded-2xl px-4 py-3.5 text-left transition hover:border-aqua-300"
          >
            <div className="text-[11px] font-medium text-[var(--text-muted)]">
              Lỗi phát sinh
            </div>
            <div className="mt-1 text-2xl font-extrabold text-amber-800 ras-tabular">
              {board.liabilityLogs.length}
            </div>
          </button>
        </section>

        {/* Clean Tab Bar */}
        <div
          role="tablist"
          aria-label="Khu vực làm việc"
          className="inline-flex flex-wrap gap-1 rounded-2xl border border-aqua-line bg-white p-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-aqua-300 text-aqua-950"
                    : "text-aqua-800 hover:bg-aqua-50"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ras-tabular ${
                    active ? "bg-white/70 text-aqua-950" : "bg-aqua-50 text-aqua-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        {activeTab === "unassigned" && (
          <UnassignedQueueTab
            jobs={board.unassignedJobs}
            designers={board.designers}
            onSelectAssign={(job) => setAssigningJob(job)}
          />
        )}

        {activeTab === "review" && (
          <ReviewGateTab
            pendingJobs={board.pendingReviewJobs}
            completedJobs={board.completedJobs}
            designers={board.designers}
            onOpenReview={(job) => setReviewingJob(job)}
          />
        )}

        {activeTab === "capacity" && (
          <DesignerCapacityTab
            designers={board.designers}
            jobs={board.jobs}
            onOpenReview={(job) => setReviewingJob(job)}
          />
        )}

        {activeTab === "liability" && (
          <LiabilityLogsTab
            logs={board.liabilityLogs}
            onUpdateStatus={board.updateLiabilityStatus}
          />
        )}
      </main>

      {assigningJob && (
        <AssignJobModal
          job={assigningJob}
          designers={board.designers}
          allJobs={board.jobs}
          onConfirm={board.assignJob}
          onClose={() => setAssigningJob(null)}
        />
      )}

      {reviewingJob && (
        <ReviewJobDrawerModal
          job={reviewingJob}
          designers={board.designers}
          onApprove={board.approveJob}
          onReject={board.rejectJob}
          onClose={() => setReviewingJob(null)}
        />
      )}
    </div>
  );
}
