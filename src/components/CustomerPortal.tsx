"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  ConsultationRequest,
  OrderRecord,
  ReleasedVersion,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import { calcEquipmentWaterVolume, formatVnd } from "@/lib/rasEngine";
import Canvas2D from "./Canvas2D";
import {
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Truck,
  PackageCheck,
  Send,
  Layers,
  Box,
  MapPin,
  Phone,
  QrCode,
  MessageSquare,
  FileCheck2,
  FilePlus2,
  ShoppingBag,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Droplets,
} from "lucide-react";

const Viewport3D = dynamic(() => import("./Viewport3D"), { ssr: false });

interface CustomerPortalProps {
  session: UserSession;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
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
  onSendChatMessage: (requestId: string, text: string) => void;
  onAcceptRelease: (releaseId: string) => void;
  onSendFeedback: (releaseId: string, message: string) => void;
  onCreateOrder: (
    versionTag: string,
    selectedSkus: { sku: string; qty: number }[],
    designBalanceDue: number,
    deliveryMethod: "pickup" | "shipping",
    recipientName: string,
    phone: string,
    address: string
  ) => void;
  onUpdateOrderStatus?: (
    orderId: string,
    status: OrderRecord["shippingStatus"]
  ) => void;
  onTriggerAdminRestockAlert: (sku: string) => void;
}

