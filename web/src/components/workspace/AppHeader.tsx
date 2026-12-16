"use client";

/**
 * [UI Component] Thanh điều hướng đầu trang của không gian làm việc
 * Mục đích: Hiển thị logo, vai trò người dùng, nút hàng chờ thiết kế (Designer), cảnh báo tồn kho (Admin), hộp thông báo, hồ sơ cá nhân và đăng xuất.
 */


import React, { useState } from "react";
import { AppNotification, UserRole, UserSession } from "@/types/ras";
import RasoraLogo from "@/components/common/RasoraLogo";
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
    <header data-designer={role === "designer"} className={`group/header h-16 shrink-0 bg-transparent backdrop-blur-md border-b border-aqua-line/60 px-6 flex items-center justify-between z-30 ${role === "designer" ? "!h-14 !px-2 sm:!px-5" : ""}`}>
      <div className="flex items-center gap-3.5 group-data-[designer=true]/header:gap-1.5 sm:group-data-[designer=true]/header:gap-3">
        <RasoraLogo size={role === "designer" ? "sm" : "md"} />

        {role === "designer" && (
          <div className="flex items-center gap-2 pl-2 sm:pl-4 border-l border-aqua-700/20">
            <button
              type="button"
              onClick={onOpenQueue}
              className="flex items-center gap-1.5 px-2 py-2 rounded-md bg-white/60 hover:bg-white border border-aqua-line/80 text-aqua-950 text-xs font-bold transition shadow-2xs backdrop-blur-xs cursor-pointer"
            >
              <Inbox className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Hàng đợi</span><span className="sr-only sm:hidden">Hàng đợi</span> {myClaimedRequestsCount}/3
              {queuedRequestsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-aqua-200 text-aqua-700 text-[10px] ras-tabular">
                  +{queuedRequestsCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 group-data-[designer=true]/header:gap-1 sm:group-data-[designer=true]/header:gap-2">
        <div className="group-data-[designer=true]/header:hidden sm:group-data-[designer=true]/header:flex flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-white/60 border border-aqua-600/25 text-xs font-bold text-aqua-800 backdrop-blur-xs shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-aqua-600" />
          {role === "designer" && "Designer"}
          {role === "customer" && "Vai trò: Khách hàng (Customer)"}
          {role === "admin" && "Vai trò: Quản trị viên (Admin)"}
          {role === "admin" && adminRestockCount > 0 && (
            <span className="ml-1 w-4.5 h-4.5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center ras-tabular">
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
            className="relative p-2.5 rounded-xl border border-aqua-line/80 bg-white/60 hover:bg-white hover:border-aqua-200 text-slate-600 backdrop-blur-xs transition cursor-pointer"
            title="Thông báo"
          >
            <Bell className="w-4 h-4" />
            {unreadNotifs > 0 && (
              <span className="w-2 h-2 rounded-full bg-aqua-600 ring-2 ring-white absolute top-2 right-2" />
            )}
          </button>

          {showNotifDropdown && (
            <div className="group-data-[designer=true]/header:max-sm:fixed group-data-[designer=true]/header:max-sm:inset-x-2 group-data-[designer=true]/header:max-sm:w-auto absolute right-0 mt-2.5 w-84 bg-white rounded-3xl shadow-2xl border border-aqua-line p-4 z-50 space-y-3 text-xs ras-animate-in">
              <div className="flex items-center justify-between font-extrabold text-aqua-950">
                <span>Thông báo (WebSocket.io / FCM)</span>
                <button
                  type="button"
                  onClick={() => setShowNotifDropdown(false)}
                  className="p-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl bg-aqua-50 border border-aqua-line space-y-1 hover:border-aqua-200 transition"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-aqua-700">
                      <span className="px-2 py-0.5 rounded-md bg-aqua-100">
                        {n.channel}
                      </span>
                      <span className="text-slate-600 ras-tabular">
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
          aria-label={`Hồ sơ ${session.name}`}
          className="px-3.5 py-2 rounded-xl border border-aqua-line/80 bg-white/60 hover:bg-white hover:border-aqua-200 text-xs font-bold text-slate-700 backdrop-blur-xs flex items-center gap-2 transition cursor-pointer"
        >
          {session.authProvider === "google" ? (
            <span className="w-5 h-5 rounded-full bg-[#1E6FD9] text-white text-[10px] flex items-center justify-center font-extrabold">
              G
            </span>
          ) : (
            <KeyRound className="w-3.5 h-3.5 text-aqua-700" />
          )}
          <span className="hidden xl:inline">{session.name}</span>
        </button>

        <button
          type="button"
          onClick={onLogout}
          title="Đăng xuất"
          className="p-2.5 rounded-xl border border-aqua-line/80 bg-white/60 hover:bg-red-50 hover:border-red-200 text-slate-600 hover:text-red-600 backdrop-blur-xs transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
