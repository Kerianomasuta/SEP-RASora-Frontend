"use client";

import React, { useState } from "react";
import { ConsultationRequest, UserSession } from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import { ChevronDown, ChevronUp, QrCode, Sparkles } from "lucide-react";

interface CreateRequestTabProps {
  session: UserSession;
  requests: ConsultationRequest[];
  onSubmitIntakeRequest: (
    req: Omit<
      ConsultationRequest,
      | "id"
      | "createdAt"
      | "status"
      | "aiTechnicalBrief"
      | "specLocked"
      | "chatMessages"
    >
  ) => void;
}

export default function CreateRequestTab({
  session,
  requests,
  onSubmitIntakeRequest,
}: CreateRequestTabProps) {
  const [fishSpecies, setFishSpecies] = useState("Cá Chình Bông Nước Ngọt");
  const [scaleKg, setScaleKg] = useState(400);
  const [areaDimensions, setAreaDimensions] = useState("14m x 9m (126m²)");
  const [budgetVnd, setBudgetVnd] = useState(120000000);
  const [waterSource, setWaterSource] = useState(
    "Nước ngọt (Giếng khoan đã lọc phèn)"
  );
  const [specialConditions, setSpecialConditions] = useState(
    "Hệ thống RAS nước ngọt 100%, cần tách phân tự động và có UPS dự phòng."
  );
  const designFeeVnd = 4500000;
  const [depositPaidVnd, setDepositPaidVnd] = useState(500000);
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(
    null
  );

  const no2EstimateKgDay = Number((scaleKg * 0.00018).toFixed(3));
  const no3EstimateKgDay = Number((scaleKg * 0.0006).toFixed(3));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmitIntakeRequest({
            customerName: session.name,
            fishSpecies,
            scaleKg,
            areaDimensions,
            budgetVnd,
            waterSource,
            salinityPpt: 0,
            specialConditions,
            depositPaidVnd,
            designFeeVnd,
            no2EstimateKgDay,
            no3EstimateKgDay,
          });
        }}
        className="lg:col-span-7 ras-card rounded-3xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2EAE7]">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#0F1E18]">
            <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#2EB89A]" />
            </span>
            Tạo Yêu Cầu Bản Vẽ RAS Nước Ngọt
          </div>
          <span className="px-3.5 py-1.5 rounded-full bg-[#EAF7F3] border border-[#2EB89A]/30 text-[#184A38] font-mono font-bold ras-tabular">
            AI tính tải thải: {no2EstimateKgDay}kg NO₂ • {no3EstimateKgDay}kg
            NO₃/ngày
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Loài cá nước ngọt nuôi
            </label>
            <select
              value={fishSpecies}
              onChange={(e) => setFishSpecies(e.target.value)}
              aria-label="Loài cá nước ngọt"
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-semibold"
            >
              <option value="Cá Chình Bông Nước Ngọt">
                Cá Chình Bông Nước Ngọt
              </option>
              <option value="Cá Lăng Nha Nước Ngọt">
                Cá Lăng Nha Nước Ngọt
              </option>
              <option value="Cá Rô Phi Đơn Tính Công Nghệ Cao">
                Cá Rô Phi Đơn Tính Công Nghệ Cao
              </option>
              <option value="Cá Tầm Nước Ngọt">Cá Tầm Nước Ngọt</option>
              <option value="Cá Trê Phi Nước Ngọt">Cá Trê Phi Nước Ngọt</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Khối lượng thủy sản (kg) → Tự tính NO₂/NO₃
            </label>
            <input
              type="number"
              min={50}
              value={scaleKg}
              onChange={(e) => setScaleKg(Number(e.target.value))}
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold text-[#184A38] ras-tabular"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Diện tích khu đất / mặt bằng
            </label>
            <input
              type="text"
              value={areaDimensions}
              onChange={(e) => setAreaDimensions(e.target.value)}
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 mb-1.5">
              Ngân sách đầu tư dự kiến (VNĐ)
            </label>
            <input
              type="number"
              step={5000000}
              value={budgetVnd}
              onChange={(e) => setBudgetVnd(Number(e.target.value))}
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-mono ras-tabular"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-600 mb-1.5">
              Nguồn cấp Nước Ngọt (Hệ thống cố định chuẩn Nước Ngọt 0‰)
            </label>
            <select
              value={waterSource}
              onChange={(e) => setWaterSource(e.target.value)}
              aria-label="Nguồn cấp nước ngọt"
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-semibold text-[#184A38]"
            >
              <option value="Nước ngọt (Giếng khoan đã lọc phèn)">
                Nước ngọt — Giếng khoan đã qua lắng lọc phèn (0‰)
              </option>
              <option value="Nước ngọt (Sông/Hồ đã qua lắng lọc)">
                Nước ngọt — Nước mặt Sông/Hồ đã qua hồ lắng (0‰)
              </option>
              <option value="Nước ngọt (Thủy cục đã khử Clo)">
                Nước ngọt — Nước máy thủy cục đã khử Clo (0‰)
              </option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-bold text-slate-600 mb-1.5">
              Điều kiện đặc biệt của trang trại
            </label>
            <input
              type="text"
              value={specialConditions}
              onChange={(e) => setSpecialConditions(e.target.value)}
              className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5"
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/30 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#11241D]">
              Đặt cọc bản vẽ qua PayOS (Tối thiểu 50.000đ → 100% phí bản vẽ
              4.500.000đ):
            </span>
            <span className="font-mono text-sm font-extrabold text-[#184A38] ras-tabular">
              {formatVnd(depositPaidVnd)}
            </span>
          </div>
          <input
            type="range"
            min={50000}
            max={designFeeVnd}
            step={50000}
            value={depositPaidVnd}
            onChange={(e) => setDepositPaidVnd(Number(e.target.value))}
            className="w-full accent-[#184A38] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-slate-500 ras-tabular">
            <span>Tối thiểu: 50.000 ₫</span>
            <span>
              Còn lại sau khi duyệt bản Final:{" "}
              {formatVnd(designFeeVnd - depositPaidVnd)}
            </span>
            <span>Tối đa 100%: {formatVnd(designFeeVnd)}</span>
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <QrCode className="w-4 h-4" />
          Đặt cọc {formatVnd(depositPaidVnd)} (PayOS) & Gửi yêu cầu lên Queue →
        </button>
      </form>

      <div className="lg:col-span-5 ras-card rounded-3xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F1E18]">
            Yêu cầu đã gửi ({requests.length})
          </h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Bấm vào từng yêu cầu để xem chi tiết thông số kỹ thuật AI & tiền cọc
          </p>
        </div>

        <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
          {requests.map((req) => {
            const isOpen = expandedRequestId === req.id;
            return (
              <div
                key={req.id}
                className={`rounded-2xl border overflow-hidden transition ${
                  isOpen
                    ? "bg-white border-[#2EB89A]/50 shadow-sm"
                    : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedRequestId(isOpen ? null : req.id)}
                  className="w-full p-4 flex items-center justify-between text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                >
                  <div>
                    <div className="font-mono font-extrabold text-[#184A38]">
                      {req.id} • {req.fishSpecies}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 ras-tabular">
                      Quy mô: {req.scaleKg}kg • Nước ngọt (0‰)
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF7F3] text-[#184A38]">
                      {req.status === "queued" ? "Chờ Queue" : "Đã có Designer"}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#184A38]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-3 border-t border-[#E2EAE7] border-l-4 border-l-[#184A38] bg-white space-y-2.5 text-[11px] ras-animate-in">
                    <p className="text-slate-700 leading-relaxed">
                      <strong className="text-[#184A38]">Phân tích AI:</strong>{" "}
                      {req.aiTechnicalBrief}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-slate-600 ras-tabular">
                      <div>Diện tích: {req.areaDimensions}</div>
                      <div>Nguồn nước: {req.waterSource}</div>
                      <div>
                        Đã đặt cọc PayOS:{" "}
                        <strong className="text-[#184A38]">
                          {formatVnd(req.depositPaidVnd)}
                        </strong>
                      </div>
                      <div>
                        Tổng phí bản vẽ:{" "}
                        <strong>{formatVnd(req.designFeeVnd)}</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