export default function CustomerPortal({
  session,
  requests,
  releases,
  warehouse,
  orders,
  onSubmitIntakeRequest,
  onSendChatMessage,
  onAcceptRelease,
  onSendFeedback,
  onCreateOrder,
  onUpdateOrderStatus,
  onTriggerAdminRestockAlert,
}: CustomerPortalProps) {
  const [activeTab, setActiveTab] = useState<
    "view_drawing" | "create_request" | "orders"
  >("view_drawing");

  const [selectedReleaseId, setSelectedReleaseId] = useState<string>(
    releases[releases.length - 1]?.id ?? ""
  );
  const [previewMode, setPreviewMode] = useState<"2d" | "3d">("3d");
  const [selectedPreviewEqId, setSelectedPreviewEqId] = useState<string | null>(
    null
  );
  const [policyChecked, setPolicyChecked] = useState(false);
  const [buyComponents, setBuyComponents] = useState(true);
  const [feedbackText, setFeedbackText] = useState("");
  const [chatInput, setChatInput] = useState("");

  // Click-to-expand detail states (Progressive Disclosure)
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(
    null
  );
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // Shipping & OTP Verification
  const [deliveryMethod, setDeliveryMethod] = useState<"shipping" | "pickup">(
    "shipping"
  );
  const [recipientName, setRecipientName] = useState(session.name || "Trần Minh Quân");
  const [shipPhone, setShipPhone] = useState(session.phone || "0908 552 119");
  const [shipPhoneOtpVerified, setShipPhoneOtpVerified] = useState(false);
  const [shippingAddress, setShippingAddress] = useState(
    session.address || "Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM"
  );
  const [excludedSkus, setExcludedSkus] = useState<Record<string, boolean>>({});

  // Intake Form + Deposit (100% Freshwater Only - Nước ngọt 0‰)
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

  // Live NO2 / NO3 calculation from fish biomass
  const no2EstimateKgDay = Number((scaleKg * 0.00018).toFixed(3));
  const no3EstimateKgDay = Number((scaleKg * 0.0006).toFixed(3));

  const activeRelease =
    releases.find((r) => r.id === selectedReleaseId) ?? releases[0];
  const linkedRequest =
    requests.find((r) => r.id === activeRelease?.requestId) ?? requests[0];
  const selectedPreviewEq =
    activeRelease?.snapshotModel.equipments.find(
      (e) => e.id === selectedPreviewEqId
    ) ??
    activeRelease?.snapshotModel.equipments[0] ??
    null;

  // Aggregate BOM from active release
  const bomMap = new Map<
    string,
    { sku: string; name: string; count: number; unitPrice: number }
  >();
  if (activeRelease) {
    activeRelease.snapshotModel.equipments.forEach((eq) => {
      const prev = bomMap.get(eq.sku);
      if (prev) prev.count += 1;
      else
        bomMap.set(eq.sku, {
          sku: eq.sku,
          name: eq.name,
          count: 1,
          unitPrice: eq.unitPrice,
        });
    });
  }
  const bomList = Array.from(bomMap.values());

  // System checks Warehouse: ONLY propose in-stock components; out-of-stock are not proposed
  const purchasableItems = buyComponents
    ? bomList.filter((item) => {
        const wh = warehouse.find((w) => w.sku === item.sku);
        return wh && wh.stockQty >= item.count && !excludedSkus[item.sku];
      })
    : [];

  const componentsTotal = purchasableItems.reduce(
    (sum, item) => sum + item.count * item.unitPrice,
    0
  );

  const designBalanceDue = linkedRequest
    ? Math.max(0, linkedRequest.designFeeVnd - linkedRequest.depositPaidVnd)
    : 3000000;

  const grandTotalPayOs = designBalanceDue + componentsTotal;

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#F3F7F5]">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Sub-navigation with 3 Clearly Separated Customer Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 ras-card rounded-3xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-extrabold text-[#0F1E18]">
              Cổng Khách Hàng: {session.name}
            </span>
            <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#EAF7F3] text-[#184A38] border border-[#2EB89A]/25 flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5 text-[#2EB89A]" /> Chuẩn RAS Nước Ngọt (0‰)
            </span>
            {session.authProvider === "google" && (
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200/70">
                Tag: Google OAuth2
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F3F7F5] p-1.5 rounded-2xl border border-[#E2EAE7]">
            <button
              type="button"
              onClick={() => setActiveTab("view_drawing")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "view_drawing"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              1. Xem bản vẽ ({releases.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("create_request")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "create_request"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              2. Tạo yêu cầu bản vẽ ({requests.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "orders"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              3. Tạo & xem đơn hàng ({orders.length})
            </button>
          </div>
        </div>

        {/* =========================================================
            TAB 1: XEM BẢN VẼ (CÓ NHÃN TÊN TRÊN TỪNG THIẾT BỊ 3D)
           ========================================================= */}
        {activeTab === "view_drawing" && activeRelease && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 8 cols: 2D/3D Interactive Drawing Preview with 3D Labels */}
            <div className="lg:col-span-8 ras-card rounded-3xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">
                    Phiên bản bàn giao:
                  </span>
                  {releases.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setSelectedReleaseId(rel.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                        activeRelease.id === rel.id
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "bg-[#F3F7F5] text-slate-600 border border-[#E2EAE7] hover:border-[#2EB89A]/50"
                      }`}
                    >
                      Bản {rel.versionTag} (
                      {rel.status === "accepted"
                        ? "Đã duyệt"
                        : rel.status === "revision_requested"
                          ? "Yêu cầu sửa"
                          : "Chờ duyệt"}
                      )
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 bg-[#F3F7F5] p-1 rounded-2xl border border-[#E2EAE7]">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("2d")}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      previewMode === "2d"
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#184A38]"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" /> Mặt bằng 2D
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("3d")}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      previewMode === "3d"
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-600 hover:text-[#184A38]"
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" /> Mô hình 3D (Có nhãn tên)
                  </button>
                </div>
              </div>

              <div className="h-[440px] rounded-2xl overflow-hidden border border-[#DDE7E3] shadow-inner">
                {previewMode === "3d" ? (
                  <Viewport3D
                    model={activeRelease.snapshotModel}
                    selectedId={selectedPreviewEq?.id ?? null}
                    onSelect={setSelectedPreviewEqId}
                    findings={[]}
                  />
                ) : (
                  <Canvas2D
                    model={activeRelease.snapshotModel}
                    selectedId={selectedPreviewEq?.id ?? null}
                    onSelect={setSelectedPreviewEqId}
                    onMoveEquipment={() => {}}
                    onDropNewEquipment={() => {}}
                    onAddPipe={() => {}}
                    onDeletePipe={() => {}}
                    findings={[]}
                    readOnly
                  />
                )}
              </div>

              {/* Selected Equipment Detail Strip when Customer clicks any 3D/2D equipment */}
              {selectedPreviewEq && (
                <div className="px-4 py-3 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#184A38] text-white font-mono font-bold">
                      {selectedPreviewEq.sku}
                    </span>
                    <strong className="text-slate-900 text-sm">
                      {selectedPreviewEq.name}
                    </strong>
                    <span className="text-slate-500">
                      · Kích thước {selectedPreviewEq.width}m ×{" "}
                      {selectedPreviewEq.length}m × Cao{" "}
                      {selectedPreviewEq.height}m · Thể tích nước:{" "}
                      <strong>
                        {calcEquipmentWaterVolume(selectedPreviewEq).toFixed(2)}{" "}
                        m³
                      </strong>
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#184A38]">
                    Cao độ đáy: +{selectedPreviewEq.elevation.toFixed(2)}m
                  </span>
                </div>
              )}

              {/* Problem Solved Description from Designer + AI */}
              <div className="p-4 rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/30 space-y-1.5 text-xs leading-relaxed">
                <div className="font-extrabold text-[#184A38]">
                  Mô tả giải pháp kỹ thuật & kiểm định AI (Bản{" "}
                  {activeRelease.versionTag} - Designer:{" "}
                  {activeRelease.designerName}):
                </div>
                <p className="text-slate-700">
                  {activeRelease.problemSolvedSummary} —{" "}
                  <strong>{activeRelease.qualitySummary}</strong>
                </p>
              </div>
            </div>

            {/* Right 4 cols: Approve Policy OR Request Revision + Chat with Designer */}
            <div className="lg:col-span-4 space-y-4 text-xs">
              <div className="ras-card rounded-3xl p-5 space-y-4">
                <h3 className="text-sm font-extrabold text-[#0F1E18]">
                  Nghiệm thu Bản vẽ {activeRelease.versionTag}
                </h3>

                {/* Branch (1): Policy & Accept -> Proceed to Tab 3 Order */}
                <div className="p-4 rounded-2xl bg-[#EAF7F3]/60 border border-[#2EB89A]/30 space-y-3">
                  <div className="font-extrabold text-[#184A38]">
                    Nhánh (1) — Đồng ý nghiệm thu bản vẽ:
                  </div>
                  <label className="flex items-start gap-2.5 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={policyChecked || activeRelease.policyAccepted}
                      onChange={(e) => setPolicyChecked(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-[#184A38]"
                    />
                    <span className="text-[11px] leading-relaxed font-medium">
                      <strong>Cam kết Policy:</strong> Tôi xác nhận đã đọc kỹ
                      thông số bản vẽ nước ngọt và đồng ý không phàn nàn khi hệ
                      thống vận hành đúng thiết kế.
                    </span>
                  </label>

                  <button
                    type="button"
                    disabled={!policyChecked && !activeRelease.policyAccepted}
                    onClick={() => {
                      onAcceptRelease(activeRelease.id);
                      setActiveTab("orders");
                    }}
                    className="w-full py-2.5 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Đồng ý Bản vẽ & Chuyển sang Đặt hàng
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Branch (2): Disagree & Send Real-world Feedback */}
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
                  <div className="font-extrabold text-amber-900">
                    Nhánh (2) — Chưa đồng ý (Yêu cầu chỉnh sửa):
                  </div>
                  <textarea
                    rows={2}
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Nhập điểm cần thay đổi theo tình hình thực tế của bạn để Designer sửa lại..."
                    className="w-full rounded-xl bg-white border border-amber-200 px-3 py-2 text-xs leading-relaxed"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!feedbackText.trim()) return;
                      onSendFeedback(activeRelease.id, feedbackText.trim());
                      setFeedbackText("");
                    }}
                    className="w-full py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Gửi phản hồi cho Designer sửa lại
                  </button>
                </div>
              </div>

              {/* Direct Chat with Designer (Bubble Chat UI) */}
              {linkedRequest && (
                <div className="ras-card rounded-3xl p-5 space-y-3">
                  <div className="font-extrabold text-[#0F1E18] flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4 text-[#2EB89A]" />
                      Trao đổi với Designer
                    </span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#F3F7F5] text-[#184A38] border border-[#E2EAE7]">
                      {linkedRequest.id}
                    </span>
                  </div>
                  <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {linkedRequest.chatMessages.map((m) => {
                      const isCustomerMsg = m.senderRole === "customer";
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${
                            isCustomerMsg ? "items-end" : "items-start"
                          }`}
                        >
                          <span className="text-[10px] font-bold text-slate-400 px-1.5 mb-0.5">
                            {m.senderName}
                          </span>
                          <div
                            className={`max-w-[88%] px-3.5 py-2 rounded-2xl leading-relaxed ${
                              isCustomerMsg
                                ? "bg-[#184A38] text-white rounded-br-sm"
                                : "bg-[#F3F7F5] text-slate-700 border border-[#E2EAE7] rounded-bl-sm"
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Nhắn tin cho Designer..."
                      className="flex-1 rounded-full bg-[#F7FAF9] border border-[#E2EAE7] px-3.5 py-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!chatInput.trim()) return;
                        onSendChatMessage(linkedRequest.id, chatInput.trim());
                        setChatInput("");
                      }}
                      className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition cursor-pointer"
                    >
                      Gửi
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================
            TAB 2: TẠO YÊU CẦU BẢN VẼ (CHỈ DÙNG NƯỚC NGỌT 100%)
           ========================================================= */}
        {activeTab === "create_request" && (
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
                  salinityPpt: 0, // 100% Nước ngọt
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
                  AI tính tải thải: {no2EstimateKgDay}kg NO₂ •{" "}
                  {no3EstimateKgDay}kg NO₃/ngày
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
                    <option value="Cá Trê Phi Nước Ngọt">
                      Cá Trê Phi Nước Ngọt
                    </option>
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
                    className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold text-[#184A38]"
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
                    className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-mono"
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

              {/* Mandatory Deposit (50,000 VND to 100% Design Fee via PayOS) */}
              <div className="p-4 rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/30 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#11241D]">
                    Đặt cọc bản vẽ qua PayOS (Tối thiểu 50.000đ → 100% phí bản
                    vẽ 4.500.000đ):
                  </span>
                  <span className="font-mono text-sm font-extrabold text-[#184A38]">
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
                <div className="flex justify-between text-[11px] text-slate-500">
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
                Đặt cọc {formatVnd(depositPaidVnd)} (PayOS) & Gửi yêu cầu lên
                Queue →
              </button>
            </form>

            {/* Right 5 cols: Compact List of Submitted Requests (Click to view full details) */}
            <div className="lg:col-span-5 ras-card rounded-3xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-[#0F1E18]">
                  Yêu cầu đã gửi ({requests.length})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Bấm vào từng yêu cầu để xem chi tiết thông số kỹ thuật AI &
                  tiền cọc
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
                        onClick={() =>
                          setExpandedRequestId(isOpen ? null : req.id)
                        }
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
                            {req.status === "queued"
                              ? "Chờ Queue"
                              : "Đã có Designer"}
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
        )}

        {/* =========================================================
            TAB 3: TẠO & XEM ĐƠN HÀNG (BẤM VÀO ĐƠN MỚI HIỆN FULL CHI TIẾT)
           ========================================================= */}
        {activeTab === "orders" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
            {/* Left 6 cols: Create New Order + Warehouse Component Check + Geohash Shipping */}
            <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-[#11241D]">
                    Tạo Đơn Hàng & Tất Toán Bản Vẽ ({activeRelease?.versionTag})
                  </h2>
                  <p className="text-slate-500">
                    Hệ thống tự động kiểm tra tồn kho (chỉ đề xuất thiết bị còn
                    hàng)
                  </p>
                </div>
                <label className="flex items-center gap-1.5 font-bold text-[#184A38] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={buyComponents}
                    onChange={(e) => setBuyComponents(e.target.checked)}
                    className="rounded accent-[#184A38]"
                  />
                  Mua kèm thiết bị
                </label>
              </div>

              {/* Warehouse Check List */}
              {buyComponents && (
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {bomList.map((item) => {
                    const wh = warehouse.find((w) => w.sku === item.sku);
                    const inStock = wh ? wh.stockQty >= item.count : false;
                    const isSelected = inStock && !excludedSkus[item.sku];

                    return (
                      <div
                        key={item.sku}
                        className={`flex items-center justify-between p-3 rounded-2xl border ${
                          inStock
                            ? "bg-[#F5F8F7] border-[#E5ECE9]"
                            : "bg-red-50/50 border-red-100"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          {inStock ? (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) =>
                                setExcludedSkus((prev) => ({
                                  ...prev,
                                  [item.sku]: !e.target.checked,
                                }))
                              }
                              className="rounded accent-[#184A38]"
                            />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                          )}
                          <div>
                            <div className="font-bold text-[#11241D]">
                              {item.name} × {item.count}
                            </div>
                            {inStock ? (
                              <span className="text-[10px] text-[#184A38] font-semibold">
                                Còn kho ({wh?.stockQty} cái • {wh?.shopName})
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] text-red-600 font-bold">
                                  Hết hàng (Không đề xuất)
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onTriggerAdminRestockAlert(item.sku)
                                  }
                                  className="text-[10px] font-bold underline text-[#184A38] cursor-pointer"
                                >
                                  Báo Admin nhập hàng (3)
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-slate-800">
                          {inStock
                            ? formatVnd(item.count * item.unitPrice)
                            : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Shipping + Phone OTP + GEOHASH */}
              <div className="p-4 rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] space-y-2.5">
                <div className="font-bold text-[#11241D]">
                  Phương thức nhận hàng & Xác thực SĐT (OTP):
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-white rounded-full border border-[#E5ECE9]">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("shipping")}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-full font-bold cursor-pointer ${
                      deliveryMethod === "shipping"
                        ? "bg-[#184A38] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" /> Giao hàng (Geohash)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod("pickup")}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded-full font-bold cursor-pointer ${
                      deliveryMethod === "pickup"
                        ? "bg-[#184A38] text-white"
                        : "text-slate-600"
                    }`}
                  >
                    <PackageCheck className="w-3.5 h-3.5" /> Tới lấy tại chỗ
                  </button>
                </div>

                {/* Name, Phone OTP & Shipping */}
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Họ và tên người nhận hàng:
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Nhập tên người nhận hàng..."
                      className="w-full rounded-xl bg-white border border-[#E5ECE9] px-3 py-2 text-xs font-semibold text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Số điện thoại nhận hàng & Xác thực OTP:
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1 flex items-center">
                        <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
                        <input
                          type="text"
                          value={shipPhone}
                          onChange={(e) => setShipPhone(e.target.value)}
                          className="w-full rounded-xl bg-white border border-[#E5ECE9] pl-8 pr-2 py-2"
                        />
                      </div>
                      {shipPhoneOtpVerified ? (
                        <span className="px-3 rounded-xl bg-[#EAF7F3] text-[#184A38] font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực OTP
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShipPhoneOtpVerified(true)}
                          className="px-3.5 rounded-xl bg-[#184A38] text-white font-bold cursor-pointer"
                        >
                          Xác thực OTP SĐT
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {deliveryMethod === "shipping" && (
                  <>
                    <input
                      type="text"
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      className="w-full rounded-xl bg-white border border-[#E5ECE9] px-3 py-2"
                    />
                    <div className="flex items-center justify-between text-[11px] text-[#184A38] font-semibold px-1">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> Định vị Geohash:{" "}
                        <code className="font-mono font-bold">w3gvxb</code>
                      </span>
                      <span>Kho gần nhất: Kho Củ Chi (4.2 km)</span>
                    </div>
                  </>
                )}
              </div>

              {/* Payment Summary & Create Order Button */}
              <div className="space-y-2 pt-2 border-t border-[#E5ECE9]">
                <div className="flex justify-between text-slate-500">
                  <span>Tiền bản vẽ còn lại (Đã trừ tiền cọc):</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatVnd(designBalanceDue)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>
                    Tiền thiết bị mua kèm ({purchasableItems.length} mã còn
                    kho):
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatVnd(componentsTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[#184A38] pt-1 border-t border-[#E5ECE9]">
                  <span>Tổng thanh toán qua PayOS:</span>
                  <span className="font-mono">
                    {formatVnd(grandTotalPayOs)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!shipPhoneOtpVerified || !activeRelease || !recipientName.trim()}
                  onClick={() => {
                    if (!activeRelease) return;
                    onAcceptRelease(activeRelease.id);
                    onCreateOrder(
                      activeRelease.versionTag,
                      purchasableItems.map((i) => ({
                        sku: i.sku,
                        qty: i.count,
                      })),
                      designBalanceDue,
                      deliveryMethod,
                      recipientName.trim(),
                      shipPhone,
                      shippingAddress
                    );
                  }}
                  className="w-full py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  {shipPhoneOtpVerified
                    ? `Tạo đơn hàng & Thanh toán PayOS (${formatVnd(grandTotalPayOs)})`
                    : "Vui lòng bấm Xác thực OTP SĐT để Tạo đơn hàng"}
                </button>
              </div>
            </div>

            {/* Right 6 cols: Compact Order List (Click to expand full order detail) */}
            <div className="lg:col-span-6 ras-card rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-sm font-extrabold text-[#0F1E18]">
                  Danh sách Đơn hàng đã tạo ({orders.length})
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Bấm vào từng đơn hàng để xem chi tiết thiết bị, vị trí kho
                  Geohash và Shipper
                </p>
              </div>

              <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                {orders.map((ord) => {
                  const isOpen = expandedOrderId === ord.id;
                  return (
                    <div
                      key={ord.id}
                      className={`rounded-2xl border overflow-hidden transition ${
                        isOpen
                          ? "bg-white border-[#2EB89A]/50 shadow-sm"
                          : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOrderId(isOpen ? null : ord.id)
                        }
                        className="w-full p-4 flex items-center justify-between text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-extrabold text-[#184A38]">
                              #{ord.id} • Bản {ord.versionTag}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] font-bold text-[10px]">
                              {ord.paymentGateway} Paid
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {ord.items.length} loại thiết bị • Ngày tạo:{" "}
                            {ord.createdAt}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-extrabold text-sm text-[#184A38] ras-tabular">
                            {formatVnd(ord.totalAmount)}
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
                          <div className="p-2.5 rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="text-slate-500">Người nhận hàng:</span>{" "}
                              <strong className="text-slate-900">{ord.recipientName || ord.customerName}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">SĐT nhận:</span>{" "}
                              <strong className="text-[#184A38]">{ord.phone}</strong>
                            </div>
                            <div>
                              <span className="text-slate-500">Trạng thái:</span>{" "}
                              <span
                                className={`font-bold px-2 py-0.5 rounded-full ${
                                  ord.shippingStatus === "delivered"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : ord.shippingStatus === "cancelled"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {ord.shippingStatus === "delivered" && "✓ Đã nhận thành công"}
                                {ord.shippingStatus === "cancelled" && "Đã hủy đơn"}
                                {ord.shippingStatus === "in_transit" && "Đang vận chuyển"}
                                {ord.shippingStatus === "preparing" && "Đang chuẩn bị hàng"}
                                {ord.shippingStatus === "ready_for_pickup" && "Chờ nhận tại kho"}
                              </span>
                            </div>
                          </div>

                          <div className="font-bold text-slate-800 pt-1">
                            Chi tiết linh kiện & thanh toán:
                          </div>
                          {ord.items.map((it) => (
                            <div
                              key={it.sku}
                              className="flex justify-between text-slate-600"
                            >
                              <span>
                                • {it.name} (×{it.qty})
                              </span>
                              <span className="font-mono font-semibold">
                                {formatVnd(it.qty * it.unitPrice)}
                              </span>
                            </div>
                          ))}
                          <div className="flex justify-between text-slate-600 pt-1 border-t border-slate-100">
                            <span>Tất toán phí thiết kế bản vẽ:</span>
                            <span className="font-mono font-semibold">
                              {formatVnd(ord.designBalanceDue)}
                            </span>
                          </div>
                          <div className="pt-1.5 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-slate-600">
                            <span>
                              Geohash:{" "}
                              <strong className="font-mono text-[#184A38]">
                                {ord.geohash ?? "Nhận tại kho"} (
                                {ord.nearestWarehouse ?? "—"})
                              </strong>
                            </span>
                            {ord.trackingCode && (
                              <span className="text-[#1D4ED8] font-bold">
                                Shipper: {ord.shipperName} ({ord.trackingCode})
                              </span>
                            )}
                          </div>

                          {/* ACTION BUTTONS: CANCEL OR CONFIRM SUCCESSFUL RECEIPT */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                            {ord.shippingStatus !== "delivered" && ord.shippingStatus !== "cancelled" && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onUpdateOrderStatus?.(ord.id, "cancelled")}
                                  className="px-3.5 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-600 font-bold transition cursor-pointer"
                                >
                                  Hủy đơn hàng
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateOrderStatus?.(ord.id, "delivered")}
                                  className="px-4 py-1.5 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2EB89A]" />
                                  Xác nhận đã nhận hàng thành công
                                </button>
                              </>
                            )}
                            {ord.shippingStatus === "delivered" && (
                              <span className="text-emerald-700 font-bold flex items-center gap-1 py-1">
                                <CheckCircle2 className="w-4 h-4" /> Bạn đã xác nhận nhận hàng thành công!
                              </span>
                            )}
                            {ord.shippingStatus === "cancelled" && (
                              <span className="text-red-500 font-bold py-1">
                                Đơn hàng này đã bị hủy.
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
