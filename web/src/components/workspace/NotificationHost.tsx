"use client";

/**
 * [UI Component] Trình hiển thị Pop-up thông báo (Toast) và hộp thoại xác nhận toàn cục
 * Mục đích: Hiển thị mọi thông báo thành công/lỗi/cảnh báo/thông tin dưới dạng pop-up nổi góc trên phải và hộp thoại xác nhận trong ứng dụng thay thế hoàn toàn dialog mặc định của trình duyệt.
 */

import React from "react";
import Modal from "@/components/common/Modal";
import { useWorkspace, type ToastTone } from "./WorkspaceProvider";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

const TONE_STYLES: Record<
  ToastTone,
  { wrap: string; icon: React.ReactNode }
> = {
  success: {
    wrap: "border-emerald-200 bg-white text-emerald-950 shadow-emerald-950/10",
    icon: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />,
  },
  error: {
    wrap: "border-red-200 bg-white text-red-900 shadow-red-950/10",
    icon: <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />,
  },
  warning: {
    wrap: "border-amber-200 bg-white text-amber-950 shadow-amber-950/10",
    icon: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />,
  },
  info: {
    wrap: "border-aqua-300 bg-white text-aqua-950 shadow-aqua-950/10",
    icon: <Info className="mt-0.5 h-4 w-4 shrink-0 text-aqua-700" />,
  },
};

export default function NotificationHost() {
  const { toasts, dismissToast, confirmDialog, resolveConfirmDialog } =
    useWorkspace();

  return (
    <>
      {/* Global floating pop-up notifications */}
      <div
        aria-live="polite"
        aria-label="Thông báo hệ thống"
        className="pointer-events-none fixed top-5 right-5 z-[90] flex w-[min(92vw,380px)] flex-col gap-2.5"
      >
        {toasts.map((toast) => {
          const style = TONE_STYLES[toast.tone];
          return (
            <div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              className={`ras-animate-in pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md ${style.wrap}`}
            >
              <div className="flex items-start gap-2.5">
                {style.icon}
                <span className="leading-relaxed">{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Đóng thông báo"
                className="cursor-pointer rounded-lg p-1 opacity-60 transition hover:bg-slate-100 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Global in-app confirmation pop-up (replaces browser window.confirm) */}
      {confirmDialog && (
        <Modal
          title={confirmDialog.title}
          onClose={() => resolveConfirmDialog(false)}
          widthClass="max-w-md"
        >
          <div className="space-y-4 text-xs">
            <p className="leading-relaxed text-slate-700">
              {confirmDialog.message}
            </p>
            <div className="flex items-center justify-end gap-2 border-t border-aqua-line pt-3">
              <button
                type="button"
                onClick={() => resolveConfirmDialog(false)}
                className="cursor-pointer rounded-xl border border-aqua-line bg-white px-4 py-2 font-bold text-aqua-800 transition hover:bg-aqua-50"
              >
                {confirmDialog.cancelLabel ?? "Hủy"}
              </button>
              <button
                type="button"
                onClick={() => resolveConfirmDialog(true)}
                className={`cursor-pointer rounded-xl px-4 py-2 font-extrabold transition ${
                  confirmDialog.tone === "danger"
                    ? "bg-red-600 text-white hover:bg-red-700"
                    : "bg-aqua-300 text-aqua-950 hover:bg-aqua-400"
                }`}
              >
                {confirmDialog.confirmLabel ?? "Xác nhận"}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
