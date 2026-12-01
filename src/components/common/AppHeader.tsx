"use client";

import React, { useState } from "react";
import { AppNotification, UserRole, UserSession } from "@/types/ras";
import RasoraLogo from "./RasoraLogo";
import { Bell, Inbox, KeyRound, LogOut, X } from "lucide-react";

interface AppHeaderProps {
  session: UserSession;
  role: UserRole;
  myClaimedRequestsCount: number;
  queuedRequestsCount: number;
  adminRestockCount: number;
  notifications: AppNotification[];
  onOpenQueue: () => void;
  onMarkNotificationsRead: () => void;
  onOpenProfile: () => void;
  onLogout: () => void;
}

export default function AppHeader({
  session,
  role,
  myClaimedRequestsCount,
  queuedRequestsCount,
  adminRestockCount,
  notifications,
  onOpenQueue,
  onMarkNotificationsRead,
  onOpenProfile,
  onLogout,
}: AppHeaderProps) {
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const unreadNotifs = notifications.filter((n) => n.unread).length;

  return (
    <header className="h-16 shrink-0 ras-glass border-b border-[#E2EAE7] shadow-[0_1px_12px_-4px_rgba(24,74,56,0.06)] px-6 flex items-center justify-between z-30">
      <div className="flex items-center gap-3.5">
        <RasoraLogo size="md" />

        {role === "designer" && (
          <div className="flex items-center gap-2 pl-2 border-l border-[#E2EAE7]">
            <button
              type="button"
              onClick={onOpenQueue}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100/90 border border-blue-200/70 text-[#1D4ED8] text-xs font-bold transition shadow-2xs cursor-pointer"
            >
              <Inbox className="w-3.5 h-3.5" />
              Queue ({myClaimedRequestsCount}/3)
              {queuedRequestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#1D4ED8] text-white text-[10px] ras-tabular">
                  +{queuedRequestsCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/35 text-xs font-bold text-[#184A38] shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-[#2EB89A]" />
          {role === "designer" && "Vai trò: Nhà thiết kế (Designer)"}
          {role === "customer" && "Vai trò: Khách hàng (Customer)"}
          {role === "admin" && "Vai trò: Quản trị viên (Admin)"}
          {role === "admin" && adminRestockCount > 0 && (
            <span className="ml-1 w-4.5 h-4.5 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center ras-tabular">
              {adminRestockCount}
            </span>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifDropdown((v) => !v);
              onMarkNotificationsRead();
            }}
            className="relative p-2.5 rounded-xl border border-[#E2EAE7] bg-white hover:bg-[#F7FAF9] hover:border-[#CDDBD5] text-slate-600 transition cursor-pointer"
            title="Thông báo"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#2EB89A] ring-2 ring-white absolute top-2 right-2" />
            )}
          </button>

          {showNotifDropdown && (
            <div className="absolute right-0 mt-2.5 w-84 bg-white rounded-3xl shadow-2xl border border-[#E2EAE7] p-4 z-50 space-y-3 text-xs ras-animate-in">
              <div className="flex items-center justify-between font-extrabold text-[#0F1E18]">
                <span>Thông báo (WebSocket.io / FCM)</span>
                <button
                  type="button"
                  onClick={() => setShowNotifDropdown(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-1 hover:border-[#CDDBD5] transition"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-[#184A38]">
                      <span className="px-2 py-0.5 rounded-md bg-[#EAF7F3]">
                        {n.channel}
                      </span>
                      <span className="text-slate-400 ras-tabular">
                        {n.time}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{n.title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenProfile}
          className="px-3.5 py-2 rounded-xl border border-[#E2EAE7] bg-white hover:bg-[#F7FAF9] hover:border-[#CDDBD5] text-xs font-bold text-slate-700 flex items-center gap-2 transition cursor-pointer"
        >
          {session.authProvider === "google" ? (
            <span className="w-5 h-5 rounded-full bg-[#3898EC] text-white text-[10px] flex items-center justify-center font-extrabold">
              G
            </span>
          ) : (
            <KeyRound className="w-3.5 h-3.5 text-[#184A38]" />
          )}
          <span className="hidden xl:inline">{session.name}</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Đăng xuất"
          className="p-2.5 rounded-xl border border-[#E2EAE7] bg-white hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
