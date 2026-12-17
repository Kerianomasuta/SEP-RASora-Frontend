"use client";

/**
 * [UI Component] Modal xem trước đề xuất tự động sửa lỗi (Auto-Fix)
 * Mục đích: Hiển thị danh sách thay đổi đề xuất, số lỗi Blocking trước/sau khi sửa và cho phép Designer áp dụng vào mô hình hiện tại.
 */


import React from "react";
import Modal from "@/components/common/Modal";
import { AutoFixProposal } from "@/lib/autoFix";
import { Wrench } from "lucide-react";

interface AutoFixDialogProps {
  proposal: AutoFixProposal;
  onApply: () => void;
  onClose: () => void;
}

export default function AutoFixDialog({
  proposal,
  onApply,
  onClose,
}: AutoFixDialogProps) {
  const { changes, blockingBefore, blockingAfter } = proposal;
  const nothingToDo = changes.length === 0;

  return (
    <Modal
      title="Xem trước đề xuất tự sửa"
      description="Chưa có gì thay đổi. Xem các bước dưới đây rồi chọn Áp dụng."
      onClose={onClose}
    >
      {nothingToDo ? (
        <p className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
          Tự sửa không xử lý được lỗi nào trong {blockingBefore} lỗi chặn hiện
          có. Mở từng lỗi để xem gợi ý và sửa trực tiếp trên bản vẽ.
        </p>
      ) : (
        <ol className="list-decimal pl-5 space-y-1.5 text-slate-700">
          {changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ol>
      )}

      <p
        className={`p-3 rounded-2xl border font-semibold ${
          blockingAfter === 0
            ? "bg-[#EAF7F3] border-[#2EB89A]/40 text-[#184A38]"
            : "bg-red-50 border-red-200 text-red-800"
        }`}
      >
        Lỗi chặn: {blockingBefore} trước khi sửa → {blockingAfter} sau khi sửa.
        {blockingAfter > 0 &&
          " Các lỗi còn lại cần bạn tự xử lý trước khi phát hành."}
      </p>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-full border border-[#E2EAE7] text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
        >
          Hủy
        </button>
        <button
          type="button"
          disabled={nothingToDo}
          onClick={onApply}
          className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-600 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
        >
          <Wrench className="w-3.5 h-3.5" aria-hidden />
          Áp dụng {changes.length} thay đổi
        </button>
      </div>
    </Modal>
  );
}
