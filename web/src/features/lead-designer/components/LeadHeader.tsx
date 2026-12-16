"use client";

/**
 * [UI Component] Thanh tiêu đề khu vực Lead Designer
 * Mục đích: Hiển thị logo, nút quay lại ứng dụng chính, hộp thông báo sự kiện và thông tin tài khoản Lead Designer.
 */

import React, { useState } from "react";
import Link from "next/link";
import RasoraLogo from "@/components/common/RasoraLogo";
import type { LeadNotificationItem } from "../types";
import { INITIAL_LEAD_SESSION } from "../api/leadMockData";
import { ArrowUpRight, Bell, X } from "lucide-react";

interface LeadHeaderProps {
  notifications: LeadNotificationItem[];
  onMarkNotificationsRead: () => void;
}

export default function LeadHeader({
  notifications,
  onMarkNotificationsRead,
}: LeadHeaderProps) {
  const [openNotif, setOpenNotif] = useState(false);
  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-30 h-14 shrink-0 border-b border-aqua-line/70 bg-white/85 px-4 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            aria-label="Trang chủ RASora"
            className="inline-flex items-center rounded-lg"
          >
            <RasoraLogo size="sm" />
          </Link>
          <span className="h-4 w-px bg-aqua-line" aria-hidden />
          <span className="text-xs font-bold text-aqua-800">Lead Designer</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden text-xs font-semibold text-aqua-950 sm:inline">
            {INITIAL_LEAD_SESSION.name}
          </span>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenNotif((prev) => !prev);
                onMarkNotificationsRead();
              }}
              aria-label="Thông báo"
              className="relative cursor-pointer rounded-lg border border-aqua-line bg-white p-2 text-aqua-800 transition hover:bg-aqua-50"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-aqua-600 ring-2 ring-white" />
              )}
            </button>

            {openNotif && (
              <div className="ras-animate-in absolute right-0 z-50 mt-2 w-80 space-y-2.5 rounded-2xl border border-aqua-line bg-white p-3.5 text-xs shadow-xl">
                <div className="flex items-center justify-between font-bold text-aqua-950">
                  <span>Thông báo</span>
                  <button
                    type="button"
                    onClick={() => setOpenNotif(false)}
                    aria-label="Đóng thông báo"
                    className="cursor-pointer rounded-md p-1 text-slate-500 hover:bg-slate-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-aqua-line bg-aqua-50/70 p-2.5 space-y-1"
                    >
                      <div className="flex items-center justify-between text-[10px] font-semibold text-aqua-700">
                        <span>{item.tag}</span>
                        <span className="text-[var(--text-muted)] ras-tabular">
                          {item.time}
                        </span>
                      </div>
                      <p className="leading-snug text-aqua-950">{item.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-1 rounded-lg border border-aqua-line bg-white px-2.5 py-1.5 text-xs font-semibold text-aqua-800 transition hover:bg-aqua-50"
          >
            <span className="hidden sm:inline">Đăng nhập</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
