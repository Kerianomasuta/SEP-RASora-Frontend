"use client";

/**
 * [UI Component] Khung bố cục và bảo vệ truy cập theo vai trò
 * Mục đích: Kiểm tra phiên đăng nhập thật từ Backend theo vai trò (/customer, /designer, /admin), hiển thị AppHeader, thông báo toast và kích hoạt modal bảo mật tài khoản.
 */

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@/types/ras";
import AppHeader from "./AppHeader";
import { getRoleHomePath, useWorkspace } from "./WorkspaceProvider";
import { ArrowRight, LogOut, ShieldAlert } from "lucide-react";

const ROLE_LABELS: Record<UserRole, string> = {
  designer: "Designer",
  customer: "Khách hàng (Customer)",
  admin: "Quản trị viên (Admin)",
};

interface RoleLayoutShellProps {
  requiredRole: UserRole;
  onOpenQueue?: () => void;
  children: React.ReactNode;
}

export default function RoleLayoutShell({
  requiredRole,
  onOpenQueue,
  children,
}: RoleLayoutShellProps) {
  const router = useRouter();
  const {
    hydrated,
    session,
    requests,
    warehouse,
    notifications,
    markNotificationsRead,
    openProfileModal,
    logout,
  } = useWorkspace();

  useEffect(() => {
    if (hydrated && !session) {
      router.replace("/login");
    }
  }, [hydrated, session, router]);

  if (!hydrated || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-aqua-50 text-xs font-semibold text-aqua-800">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (session.role !== requiredRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-aqua-50 p-6 text-aqua-950">
        <div className="ras-card w-full max-w-md space-y-4 rounded-3xl p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h1 className="text-base font-extrabold text-aqua-950">
              Sai vai trò truy cập
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Tài khoản hiện tại có vai trò{" "}
              <strong className="text-aqua-950">
                {ROLE_LABELS[session.role]}
              </strong>
              , không thuộc khu vực{" "}
              <strong className="text-aqua-950">
                {ROLE_LABELS[requiredRole]}
              </strong>
              .
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => router.push(getRoleHomePath(session.role))}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-aqua-300 px-4 py-2.5 text-xs font-extrabold text-aqua-950 transition hover:bg-aqua-400"
            >
              Về trang {ROLE_LABELS[session.role]}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => router.push("/login"));
              }}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-aqua-line bg-white px-4 py-2.5 text-xs font-bold text-aqua-800 transition hover:bg-aqua-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myClaimedRequestsCount = requests.filter(
    (r) => r.claimedByDesigner && r.status !== "accepted",
  ).length;
  const queuedRequestsCount = requests.filter(
    (r) => r.status === "queued",
  ).length;
  const adminRestockCount = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent,
  ).length;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-aqua-50 text-aqua-950">
      <AppHeader
        session={session}
        role={requiredRole}
        myClaimedRequestsCount={myClaimedRequestsCount}
        queuedRequestsCount={queuedRequestsCount}
        adminRestockCount={adminRestockCount}
        notifications={notifications}
        onOpenQueue={onOpenQueue ?? (() => undefined)}
        onMarkNotificationsRead={markNotificationsRead}
        onOpenProfile={openProfileModal}
        onLogout={() => {
          void logout().then(() => router.push("/login"));
        }}
      />

      {children}
    </div>
  );
}
