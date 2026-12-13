"use client";

import React, { useMemo, useState } from "react";
import {
  AppNotification,
  ConsultationRequest,
  EquipmentType,
  OrderRecord,
  PipeType,
  RasEquipment,
  RasModel,
  ReleasedVersion,
  UserRole,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import {
  EQUIPMENT_CATALOG,
  INITIAL_MODELS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_RELEASES,
  INITIAL_REQUESTS,
  INITIAL_WAREHOUSE,
} from "@/data/mockData";
import {
  calculateSystemMetrics,
  formatVnd,
  runAiVerification,
} from "@/lib/rasEngine";
import { isValidPrice, nextVersionTag } from "@/lib/orderQuote";
import AppHeader from "@/components/common/AppHeader";
import ProfileModal from "@/components/common/ProfileModal";
import AuthScreen from "@/features/auth/AuthScreen";
import CustomerPortal from "@/features/customer/CustomerPortal";
import AdminConsole from "@/features/admin/AdminConsole";
import QueueModal from "@/features/designer/QueueModal";
import DesignerKpiBar, {
  DesignerTabKey,
} from "@/features/designer/DesignerKpiBar";
import DesignWorkspaceTab from "@/features/designer/tabs/DesignWorkspaceTab";
import MyModelsTab from "@/features/designer/tabs/MyModelsTab";
import FarmConfigTab from "@/features/designer/tabs/FarmConfigTab";
import SimulationTab from "@/features/designer/tabs/SimulationTab";
import AiVersionsTab from "@/features/designer/tabs/AiVersionsTab";
import { Sparkles } from "lucide-react";

export default function RasoraApp() {
  const [session, setSession] = useState<UserSession | null>(null);
  const [role, setRole] = useState<UserRole>("designer");

  const [models, setModels] = useState<RasModel[]>(INITIAL_MODELS);
  const [activeModelId, setActiveModelId] = useState<string>(
    INITIAL_MODELS[0].id
  );
  const [selectedEqId, setSelectedEqId] = useState<string | null>(
    INITIAL_MODELS[0].equipments[0]?.id ?? null
  );
  const [activeDesignerTab, setActiveDesignerTab] =
    useState<DesignerTabKey>("design");

  const [showQueueModal, setShowQueueModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const [warningJustifications] = useState<Record<string, string>>({
    "F-WARN-UPS": "Trang trại có sẵn máy phát dự phòng 5kVA.",
  });

  const [requests, setRequests] =
    useState<ConsultationRequest[]>(INITIAL_REQUESTS);
  const [releases, setReleases] = useState<ReleasedVersion[]>(INITIAL_RELEASES);
  const [warehouse, setWarehouse] =
    useState<WarehouseItem[]>(INITIAL_WAREHOUSE);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    INITIAL_NOTIFICATIONS
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const pushNotif = (channel: AppNotification["channel"], title: string) => {
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        channel,
        title,
        time: "Vừa xong",
        unread: true,
      },
      ...prev,
    ]);
    setToastMessage(`[${channel}] ${title}`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const activeModel = useMemo(
    () => models.find((m) => m.id === activeModelId) ?? models[0],
    [models, activeModelId]
  );

  const selectedEquipment = useMemo(
    () =>
      activeModel.equipments.find((e) => e.id === selectedEqId) ??
      activeModel.equipments[0] ??
      null,
    [activeModel, selectedEqId]
  );

  const metrics = useMemo(
    () => calculateSystemMetrics(activeModel),
    [activeModel]
  );
  const findings = useMemo(() => runAiVerification(activeModel), [activeModel]);

  const blockingFindings = findings.filter((f) => f.severity === "blocking");
  const warningFindings = findings.filter((f) => f.severity === "warning");
  const canRelease =
    blockingFindings.length === 0 &&
    warningFindings.every(
      (w) => (warningJustifications[w.id] ?? "").trim().length >= 4
    );

  const releaseRequestId = activeModel.requestId ?? "REQ-2026-01";
  const nextReleaseTag = nextVersionTag(releases, releaseRequestId);

  const myClaimedRequests = requests.filter(
    (r) => r.claimedByDesigner && r.status !== "accepted"
  );
  const queuedRequestsCount = requests.filter(
    (r) => r.status === "queued"
  ).length;
  const adminRestockCount = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  ).length;

  const updateActiveModel = (updater: (prev: RasModel) => RasModel) => {
    setModels((prev) =>
      prev.map((m) => (m.id === activeModel.id ? updater(m) : m))
    );
  };

  const handleMoveEquipment = (id: string, x: number, y: number) => {
    updateActiveModel((m) => ({
      ...m,
      equipments: m.equipments.map((eq) =>
        eq.id === id ? { ...eq, x, y } : eq
      ),
    }));
  };

  const handleAddEquipment = (
    type: EquipmentType,
    x?: number,
    y?: number
  ) => {
    const cat = EQUIPMENT_CATALOG.find((c) => c.type === type);
    if (!cat) return;
    const countOfType =
      activeModel.equipments.filter((e) => e.type === type).length + 1;
    const newEq: RasEquipment = {
      id: `eq-${Date.now().toString().slice(-4)}`,
      type,
      name: `${cat.shortTag} 0${countOfType}`,
      sku: cat.sku,
      x: x ?? Math.round((3 + Math.random() * 5) * 10) / 10,
      y: y ?? Math.round((2.5 + Math.random() * 4) * 10) / 10,
      width: cat.defaultWidth,
      length: cat.defaultLength,
      height: cat.defaultHeight,
      waterLevel: cat.defaultWaterLevel,
      elevation:
        type === "round_tank" ||
        type === "rect_tank" ||
        type === "nursery_tank"
          ? 0.25
          : 0.05,
      rotation: 0,
      powerW: cat.defaultPowerW,
      unitPrice: cat.unitPrice,
      flowCapacityM3h:
        type === "water_pump" ? 20 : type === "drum_filter" ? 30 : undefined,
      mediaVolumeM3: type === "biofilter" ? 1.4 : undefined,
      oxygenSupplyKgDay:
        type === "aerator"
          ? 5.5
          : type === "oxygen_cone"
            ? 8.0
            : undefined,
    };

    updateActiveModel((m) => ({
      ...m,
      equipments: [...m.equipments, newEq],
    }));
    setSelectedEqId(newEq.id);
  };

  const handleUpdateEquipmentField = <K extends keyof RasEquipment>(
    id: string,
    field: K,
    value: RasEquipment[K]
  ) => {
    updateActiveModel((m) => ({
      ...m,
      equipments: m.equipments.map((eq) =>
        eq.id === id ? { ...eq, [field]: value } : eq
      ),
    }));
  };

  const handleDeleteEquipment = (id: string) => {
    updateActiveModel((m) => ({
      ...m,
      equipments: m.equipments.filter((e) => e.id !== id),
      pipes: m.pipes.filter((p) => p.fromId !== id && p.toId !== id),
    }));
    setSelectedEqId(null);
  };

  const handleDuplicateEquipment = (eq: RasEquipment) => {
    const copy: RasEquipment = {
      ...eq,
      id: `eq-${Date.now().toString().slice(-4)}`,
      name: `${eq.name} (Bản sao)`,
      x: Number((eq.x + 1.2).toFixed(1)),
      y: Number((eq.y + 0.8).toFixed(1)),
    };
    updateActiveModel((m) => ({
      ...m,
      equipments: [...m.equipments, copy],
    }));
    setSelectedEqId(copy.id);
  };

  const handleAddPipe = (fromId: string, toId: string, type: PipeType) => {
    if (fromId === toId) return;
    if (activeModel.pipes.some((p) => p.fromId === fromId && p.toId === toId)) {
      return;
    }
    updateActiveModel((m) => ({
      ...m,
      pipes: [
        ...m.pipes,
        {
          id: `pipe-${Date.now().toString().slice(-4)}`,
          fromId,
          toId,
          type,
          diameterMm: type === "air" ? 34 : type === "pressure" ? 90 : 110,
          extraLengthM: 1.0,
          hasValve: true,
          valveOpen: true,
        },
      ],
    }));
  };

  const handleDeletePipe = (pipeId: string) => {
    updateActiveModel((m) => ({
      ...m,
      pipes: m.pipes.filter((p) => p.id !== pipeId),
    }));
  };

  const handleCreateNewDesignerModel = () => {
    const newId = `model-ras-${Date.now().toString().slice(-4)}`;
    const newModel: RasModel = {
      id: newId,
      name: `Hệ RAS Nước Ngọt #${models.length + 1} - Bể Ø2.8m`,
      ownerName: session?.name ?? "Nguyễn Trung Kiên",
      status: "draft",
      updatedAt: "Vừa xong",
      floorWidthM: 14,
      floorLengthM: 9,
      fishLoad: {
        species: "Cá Chình Bông Nước Ngọt",
        targetBiomassKg: 350,
        stockingDensityKgM3: 30,
        feedRatePct: 2.0,
        electricityPriceVnd: 2450,
        operatingHoursPerDay: 24,
      },
      equipments: [
        {
          id: `eq-${Date.now()}`,
          type: "round_tank",
          name: "Bể nuôi 01",
          sku: "SKU-TANK-R25",
          x: 3.0,
          y: 4.0,
          width: 2.8,
          length: 2.8,
          height: 1.4,
          waterLevel: 1.1,
          elevation: 0.3,
          rotation: 0,
          powerW: 0,
          unitPrice: 14500000,
        },
      ],
      pipes: [],
    };
    setModels((prev) => [newModel, ...prev]);
    setActiveModelId(newModel.id);
    setSelectedEqId(newModel.equipments[0].id);
    setActiveDesignerTab("design");
    pushNotif("WebSocket.io", `Đã tạo mô hình mới: "${newModel.name}"`);
  };

  const handleDuplicateModel = (m: RasModel) => {
    const copyId = `model-copy-${Date.now().toString().slice(-4)}`;
    const copyModel: RasModel = {
      ...JSON.parse(JSON.stringify(m)),
      id: copyId,
      name: `${m.name} (Bản sao)`,
      status: "draft",
      updatedAt: "Vừa xong",
    };
    setModels((prev) => [copyModel, ...prev]);
    setActiveModelId(copyId);
    setActiveDesignerTab("design");
    pushNotif("WebSocket.io", `Đã nhân bản mô hình "${copyModel.name}"`);
  };

  const handleExportModelJson = (m: RasModel) => {
    const blob = new Blob([JSON.stringify(m, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${m.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClaimRequestFromQueue = (req: ConsultationRequest) => {
    if (myClaimedRequests.length >= 3) {
      pushNotif(
        "WebSocket.io",
        "Bạn đã nhận tối đa 3/3 yêu cầu cùng lúc! Hãy hoàn thành bớt trước."
      );
      return;
    }

    setRequests((prev) =>
      prev.map((r) =>
        r.id === req.id
          ? {
              ...r,
              status: "claimed",
              claimedByDesigner: session?.name ?? "Nguyễn Trung Kiên",
            }
          : r
      )
    );

    const newWorkspaceModel: RasModel = {
      id: `ws-${req.id.toLowerCase()}`,
      name: `${req.id} • ${req.fishSpecies} (${req.scaleKg}kg)`,
      ownerName: session?.name ?? "Nguyễn Trung Kiên",
      requestId: req.id,
      status: "draft",
      updatedAt: "Vừa xong",
      floorWidthM: 14,
      floorLengthM: 9,
      fishLoad: {
        species: req.fishSpecies,
        targetBiomassKg: req.scaleKg,
        stockingDensityKgM3: 35,
        feedRatePct: 2.0,
        electricityPriceVnd: 2450,
        operatingHoursPerDay: 24,
      },
      equipments: [
        {
          id: `eq-${Date.now()}`,
          type: "round_tank",
          name: "Bể nuôi 01",
          sku: "SKU-TANK-R25",
          x: 3.0,
          y: 3.5,
          width: 2.8,
          length: 2.8,
          height: 1.4,
          waterLevel: 1.1,
          elevation: 0.25,
          rotation: 0,
          powerW: 0,
          unitPrice: 14500000,
        },
      ],
      pipes: [],
    };

    setModels((prev) => [newWorkspaceModel, ...prev]);
    setActiveModelId(newWorkspaceModel.id);
    setSelectedEqId(newWorkspaceModel.equipments[0].id);
    pushNotif(
      "WebSocket.io",
      `Đã nhận yêu cầu ${req.id} từ Queue & khởi tạo Workspace riêng!`
    );
  };

  const handleSendChatMessage = (
    requestId: string,
    text: string,
    senderRole: UserRole
  ) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              chatMessages: [
                ...r.chatMessages,
                {
                  id: `msg-${Date.now()}`,
                  senderRole,
                  senderName:
                    senderRole === "designer"
                      ? "Designer Kiên"
                      : "Customer Quân",
                  text,
                  createdAt: "Vừa xong",
                },
              ],
            }
          : r
      )
    );
  };

  const handleAutoFixBlockingIssues = () => {
    const autoFix = (m: RasModel): RasModel => {
      let eqs = m.equipments.map((eq) => {
        if (
          eq.type === "round_tank" ||
          eq.type === "rect_tank" ||
          eq.type === "nursery_tank"
        ) {
          return { ...eq, elevation: Math.max(0.3, eq.elevation) };
        }
        if (eq.type === "biofilter") {
          return { ...eq, mediaVolumeM3: 2.2 };
        }
        return eq;
      });
      const pipes = [...m.pipes];

      if (!eqs.some((e) => e.type === "water_pump")) {
        const pumpId = "eq-pump-auto";
        eqs = [
          ...eqs,
          {
            id: pumpId,
            type: "water_pump",
            name: "BƠM NƯỚC 01",
            sku: "SKU-PUMP-20",
            x: 11.2,
            y: 5.2,
            width: 0.7,
            length: 0.5,
            height: 0.6,
            waterLevel: 0,
            elevation: 0,
            rotation: 0,
            powerW: 750,
            unitPrice: 5600000,
            flowCapacityM3h: 25,
          },
        ];
        if (eqs.length > 1) {
          pipes.push({
            id: "p-auto-pump",
            fromId: eqs[eqs.length - 2].id,
            toId: pumpId,
            type: "pressure",
            diameterMm: 90,
            extraLengthM: 1.0,
            hasValve: true,
            valveOpen: true,
          });
        }
      }

      if (!eqs.some((e) => e.type === "aerator" || e.type === "oxygen_cone")) {
        const airId = "eq-air-auto";
        eqs = [
          ...eqs,
          {
            id: airId,
            type: "aerator",
            name: "SỤC KHÍ 01",
            sku: "SKU-OXY-800",
            x: 5.2,
            y: 1.5,
            width: 0.8,
            length: 0.6,
            height: 0.7,
            waterLevel: 0,
            elevation: 0.2,
            rotation: 0,
            powerW: 550,
            unitPrice: 8900000,
            oxygenSupplyKgDay: 6.5,
          },
        ];
        pipes.push({
          id: "p-auto-air",
          fromId: airId,
          toId: eqs[0].id,
          type: "air",
          diameterMm: 34,
          extraLengthM: 1.5,
          hasValve: true,
          valveOpen: true,
        });
      }

      return { ...m, equipments: eqs, pipes };
    };
    const fixed = autoFix(activeModel);
    const remaining = runAiVerification(fixed).filter(
      (f) => f.severity === "blocking"
    ).length;
    updateActiveModel(() => fixed);
    pushNotif(
      "WebSocket.io",
      remaining === 0
        ? "Đã sửa hết lỗi chặn trên bản vẽ."
        : `Đã thử tự sửa, bản vẽ còn ${remaining} lỗi chặn cần bạn xử lý.`
    );
  };

  const handleReleaseVersion = () => {
    if (!canRelease) return;
    const nextTag = nextReleaseTag;
    const newRel: ReleasedVersion = {
      id: `rel-${Date.now()}`,
      modelId: activeModel.id,
      requestId: releaseRequestId,
      versionTag: nextTag,
      releasedAt: new Date().toLocaleString("vi-VN"),
      designerName: session?.name ?? "Nguyễn Trung Kiên",
      problemSolvedSummary: `Hệ thống RAS Nước Ngọt ${metrics.totalWaterVolumeM3.toFixed(1)}m³ xử lý NO₂/NO₃ đạt chuẩn & cấp ${metrics.oxygenSupplyKgDay.toFixed(1)}kg Oxy/ngày.`,
      qualitySummary: "Đạt 100% quy tắc AI Design Verifier.",
      acceptedWarnings: [],
      policyAccepted: false,
      status: "pending_review",
      customerFeedback: [],
      snapshotModel: JSON.parse(JSON.stringify(activeModel)),
    };
    setReleases((prev) => [...prev, newRel]);
    updateActiveModel((m) => ({ ...m, status: "released" }));
    pushNotif(
      "WebSocket.io",
      `Đã phát hành bản Final ${nextTag} cho Customer qua WebSocket & FCM!`
    );
  };

  if (!session) {
    return (
      <AuthScreen
        onLoginSuccess={(loggedInSession) => {
          setSession(loggedInSession);
          setRole(loggedInSession.role);
        }}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-aqua-50 text-aqua-950 overflow-hidden">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-aqua-300 text-aqua-950 text-xs font-semibold px-4.5 py-3 rounded-2xl shadow-xl border border-aqua-600/30 flex items-center gap-2.5 ras-animate-in">
          <Sparkles className="w-4 h-4 text-aqua-800 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <AppHeader
        session={session}
        role={role}
        myClaimedRequestsCount={myClaimedRequests.length}
        queuedRequestsCount={queuedRequestsCount}
        adminRestockCount={adminRestockCount}
        notifications={notifications}
        onOpenQueue={() => setShowQueueModal(true)}
        onMarkNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
        }
        onOpenProfile={() => setShowProfileModal(true)}
        onLogout={() => setSession(null)}
      />

      {showQueueModal && (
        <QueueModal
          requests={requests}
          myClaimedCount={myClaimedRequests.length}
          onClose={() => setShowQueueModal(false)}
          onClaimRequest={handleClaimRequestFromQueue}
          onLockSpec={(reqId) => {
            setRequests((prev) =>
              prev.map((r) => (r.id === reqId ? { ...r, specLocked: true } : r))
            );
            pushNotif(
              "WebSocket.io",
              `Đã chốt thông số bản vẽ ${reqId} với Customer!`
            );
          }}
          onSendChat={(reqId, txt) =>
            handleSendChatMessage(reqId, txt, "designer")
          }
        />
      )}

      {showProfileModal && (
        <ProfileModal
          session={session}
          onClose={() => setShowProfileModal(false)}
          onNotify={pushNotif}
        />
      )}

      {role === "customer" && (
        <CustomerPortal
          session={session}
          requests={requests}
          releases={releases}
          warehouse={warehouse}
          orders={orders}
          onSubmitIntakeRequest={(newReq) => {
            const id = `REQ-2026-0${requests.length + 1}`;
            setRequests((prev) => [
              {
                ...newReq,
                id,
                createdAt: "Vừa xong",
                status: "queued",
                specLocked: false,
                chatMessages: [],
                aiTechnicalBrief: `${newReq.scaleKg}kg ${newReq.fishSpecies} (Nước ngọt 0‰) sinh ${newReq.no2EstimateKgDay}kg NO₂ & ${newReq.no3EstimateKgDay}kg NO₃/ngày.`,
              },
              ...prev,
            ]);
            pushNotif(
              "WebSocket.io",
              `Đã nhận cọc ${formatVnd(newReq.depositPaidVnd)} (PayOS) & đẩy ${id} vào Queue!`
            );
          }}
          onSendChatMessage={(reqId, txt) =>
            handleSendChatMessage(reqId, txt, "customer")
          }
          onAcceptRelease={(relId) => {
            setReleases((prev) =>
              prev.map((r) =>
                r.id === relId
                  ? { ...r, policyAccepted: true, status: "accepted" }
                  : r
              )
            );
          }}
          onSendFeedback={(relId, msg) => {
            setReleases((prev) =>
              prev.map((r) =>
                r.id === relId
                  ? {
                      ...r,
                      status: "revision_requested",
                      customerFeedback: [
                        ...r.customerFeedback,
                        {
                          id: `fb-${Date.now()}`,
                          author: session.name,
                          message: msg,
                          createdAt: "Vừa xong",
                        },
                      ],
                    }
                  : r
              )
            );
            pushNotif(
              "WebSocket.io",
              `Customer gửi phản hồi thực tế yêu cầu sửa bản vẽ: "${msg}"`
            );
          }}
          onTriggerAdminRestockAlert={(sku) => {
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku ? { ...w, restockAlertSent: true } : w
              )
            );
            pushNotif(
              "WebSocket.io",
              `Mã ${sku} hết hàng -> Hệ thống đã báo Admin nhập kho (Nhánh 3)!`
            );
          }}
          onCreateOrder={(
            quote,
            deliveryMethod,
            recipientName,
            phone,
            address
          ) => {
            if (quote.totalAmount <= 0) return;
            const newOrd: OrderRecord = {
              id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
              customerName: session.name,
              recipientName,
              phone,
              requestId: quote.requestId,
              versionTag: quote.versionTag,
              items: quote.items,
              designBalanceDue: quote.designBalanceDue,
              componentsTotal: quote.componentsTotal,
              totalAmount: quote.totalAmount,
              paymentGateway: "PayOS",
              deliveryMethod,
              address,
              geohash: deliveryMethod === "shipping" ? "w3gvxb" : undefined,
              nearestWarehouse:
                deliveryMethod === "shipping"
                  ? "Kho Củ Chi (4.2 km)"
                  : undefined,
              paymentStatus: "paid",
              shippingStatus: "in_transit",
              shipperName: "Lê Văn Tùng",
              trackingCode: `VN-${Math.floor(1000 + Math.random() * 9000)}`,
              createdAt: "Vừa xong",
            };
            setWarehouse((prev) =>
              prev.map((w) => {
                const bought = quote.items.find((s) => s.sku === w.sku);
                if (!bought) return w;
                const nextQty = Math.max(0, w.stockQty - bought.qty);
                return {
                  ...w,
                  stockQty: nextQty,
                  restockAlertSent: nextQty === 0,
                };
              })
            );
            setOrders((prev) => [newOrd, ...prev]);
            pushNotif(
              "FCM",
              `Thanh toán PayOS ${formatVnd(quote.totalAmount)} thành công! Đã định vị kho Geohash w3gvxb.`
            );
          }}
          onUpdateOrderStatus={(orderId, status) => {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId ? { ...o, shippingStatus: status } : o
              )
            );
            pushNotif(
              "WebSocket.io",
              status === "delivered"
                ? `Khách hàng đã xác nhận nhận hàng thành công đơn #${orderId}!`
                : status === "cancelled"
                  ? `Khách hàng đã hủy đơn hàng #${orderId}!`
                  : `Cập nhật trạng thái đơn #${orderId} -> ${status}`
            );
          }}
        />
      )}

      {role === "admin" && (
        <AdminConsole
          warehouse={warehouse}
          orders={orders}
          requests={requests}
          auditLogs={[]}
          onRestockItem={(sku, addQty) => {
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku
                  ? {
                      ...w,
                      stockQty: w.stockQty + addQty,
                      restockAlertSent: false,
                    }
                  : w
              )
            );
            pushNotif(
              "WebSocket.io",
              `Admin đã nhập thêm +${addQty} thiết bị cho mã ${sku}!`
            );
          }}
          onUpdatePrice={(sku, newPrice) => {
            if (!isValidPrice(newPrice)) return;
            setWarehouse((prev) =>
              prev.map((w) =>
                w.sku === sku ? { ...w, unitPrice: newPrice } : w
              )
            );
          }}
          onUpdateOrderStatus={(orderId, status) => {
            setOrders((prev) =>
              prev.map((o) =>
                o.id === orderId ? { ...o, shippingStatus: status } : o
              )
            );
            pushNotif(
              "WebSocket.io",
              `Admin đã cập nhật trạng thái đơn #${orderId} -> ${status}`
            );
          }}
        />
      )}

      {role === "designer" && (
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-[var(--surface-canvas)]">
          <DesignerKpiBar
            activeModel={activeModel}
            metrics={metrics}
            blockingCount={blockingFindings.length}
            findingsCount={findings.length}
            modelsCount={models.length}
            releasesCount={releases.length}
            activeTab={activeDesignerTab}
            onSelectTab={setActiveDesignerTab}
          />

          {activeDesignerTab === "design" && (
            <DesignWorkspaceTab
              activeModel={activeModel}
              selectedEquipment={selectedEquipment}
              selectedEqId={selectedEqId}
              metrics={metrics}
              findings={findings}
              blockingCount={blockingFindings.length}
              canRelease={canRelease}
              nextReleaseTag={nextReleaseTag}
              onSelectEq={setSelectedEqId}
              onAddEquipment={handleAddEquipment}
              onMoveEquipment={handleMoveEquipment}
              onUpdateEquipmentField={handleUpdateEquipmentField}
              onDuplicateEquipment={handleDuplicateEquipment}
              onDeleteEquipment={handleDeleteEquipment}
              onAddPipe={handleAddPipe}
              onDeletePipe={handleDeletePipe}
              onAutoFixBlocking={handleAutoFixBlockingIssues}
              onReleaseVersion={handleReleaseVersion}
            />
          )}

          {activeDesignerTab === "my_models" && (
            <MyModelsTab
              models={models}
              activeModelId={activeModel.id}
              onCreateModel={handleCreateNewDesignerModel}
              onOpenModel={(m) => {
                setActiveModelId(m.id);
                setSelectedEqId(m.equipments[0]?.id ?? null);
                setActiveDesignerTab("design");
              }}
              onDuplicateModel={handleDuplicateModel}
              onExportModelJson={handleExportModelJson}
            />
          )}

          {activeDesignerTab === "config" && (
            <FarmConfigTab
              activeModel={activeModel}
              metrics={metrics}
              onUpdateModel={updateActiveModel}
              onBackToDesign={() => setActiveDesignerTab("design")}
            />
          )}

          {activeDesignerTab === "simulation" && (
            <SimulationTab activeModel={activeModel} />
          )}

          {activeDesignerTab === "versions" && (
            <AiVersionsTab
              findings={findings}
              blockingCount={blockingFindings.length}
              releases={releases}
              canRelease={canRelease}
              nextReleaseTag={nextReleaseTag}
              onAutoFixBlocking={handleAutoFixBlockingIssues}
              onReleaseVersion={handleReleaseVersion}
            />
          )}
        </div>
      )}
    </div>
  );
}
