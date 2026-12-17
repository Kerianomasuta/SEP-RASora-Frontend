"use client";

/**
 * [UI Component] Hộp thoại Modal dùng chung
 * Mục đích: Cung cấp khung dialog HTML chuẩn có tiêu đề, mô tả, nền mờ và xử lý đóng bằng ESC/click ngoài cho toàn ứng dụng.
 */


import React, { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  onClose: () => void;
  /** Tailwind max-width class for the panel. */
  widthClass?: string;
  children: React.ReactNode;
}

/**
 * A native modal <dialog>: Esc closes it, focus stays inside while it is open
 * and returns to the button that opened it afterwards.
 */
export default function Modal({
  title,
  description,
  onClose,
  widthClass = "max-w-md",
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      opener?.focus?.();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onCloseRef.current();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
      className={`fixed inset-0 m-auto w-[calc(100%-2rem)] ${widthClass} max-h-[90dvh] overflow-y-auto bg-white rounded-3xl p-6 shadow-2xl border border-[#E2EAE7] text-xs text-[#0F1E18] backdrop:bg-[#0F1E18]/45 backdrop:backdrop-blur-xs`}
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id={titleId} className="text-base font-extrabold text-[#0F1E18]">
              {title}
            </h2>
            {description && (
              <p id={descId} className="text-slate-600 mt-0.5">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onCloseRef.current()}
            aria-label="Đóng"
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
