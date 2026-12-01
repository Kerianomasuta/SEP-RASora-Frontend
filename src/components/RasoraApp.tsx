"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  AppNotification,
  ConsultationRequest,
  EquipmentCategory,
  EquipmentType,
  OrderRecord,
  PipeType,
  RasEquipment,
  RasModel,
  ReleasedVersion,
  SimulationScenario,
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
  calcEquipmentWaterVolume,
  calculateSystemMetrics,
  formatVnd,
  runAiVerification,
  runSimulation,
  SCENARIO_LABELS,
} from "@/lib/rasEngine";
import RasoraLogo from "./RasoraLogo";
import AuthScreen from "./AuthScreen";
import Canvas2D from "./Canvas2D";
import CustomerPortal from "./CustomerPortal";
import AdminConsole from "./AdminConsole";
import {
  Activity,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns2,
  Copy,
  Download,
  Droplets,
  FolderKanban,
  Gauge,
  Inbox,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Waves,
  Wrench,
  X,
} from "lucide-react";

const Viewport3D = dynamic(() => import("./Viewport3D"), { ssr: false });

const CATEGORY_META: {
  key: EquipmentCategory;
  title: string;
  badgeColor: string;
}[] = [
  {
    key: "tank",
    title: "1. Nhóm Bể Nuôi & Bồn Chứa",
    badgeColor: "#0284C7",
  },
  {
    key: "treatment",
    title: "2. Nhóm Lọc Cơ Học & Vi Sinh",
    badgeColor: "#059669",
  },
  {
    key: "utility",
    title: "3. Nhóm Bơm & Thiết Bị Oxy",
    badgeColor: "#EA580C",
  },
];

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
  const [viewMode, setViewMode] = useState<"2d" | "3d" | "split">("3d");
  const [isDesignFullscreen, setIsDesignFullscreen] = useState(false);
  const [showFullscreenInspector, setShowFullscreenInspector] = useState(false);

  useEffect(() => {
    if (!isDesignFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDesignFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDesignFullscreen]);

  const [activeDesignerTab, setActiveDesignerTab] = useState<
    "design" | "my_models" | "config" | "simulation" | "versions"
  >("design");

  const [rightInspectorTab, setRightInspectorTab] = useState<
    "properties" | "analysis"
  >("properties");

  // Collapsible Category Groups in Left Equipment Library
  const [openCategories, setOpenCategories] = useState<
    Record<EquipmentCategory, boolean>
  >({
    tank: true,
    treatment: true,
    utility: true,
  });

  // Progressive Disclosure states (Click to expand details)
  const [expandedQueueReqId, setExpandedQueueReqId] = useState<string | null>(
    "REQ-2026-01"
  );
  const [expandedModelCardId, setExpandedModelCardId] = useState<string | null>(
    null
  );
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>(
    null
  );
  const [openInspectorGroups, setOpenInspectorGroups] = useState<
    Record<string, boolean>
  >({
    size: true,
    pos: false,
    tech: true,
  });

  const [showQueueModal, setShowQueueModal] = useState(false);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [pwdOtpSent, setPwdOtpSent] = useState(false);
  const [chatDraft, setChatDraft] = useState("");

  // Interactive Time-Series Simulation State (100% Nước Ngọt)
  const [scenario, setScenario] = useState<SimulationScenario>("normal");
  const [simDurationMin, setSimDurationMin] = useState<number>(60);
  const [simWaterTempC, setSimWaterTempC] = useState<number>(28);
  const [simInitialPh, setSimInitialPh] = useState<number>(7.4);
  const [simInitialDoMgL, setSimInitialDoMgL] = useState<number>(6.8);
  const [simSpeed, setSimSpeed] = useState<number>(1);
  const [isSimRunning, setIsSimRunning] = useState<boolean>(false);
  const [simStepIndex, setSimStepIndex] = useState<number>(12);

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

  const findings = useMemo(
    () => runAiVerification(activeModel),
    [activeModel]
  );

  const simResult = useMemo(() => {
    const base = runSimulation(activeModel, scenario);
    const tempFactor = 1 + (simWaterTempC - 28) * 0.025;
    const doOffset = simInitialDoMgL - 6.8;
    const timeRatio = simDurationMin / 60;

    const customSeries = base.series.map((pt) => {
      const scaledMinute = Math.round(pt.minute * timeRatio);
      const adjustedDo = Number(
        Math.max(
          1.2,
          Math.min(9.5, pt.doMgL + doOffset - (tempFactor - 1))
        ).toFixed(2)
      );
      const adjustedTan = Number(
        Math.max(0.05, pt.tanMgL * tempFactor * Math.sqrt(timeRatio)).toFixed(2)
      );
      const adjustedTss = Number(
        Math.max(2, pt.tssMgL * tempFactor).toFixed(1)
      );
      return {
        ...pt,
        minute: scaledMinute,
        doMgL: adjustedDo,
        tanMgL: adjustedTan,
        tssMgL: adjustedTss,
      };
    });

    return {
      ...base,
      series: customSeries,
    };
  }, [activeModel, scenario, simDurationMin, simWaterTempC, simInitialDoMgL]);

  useEffect(() => {
    if (!isSimRunning) return;
    const interval = setInterval(() => {
      setSimStepIndex((prev) => {
        if (prev >= simResult.series.length - 1) {
          setIsSimRunning(false);
          return simResult.series.length - 1;
        }
        return prev + 1;
      });
    }, Math.max(180, Math.round(650 / simSpeed)));

    return () => clearInterval(interval);
  }, [isSimRunning, simSpeed, simResult.series.length]);

  const currentSimPoint =
    simResult.series[Math.min(simStepIndex, simResult.series.length - 1)] ??
    simResult.series[simResult.series.length - 1];

  const blockingFindings = findings.filter((f) => f.severity === "blocking");
  const warningFindings = findings.filter((f) => f.severity === "warning");
  const canRelease =
    blockingFindings.length === 0 &&
    warningFindings.every(
      (w) => (warningJustifications[w.id] ?? "").trim().length >= 4
    );

  const myClaimedRequests = requests.filter(
    (r) => r.claimedByDesigner && r.status !== "accepted"
  );
  const queuedRequestsCount = requests.filter(
    (r) => r.status === "queued"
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
    setRightInspectorTab("properties");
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
    if (
      activeModel.pipes.some((p) => p.fromId === fromId && p.toId === toId)
    )
      return;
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
    updateActiveModel((m) => {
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
        const pumpId = `eq-pump-auto`;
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
            id: `p-auto-pump`,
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

      if (
        !eqs.some((e) => e.type === "aerator" || e.type === "oxygen_cone")
      ) {
        const airId = `eq-air-auto`;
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
          id: `p-auto-air`,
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
    });
    pushNotif("WebSocket.io", "AI đã tự động sửa các lỗi chặn trên bản vẽ!");
  };

  const handleReleaseVersion = () => {
    if (!canRelease) return;
    const nextTag = `A${releases.length + 1}`;
    const newRel: ReleasedVersion = {
      id: `rel-${Date.now()}`,
      modelId: activeModel.id,
      requestId: activeModel.requestId ?? "REQ-2026-01",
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

  const adminRestockCount = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  ).length;
  const unreadNotifs = notifications.filter((n) => n.unread).length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F3F7F5] text-[#0F1E18] overflow-hidden">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#184A38] text-white text-xs font-semibold px-4.5 py-3 rounded-2xl shadow-xl border border-[#2EB89A]/30 flex items-center gap-2.5 ras-animate-in">
          <Sparkles className="w-4 h-4 text-[#4CC3B5] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP HEADER */}
      <header className="h-16 shrink-0 ras-glass border-b border-[#E2EAE7] shadow-[0_1px_12px_-4px_rgba(24,74,56,0.06)] px-6 flex items-center justify-between z-30">
        <div className="flex items-center gap-3.5">
          <RasoraLogo size="md" />

          {role === "designer" && (
            <div className="flex items-center gap-2 pl-2 border-l border-[#E2EAE7]">
              <button
                type="button"
                onClick={() => setShowQueueModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#EFF6FF] hover:bg-blue-100/90 border border-blue-200/70 text-[#1D4ED8] text-xs font-bold transition shadow-2xs cursor-pointer"
              >
                <Inbox className="w-3.5 h-3.5" />
                Queue ({myClaimedRequests.length}/3)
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
                setNotifications((prev) =>
                  prev.map((n) => ({ ...n, unread: false }))
                );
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
                        <span className="text-slate-400 ras-tabular">{n.time}</span>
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
            onClick={() => setShowProfileModal(true)}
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
            onClick={() => setSession(null)}
            title="Đăng xuất"
            className="p-2.5 rounded-xl border border-[#E2EAE7] bg-white hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MODAL 1: DESIGNER QUEUE (Click to expand each request) */}
      {showQueueModal && (
        <div className="fixed inset-0 z-50 bg-[#0F1E18]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-[#E2EAE7] space-y-4 text-xs ras-animate-in">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Hàng đợi Yêu cầu Thiết kế Nước Ngọt (FIFO Queue • Tối đa 3/Designer)
                </h2>
                <p className="text-slate-500">
                  Đang nhận: <strong>{myClaimedRequests.length}/3</strong> • Bấm
                  vào từng yêu cầu để xem chi tiết
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQueueModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {requests.map((req) => {
                const isExpanded = expandedQueueReqId === req.id;
                return (
                  <div
                    key={req.id}
                    className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedQueueReqId(isExpanded ? null : req.id)
                      }
                      className="w-full p-4 flex items-center justify-between text-left hover:bg-[#EAF7F3]/50 transition cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-extrabold text-[#184A38]">
                          {req.id}
                        </span>
                        <span className="font-bold text-slate-900">
                          {req.customerName} • {req.fishSpecies} ({req.scaleKg}
                          kg)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                          Cọc: {formatVnd(req.depositPaidVnd)}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="p-4 bg-white border-t border-[#E5ECE9] space-y-3">
                        <p className="text-slate-700 font-medium leading-relaxed">
                          {req.aiTechnicalBrief}
                        </p>
                        <div className="text-slate-500">
                          Nguồn nước: <strong>{req.waterSource}</strong> • Diện
                          tích: <strong>{req.areaDimensions}</strong>
                        </div>

                        {req.status === "queued" ? (
                          <button
                            type="button"
                            disabled={myClaimedRequests.length >= 3}
                            onClick={() => handleClaimRequestFromQueue(req)}
                            className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-300 text-white font-bold cursor-pointer"
                          >
                            Nhận yêu cầu từ Queue & Tạo Workspace →
                          </button>
                        ) : (
                          <div className="space-y-2 pt-2 border-t border-slate-100">
                            <div className="flex items-center justify-between">
                              <span className="text-[#184A38] font-bold">
                                ✓ Đã nhận bởi: {req.claimedByDesigner}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setRequests((prev) =>
                                    prev.map((r) =>
                                      r.id === req.id
                                        ? { ...r, specLocked: true }
                                        : r
                                    )
                                  );
                                  setShowQueueModal(false);
                                  pushNotif(
                                    "WebSocket.io",
                                    `Đã chốt thông số bản vẽ ${req.id} với Customer!`
                                  );
                                }}
                                className="px-3 py-1 rounded-full bg-[#184A38] text-white font-bold cursor-pointer"
                              >
                                {req.specLocked
                                  ? "✓ Đã chốt thông số bản vẽ"
                                  : "Chốt bản vẽ & Bắt đầu thiết kế"}
                              </button>
                            </div>

                            <div className="flex gap-2">
                              <input
                                type="text"
                                value={chatDraft}
                                onChange={(e) => setChatDraft(e.target.value)}
                                placeholder="Trao đổi với Customer để bổ sung yêu cầu..."
                                className="flex-1 rounded-full bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-1.5"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (!chatDraft.trim()) return;
                                  handleSendChatMessage(
                                    req.id,
                                    chatDraft.trim(),
                                    "designer"
                                  );
                                  setChatDraft("");
                                }}
                                className="px-4 py-1.5 rounded-full bg-[#184A38] text-white font-bold cursor-pointer"
                              >
                                Nhắn
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: PROFILE & PASSWORD CHANGE */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E5ECE9] space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-slate-900">
                Thông tin Tài khoản
              </h2>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#F8FAF9] space-y-1.5">
              <div className="font-bold text-slate-900 text-sm">
                {session.name}
              </div>
              <div className="text-slate-500">{session.email}</div>
              <div className="pt-1">
                {session.authProvider === "google" ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-bold">
                    Tag: Đăng nhập từ Google (OAuth2 / OIDC Upsert)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-[#184A38] font-bold">
                    Tài khoản Nội bộ (Email + SMS OTP)
                  </span>
                )}
              </div>
            </div>

            {session.authProvider === "google" ? (
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-100 text-blue-900 leading-relaxed">
                Tài khoản đăng nhập từ <strong>Google OAuth2</strong> nên phần{" "}
                <em>Đổi / Đặt lại mật khẩu</em> tự động được ẩn.
              </div>
            ) : (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <div className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#184A38]" />
                  Đổi mật khẩu (OTP qua Email - Nodemailer)
                </div>
                <input
                  type="password"
                  placeholder="Nhập mật khẩu mới..."
                  className="w-full rounded-2xl bg-[#F8FAF9] border border-slate-200 px-3.5 py-2"
                />
                {!pwdOtpSent ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPwdOtpSent(true);
                      pushNotif(
                        "Nodemailer",
                        `Đã gửi OTP đổi mật khẩu tới ${session.email}`
                      );
                    }}
                    className="w-full py-2.5 rounded-full bg-[#184A38] text-white font-bold cursor-pointer"
                  >
                    Gửi mã OTP tới Email
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPwdOtpSent(false);
                      setShowProfileModal(false);
                      pushNotif("Nodemailer", "Đổi mật khẩu thành công!");
                    }}
                    className="w-full py-2.5 rounded-full bg-[#2EB89A] text-white font-bold cursor-pointer"
                  >
                    Xác nhận OTP 9104 & Lưu mật khẩu
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CUSTOMER PORTAL */}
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
            versionTag,
            selectedSkus,
            designBalanceDue,
            deliveryMethod,
            recipientName,
            phone,
            address
          ) => {
            const orderItems = selectedSkus.map((s) => {
              const wh = warehouse.find((w) => w.sku === s.sku)!;
              return {
                sku: s.sku,
                name: wh.name,
                qty: s.qty,
                unitPrice: wh.unitPrice,
              };
            });
            const componentsTotal = orderItems.reduce(
              (sum, i) => sum + i.qty * i.unitPrice,
              0
            );
            const totalAmount = designBalanceDue + componentsTotal;
            const newOrd: OrderRecord = {
              id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
              customerName: session.name,
              recipientName,
              phone,
              versionTag,
              items: orderItems,
              designBalanceDue,
              componentsTotal,
              totalAmount,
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
                const bought = selectedSkus.find((s) => s.sku === w.sku);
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
              `Thanh toán PayOS ${formatVnd(totalAmount)} thành công! Đã định vị kho Geohash w3gvxb.`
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

      {/* ADMIN CONSOLE */}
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

      {/* =========================================================
          DESIGNER STUDIO (TALLER KPI CARDS + RELAXED SPACING + CATEGORIZED LIBRARY)
         ========================================================= */}
      {role === "designer" && (
        <div className="flex-1 flex flex-col px-6 py-4 gap-3.5 overflow-hidden">
          {/* 4 TALL, SPACIOUS TOP KPI CARDS WITH RELAXED LINE SPACING */}
          <div className="shrink-0 space-y-3.5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Thể tích nước */}
              <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    1. Thể tích nước hệ thống
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Waves className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
                  {metrics.totalWaterVolumeM3.toFixed(1)}{" "}
                  <span className="text-base font-bold text-slate-400">m³</span>
                </div>
                <div className="text-xs text-slate-500 leading-relaxed ras-tabular">
                  Bể nuôi:{" "}
                  <strong className="text-[#184A38]">
                    {metrics.tankWaterVolumeM3.toFixed(1)} m³
                  </strong>{" "}
                  · Khu lọc:{" "}
                  <strong className="text-slate-700">
                    {metrics.treatmentWaterVolumeM3.toFixed(1)} m³
                  </strong>
                </div>
              </div>

              {/* Card 2: Sinh khối & Mật độ nuôi */}
              <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    2. Sinh khối & Mật độ nuôi
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Gauge className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
                  {metrics.targetBiomassKg}{" "}
                  <span className="text-base font-bold text-slate-400">kg</span>
                </div>
                <div className="text-xs text-slate-500 leading-relaxed truncate ras-tabular">
                  Mật độ:{" "}
                  <strong className="text-[#184A38]">
                    {(
                      metrics.targetBiomassKg /
                      Math.max(1, metrics.tankWaterVolumeM3)
                    ).toFixed(1)}{" "}
                    kg/m³
                  </strong>{" "}
                  · {activeModel.fishLoad.species}
                </div>
              </div>

              {/* Card 3: Lưu lượng tuần hoàn & Kiểm định AI */}
              <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    3. Lưu lượng tuần hoàn & AI
                  </span>
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      blockingFindings.length === 0
                        ? "bg-[#EAF7F3] text-[#184A38]"
                        : "bg-red-50 text-red-600"
                    }`}
                  >
                    <Activity className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
                  {metrics.estimatedFlowM3h.toFixed(1)}{" "}
                  <span className="text-base font-bold text-slate-400">
                    m³/h
                  </span>
                </div>
                <div
                  className={`text-xs font-bold leading-relaxed flex items-center gap-1.5 ras-tabular ${
                    blockingFindings.length === 0
                      ? "text-[#18794E]"
                      : "text-red-600"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      blockingFindings.length === 0
                        ? "bg-[#2EB89A]"
                        : "bg-red-500"
                    }`}
                  />
                  {metrics.recirculationTurnsPerHour.toFixed(1)} vòng/giờ ·{" "}
                  {blockingFindings.length === 0
                    ? "AI đã duyệt chuẩn"
                    : `${blockingFindings.length} lỗi chặn cần sửa`}
                </div>
              </div>

              {/* Card 4: Lượng thức ăn & Tải thải TAN-N */}
              <div className="ras-card ras-card-hover rounded-3xl px-5 py-4 flex flex-col justify-between min-h-[108px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    4. Thức ăn & Phát thải Đạm (TAN)
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-[26px] font-extrabold text-[#0F1E18] py-0.5 tracking-tight ras-tabular leading-tight">
                  {(metrics.tanProductionKgDay * 1000).toFixed(1)}{" "}
                  <span className="text-base font-bold text-slate-400">
                    g/ngày
                  </span>
                </div>
                <div className="text-xs text-slate-500 leading-relaxed ras-tabular">
                  Thức ăn:{" "}
                  <strong className="text-[#184A38]">
                    {metrics.dailyFeedKg.toFixed(1)} kg/ngày
                  </strong>{" "}
                  · Lọc VS:{" "}
                  <strong className="text-slate-700">
                    {(metrics.biofilterCapacityKgTanDay * 1000).toFixed(0)}{" "}
                    g/ngày
                  </strong>
                </div>
              </div>
            </div>

            {/* Numbered Step Tabs evenly distributed across full width */}
            <div className="w-full bg-white rounded-2xl p-1.5 border border-[#E2EAE7] shadow-2xs">
              <div className="grid grid-cols-5 gap-1 w-full">
                {(
                  [
                    ["design", "01 · Thiết kế 2D/3D"],
                    [
                      "my_models",
                      `02 · Mô hình RAS của tôi (${models.length})`,
                    ],
                    ["config", "03 · Cấu hình nuôi & Mặt bằng"],
                    ["simulation", "04 · Mô phỏng theo thời gian"],
                    [
                      "versions",
                      `05 · Kiểm định AI (${findings.length}) & Phiên bản (${releases.length})`,
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveDesignerTab(key)}
                    className={`py-2 px-2.5 rounded-xl text-xs font-extrabold transition text-center relative cursor-pointer truncate ${
                      activeDesignerTab === key
                        ? "bg-[#184A38] text-white shadow-xs"
                        : "text-slate-500 hover:text-[#184A38] hover:bg-[#F4F8F6]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* =========================================================
              TAB 02: MÔ HÌNH RAS CỦA TÔI (BẤM VÀO MỚI HIỆN FULL DETAIL)
             ========================================================= */}
          {activeDesignerTab === "my_models" && (
            <div className="flex-1 overflow-y-auto bg-white rounded-3xl p-6 border border-[#E5ECE9] shadow-2xs space-y-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#11241D]">
                    Mô hình RAS của tôi ({models.length} bản thiết kế nước ngọt)
                  </h2>
                  <p className="text-slate-500">
                    Bấm vào tên từng bản thiết kế để xem thông số chi tiết hoặc
                    mở lên chỉnh sửa
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCreateNewDesignerModel}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Tạo mô hình RAS mới
                </button>
              </div>

              <div className="space-y-3">
                {models.map((m) => {
                  const mMetrics = calculateSystemMetrics(m);
                  const isCurrent = m.id === activeModel.id;
                  const isExpanded =
                    expandedModelCardId === m.id || isCurrent;

                  return (
                    <div
                      key={m.id}
                      className={`rounded-3xl border overflow-hidden transition ${
                        isCurrent
                          ? "bg-[#F2F9F6] border-[#2EB89A]"
                          : "bg-[#F8FAF9] border-[#E5ECE9]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedModelCardId(
                            expandedModelCardId === m.id ? null : m.id
                          )
                        }
                        className="w-full p-5 flex items-center justify-between text-left hover:bg-[#EAF7F3]/50 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-extrabold text-sm text-[#11241D]">
                            {m.name}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              m.status === "released"
                                ? "bg-[#EAF7F3] text-[#184A38]"
                                : "bg-amber-50 text-amber-800 border border-amber-200"
                            }`}
                          >
                            {m.status === "released"
                              ? "Đã phát hành"
                              : "Bản nháp"}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-slate-400">
                            Cập nhật: {m.updatedAt}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="p-5 bg-white border-t border-[#E5ECE9] flex flex-wrap items-center justify-between gap-4">
                          <div className="flex flex-wrap items-center gap-6 text-slate-600">
                            <div>
                              <strong>Loài cá nước ngọt:</strong>{" "}
                              {m.fishLoad.species}
                            </div>
                            <div>
                              <strong>Tổng thể tích:</strong>{" "}
                              <span className="font-mono font-bold text-[#184A38]">
                                {mMetrics.totalWaterVolumeM3.toFixed(1)} m³
                              </span>
                            </div>
                            <div>
                              <strong>Sinh khối mục tiêu:</strong>{" "}
                              <span className="font-mono font-bold text-[#184A38]">
                                {m.fishLoad.targetBiomassKg} kg
                              </span>
                            </div>
                            <div>
                              <strong>Số cụm thiết bị:</strong>{" "}
                              {m.equipments.length} thiết bị • {m.pipes.length}{" "}
                              ống
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveModelId(m.id);
                                setSelectedEqId(m.equipments[0]?.id ?? null);
                                setActiveDesignerTab("design");
                              }}
                              className="px-4 py-2 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold cursor-pointer"
                            >
                              {isCurrent
                                ? "Đang mở thiết kế"
                                : "Mở bản thiết kế"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateModel(m)}
                              title="Nhân bản thiết kế"
                              className="p-2 rounded-full bg-[#F5F8F7] border border-[#E5ECE9] hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleExportModelJson(m)}
                              title="Xuất file JSON"
                              className="p-2 rounded-full bg-[#F5F8F7] border border-[#E5ECE9] hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 03: Ô "CẤU HÌNH NUÔI & MẶT BẰNG" (CHUẨN NƯỚC NGỌT)
             ========================================================= */}
          {activeDesignerTab === "config" && (
            <div className="flex-1 overflow-y-auto bg-white rounded-3xl p-6 border border-[#E5ECE9] shadow-2xs space-y-5 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#11241D]">
                    Cấu hình Nuôi Cá Nước Ngọt & Thông số Mặt bằng (
                    {activeModel.name})
                  </h2>
                  <p className="text-slate-500">
                    Mọi thay đổi ở đây sẽ tự động tính toán lại tải lượng sinh
                    học (TAN, NO₂, NO₃), nhu cầu Oxy và kiểm định AI
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDesignerTab("design")}
                  className="px-4 py-2 rounded-full bg-[#184A38] text-white font-bold cursor-pointer"
                >
                  Lưu & Quay lại Bản vẽ 2D/3D →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-5 rounded-3xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-3.5">
                  <div className="font-extrabold text-sm text-[#184A38] flex items-center gap-1.5">
                    <Layers className="w-4 h-4" /> 1. Thông tin & Kích thước Mặt
                    bằng
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1.5">
                      Tên mô hình hệ thống RAS
                    </label>
                    <input
                      type="text"
                      value={activeModel.name}
                      onChange={(e) =>
                        updateActiveModel((m) => ({
                          ...m,
                          name: e.target.value,
                        }))
                      }
                      className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-bold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Chiều rộng đất (m)
                      </label>
                      <input
                        type="number"
                        min={6}
                        max={40}
                        value={activeModel.floorWidthM}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            floorWidthM: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Chiều dài đất (m)
                      </label>
                      <input
                        type="number"
                        min={6}
                        max={40}
                        value={activeModel.floorLengthM}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            floorLengthM: Number(e.target.value),
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white border border-[#E5ECE9] text-slate-600">
                    Tổng diện tích mặt bằng thiết kế:{" "}
                    <strong className="font-mono text-[#184A38]">
                      {activeModel.floorWidthM * activeModel.floorLengthM} m²
                    </strong>
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-3.5">
                  <div className="font-extrabold text-sm text-[#184A38] flex items-center gap-1.5">
                    <Settings2 className="w-4 h-4" /> 2. Đối tượng Cá Nước Ngọt
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1.5">
                      Loài thủy sản nước ngọt (0‰)
                    </label>
                    <select
                      value={activeModel.fishLoad.species}
                      onChange={(e) =>
                        updateActiveModel((m) => ({
                          ...m,
                          fishLoad: { ...m.fishLoad, species: e.target.value },
                        }))
                      }
                      aria-label="Loài cá nước ngọt"
                      className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-bold"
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
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Sinh khối mục tiêu (kg)
                      </label>
                      <input
                        type="number"
                        min={50}
                        step={25}
                        value={activeModel.fishLoad.targetBiomassKg}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            fishLoad: {
                              ...m.fishLoad,
                              targetBiomassKg: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold text-[#184A38]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Mật độ chuẩn (kg/m³)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={80}
                        value={activeModel.fishLoad.stockingDensityKgM3}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            fishLoad: {
                              ...m.fishLoad,
                              stockingDensityKgM3: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1.5">
                      Tỷ lệ cho ăn (% sinh khối / ngày)
                    </label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.5}
                      max={6}
                      value={activeModel.fishLoad.feedRatePct}
                      onChange={(e) =>
                        updateActiveModel((m) => ({
                          ...m,
                          fishLoad: {
                            ...m.fishLoad,
                            feedRatePct: Number(e.target.value),
                          },
                        }))
                      }
                      className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="p-5 rounded-3xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-3.5">
                  <div className="font-extrabold text-sm text-[#184A38] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> 3. Điện năng & Tải thải tự
                    động
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Đơn giá điện (đ/kWh)
                      </label>
                      <input
                        type="number"
                        step={100}
                        value={activeModel.fishLoad.electricityPriceVnd}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            fishLoad: {
                              ...m.fishLoad,
                              electricityPriceVnd: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1.5">
                        Giờ chạy máy / ngày
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={activeModel.fishLoad.operatingHoursPerDay}
                        onChange={(e) =>
                          updateActiveModel((m) => ({
                            ...m,
                            fishLoad: {
                              ...m.fishLoad,
                              operatingHoursPerDay: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full rounded-2xl bg-white border border-[#E5ECE9] px-3.5 py-2.5 font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/30 space-y-2 text-[#11241D]">
                    <div className="flex justify-between">
                      <span>Thức ăn mỗi ngày:</span>
                      <strong className="font-mono">
                        {metrics.dailyFeedKg.toFixed(2)} kg/ngày
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Phát thải TAN-N:</span>
                      <strong className="font-mono">
                        {(metrics.tanProductionKgDay * 1000).toFixed(1)} g/ngày
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Nhu cầu Oxy tối thiểu:</span>
                      <strong className="font-mono">
                        {metrics.oxygenDemandKgDay.toFixed(2)} kg O₂/ngày
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Chi phí điện ước tính:</span>
                      <strong className="font-mono text-[#184A38]">
                        {formatVnd(metrics.monthlyElectricCostVnd)}/tháng
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 04: Ô "MÔ PHỎNG THEO THỜI GIAN" (CHUẨN NƯỚC NGỌT 0‰)
             ========================================================= */}
          {activeDesignerTab === "simulation" && (
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-[#E5ECE9] shadow-2xs space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-[#11241D]">
                    Nhập Thông Số & Chạy Thử Mô Phỏng Nước Ngọt
                  </h2>
                  <p className="text-slate-500">
                    Thiết lập điều kiện nước ngọt (0‰), kịch bản sự cố và bấm{" "}
                    <strong>Chạy thử</strong> để quan sát biến thiên theo thời
                    gian
                  </p>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      1. Chọn Kịch bản Vận hành / Sự cố kiểm thử
                    </label>
                    <select
                      value={scenario}
                      onChange={(e) => {
                        setScenario(e.target.value as SimulationScenario);
                        setSimStepIndex(0);
                      }}
                      aria-label="Chọn kịch bản"
                      className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2.5 font-bold text-[#184A38]"
                    >
                      {(
                        Object.keys(SCENARIO_LABELS) as SimulationScenario[]
                      ).map((sc) => (
                        <option key={sc} value={sc}>
                          {SCENARIO_LABELS[sc]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Thời gian mô phỏng
                      </label>
                      <select
                        value={simDurationMin}
                        onChange={(e) =>
                          setSimDurationMin(Number(e.target.value))
                        }
                        aria-label="Thời gian mô phỏng"
                        className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-2 font-mono font-bold"
                      >
                        <option value={60}>60 phút (1 giờ)</option>
                        <option value={120}>120 phút (2 giờ)</option>
                        <option value={240}>240 phút (4 giờ)</option>
                        <option value={1440}>1440 phút (24 giờ)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Tốc độ tua thời gian
                      </label>
                      <select
                        value={simSpeed}
                        onChange={(e) => setSimSpeed(Number(e.target.value))}
                        aria-label="Tốc độ mô phỏng"
                        className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-2 font-mono font-bold"
                      >
                        <option value={1}>1x (Bình thường)</option>
                        <option value={2}>2x (Nhanh gấp đôi)</option>
                        <option value={4}>4x (Tua nhanh)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Nhiệt độ nước ngọt (°C)
                      </label>
                      <input
                        type="number"
                        step={0.5}
                        min={18}
                        max={36}
                        value={simWaterTempC}
                        onChange={(e) =>
                          setSimWaterTempC(Number(e.target.value))
                        }
                        className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Môi trường nước
                      </label>
                      <input
                        type="text"
                        disabled
                        value="Nước ngọt (0‰)"
                        className="w-full rounded-2xl bg-[#EAF7F3] border border-[#2EB89A]/30 px-3.5 py-2 font-bold text-[#184A38]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        DO ban đầu (mg/L)
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={3}
                        max={9}
                        value={simInitialDoMgL}
                        onChange={(e) =>
                          setSimInitialDoMgL(Number(e.target.value))
                        }
                        className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2 font-mono font-bold"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-600 mb-1">
                        Độ pH nước ngọt
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={6.0}
                        max={8.5}
                        value={simInitialPh}
                        onChange={(e) =>
                          setSimInitialPh(Number(e.target.value))
                        }
                        className="w-full rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] px-3.5 py-2 font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (simStepIndex >= simResult.series.length - 1) {
                          setSimStepIndex(0);
                        }
                        setIsSimRunning((v) => !v);
                      }}
                      className="flex-1 py-3 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold flex items-center justify-center gap-2 transition cursor-pointer"
                    >
                      {isSimRunning ? (
                        <>
                          <Pause className="w-4 h-4" /> Tạm dừng mô phỏng
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" /> Bấm Chạy Thử Mô Phỏng
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsSimRunning(false);
                        setSimStepIndex(0);
                      }}
                      className="px-4 py-3 rounded-full bg-[#F5F8F7] hover:bg-slate-200 border border-[#E5ECE9] text-slate-700 font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Đặt lại (0p)
                    </button>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-1.5">
                    <div className="flex justify-between font-bold text-[#184A38]">
                      <span>
                        Mốc thời gian đang quan sát: Phút thứ{" "}
                        {currentSimPoint.minute} / {simDurationMin} phút
                      </span>
                      <span className="font-mono">
                        Bước {simStepIndex + 1}/{simResult.series.length}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={simResult.series.length - 1}
                      value={simStepIndex}
                      onChange={(e) => {
                        setIsSimRunning(false);
                        setSimStepIndex(Number(e.target.value));
                      }}
                      className="w-full accent-[#184A38] cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-[#E5ECE9] shadow-2xs space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-sm text-[#11241D]">
                      Biểu đồ Diễn biến Chất lượng Nước Ngọt theo Thời gian (t ={" "}
                      {currentSimPoint.minute} phút)
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full font-bold text-[11px] ${
                        currentSimPoint.doMgL >= 5.0 &&
                        currentSimPoint.tanMgL <= 1.0
                          ? "bg-[#EAF7F3] text-[#184A38]"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {currentSimPoint.doMgL >= 5.0 &&
                      currentSimPoint.tanMgL <= 1.0
                        ? "Hệ thống An toàn tại mốc này"
                        : "Cảnh báo vượt ngưỡng nguy hiểm!"}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-2">
                      <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                        Oxy Hòa Tan (DO)
                      </div>
                      <div
                        className={`text-xl font-mono font-extrabold ras-tabular ${
                          currentSimPoint.doMgL < 4.5
                            ? "text-red-600"
                            : "text-[#184A38]"
                        }`}
                      >
                        {currentSimPoint.doMgL} mg/L
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            currentSimPoint.doMgL < 4.5
                              ? "bg-red-500"
                              : "bg-[#2EB89A]"
                          }`}
                          style={{
                            width: `${Math.min(100, (currentSimPoint.doMgL / 9) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Chuẩn: ≥ 5.0 mg/L
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-2">
                      <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                        Đạm Amoni (TAN-N)
                      </div>
                      <div
                        className={`text-xl font-mono font-extrabold ras-tabular ${
                          currentSimPoint.tanMgL > 1.0
                            ? "text-amber-600"
                            : "text-[#184A38]"
                        }`}
                      >
                        {currentSimPoint.tanMgL} mg/L
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            currentSimPoint.tanMgL > 1.0
                              ? "bg-amber-500"
                              : "bg-[#2EB89A]"
                          }`}
                          style={{
                            width: `${Math.min(100, (currentSimPoint.tanMgL / 2) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Chuẩn: ≤ 1.0 mg/L
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-2">
                      <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                        Chất rắn lơ lửng (TSS)
                      </div>
                      <div className="text-xl font-mono font-extrabold text-[#0F1E18] ras-tabular">
                        {currentSimPoint.tssMgL} mg/L
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            currentSimPoint.tssMgL > 25
                              ? "bg-amber-500"
                              : "bg-[#184A38]"
                          }`}
                          style={{
                            width: `${Math.min(100, (currentSimPoint.tssMgL / 40) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Chuẩn: ≤ 25 mg/L
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] space-y-2">
                      <div className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">
                        Mực nước Bể nuôi
                      </div>
                      <div className="text-xl font-mono font-extrabold text-[#1D4ED8] ras-tabular">
                        {currentSimPoint.waterLevelPct}%
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#3898EC] transition-all duration-300"
                          style={{
                            width: `${Math.min(100, currentSimPoint.waterLevelPct)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 font-medium">
                        Sai số cân bằng: {simResult.waterBalanceErrorPct}%
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#132A23] text-white rounded-3xl p-5 space-y-3">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-4">
                        <span className="flex items-center gap-1.5 text-[#2EB89A] font-bold">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#2EB89A]" />
                          Đường cong DO (mg/L)
                        </span>
                        <span className="flex items-center gap-1.5 text-amber-400 font-bold">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          Đường cong TAN (mg/L × 4)
                        </span>
                      </div>
                      <span className="font-mono text-emerald-200">
                        Nước ngọt 0‰ • Nhiệt độ: {simWaterTempC}°C • pH:{" "}
                        {simInitialPh}
                      </span>
                    </div>

                    <svg
                      viewBox="0 0 500 150"
                      className="w-full h-40 overflow-visible"
                    >
                      {[30, 75, 120].map((y) => (
                        <line
                          key={y}
                          x1={0}
                          y1={y}
                          x2={500}
                          y2={y}
                          stroke="rgba(255,255,255,0.08)"
                          strokeDasharray="4 4"
                        />
                      ))}
                      <polyline
                        fill="none"
                        stroke="rgba(46,184,154,0.25)"
                        strokeWidth={2}
                        points={simResult.series
                          .map(
                            (pt, idx) =>
                              `${(idx / (simResult.series.length - 1)) * 490},${
                                140 - (pt.doMgL / 9) * 125
                              }`
                          )
                          .join(" ")}
                      />
                      <polyline
                        fill="none"
                        stroke="#2EB89A"
                        strokeWidth={3.5}
                        points={simResult.series
                          .slice(0, simStepIndex + 1)
                          .map(
                            (pt, idx) =>
                              `${(idx / (simResult.series.length - 1)) * 490},${
                                140 - (pt.doMgL / 9) * 125
                              }`
                          )
                          .join(" ")}
                      />
                      <polyline
                        fill="none"
                        stroke="#FBBF24"
                        strokeWidth={2.5}
                        strokeDasharray="5 3"
                        points={simResult.series
                          .slice(0, simStepIndex + 1)
                          .map(
                            (pt, idx) =>
                              `${(idx / (simResult.series.length - 1)) * 490},${
                                140 - Math.min(130, pt.tanMgL * 45)
                              }`
                          )
                          .join(" ")}
                      />
                      <line
                        x1={
                          (simStepIndex / (simResult.series.length - 1)) * 490
                        }
                        y1={10}
                        x2={
                          (simStepIndex / (simResult.series.length - 1)) * 490
                        }
                        y2={142}
                        stroke="#FFFFFF"
                        strokeWidth={1.5}
                      />
                    </svg>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="font-bold text-slate-700">
                    Nhật ký phân tích mô phỏng tự động:
                  </div>
                  {simResult.alerts.map((al, i) => (
                    <div
                      key={i}
                      className="px-3.5 py-2 rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] text-slate-700 font-medium"
                    >
                      • {al}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 05: KIỂM ĐỊNH AI & PHIÊN BẢN (BẤM VÀO MỚI HIỆN FULL DETAIL)
             ========================================================= */}
          {activeDesignerTab === "versions" && (
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
              <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-[#E5ECE9] shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-[#11241D]">
                      Kết quả Kiểm định AI Design Verifier ({findings.length})
                    </h2>
                    <p className="text-slate-400">
                      Bấm vào từng mục để mở bằng chứng kỹ thuật & gợi ý sửa
                    </p>
                  </div>
                  {blockingFindings.length > 0 && (
                    <button
                      type="button"
                      onClick={handleAutoFixBlockingIssues}
                      className="px-4 py-1.5 rounded-full bg-[#184A38] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" /> Tự động sửa{" "}
                      {blockingFindings.length} lỗi chặn
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {findings.map((f) => {
                    const isOpen = expandedFindingId === f.id;
                    return (
                      <div
                        key={f.id}
                        className={`rounded-2xl border overflow-hidden ${
                          f.severity === "blocking"
                            ? "bg-red-50/60 border-red-200 text-red-950"
                            : "bg-[#F8FAF9] border-[#E5ECE9] text-slate-700"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFindingId(isOpen ? null : f.id)
                          }
                          className="w-full p-3.5 flex items-center justify-between text-left font-bold cursor-pointer"
                        >
                          <span>
                            [{f.code}] {f.title}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="uppercase text-[10px]">
                              {f.severity}
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </div>
                        </button>
                        {isOpen && (
                          <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-200/60 bg-white space-y-1.5 text-slate-600">
                            <p>
                              <strong>Bằng chứng:</strong> {f.evidence}
                            </p>
                            <p className="text-[#184A38] font-semibold">
                              <strong>Gợi ý AI:</strong> {f.suggestionText}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white rounded-3xl p-5 border border-[#E5ECE9] shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#11241D]">
                    Các Phiên bản Final đã gửi Customer ({releases.length})
                  </h2>
                  <button
                    type="button"
                    disabled={!canRelease}
                    onClick={handleReleaseVersion}
                    className="px-4 py-1.5 rounded-full bg-[#184A38] disabled:bg-slate-200 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" /> Phát hành Bản A
                    {releases.length + 1}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {releases.map((rel) => (
                    <div
                      key={rel.id}
                      className="p-4 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-1.5 leading-relaxed"
                    >
                      <div className="flex justify-between font-bold text-[#184A38]">
                        <span>
                          Bản {rel.versionTag} • Yêu cầu {rel.requestId}
                        </span>
                        <span className="text-slate-400">{rel.releasedAt}</span>
                      </div>
                      <p className="text-slate-700">
                        {rel.problemSolvedSummary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              TAB 01: KHÔNG GIAN THIẾT KẾ 2D/3D (THƯ VIỆN PHÂN LOẠI THEO NHÓM BỂ / LỌC / BƠM)
             ========================================================= */}
          {activeDesignerTab === "design" && (
            <div
              className={
                isDesignFullscreen
                  ? "fixed inset-0 z-50 bg-white flex flex-col overflow-hidden ras-animate-in"
                  : "flex-1 flex gap-4 overflow-hidden"
              }
            >
              {/* SLIM DRAW.IO-STYLE TOP BAR IN FULLSCREEN MODE */}
              {isDesignFullscreen && (
                <div className="h-13 shrink-0 bg-white border-b border-[#E2EAE7] px-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <RasoraLogo size="sm" />
                    <div className="h-5 w-px bg-[#E2EAE7]" />
                    <span className="text-xs font-extrabold text-[#0F1E18] truncate">
                      {activeModel.name}
                    </span>
                    <span className="hidden md:inline-flex px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] text-[11px] font-bold ras-tabular shrink-0">
                      {activeModel.equipments.length} thiết bị ·{" "}
                      {activeModel.pipes.length} ống
                    </span>
                  </div>

                  {/* View Mode Switcher (2D / 3D / Split 2D+3D) */}
                  <div className="flex items-center gap-1 bg-[#F3F7F5] p-1 rounded-2xl border border-[#E2EAE7] shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode("2d")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        viewMode === "2d"
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-[#184A38]"
                      }`}
                    >
                      Mặt bằng 2D
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("3d")}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        viewMode === "3d"
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-[#184A38]"
                      }`}
                    >
                      Xem 3D
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("split")}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                        viewMode === "split"
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-[#184A38]"
                      }`}
                    >
                      <Columns2 className="w-3.5 h-3.5" />
                      Song song 2D + 3D
                    </button>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowFullscreenInspector((v) => !v)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        showFullscreenInspector
                          ? "bg-[#EAF7F3] border-[#2EB89A] text-[#184A38]"
                          : "bg-white border-[#E2EAE7] text-slate-600 hover:border-[#2EB89A] hover:text-[#184A38]"
                      }`}
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Thuộc tính
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsDesignFullscreen(false)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#184A38] hover:bg-[#12382B] text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      Thu nhỏ (Esc)
                    </button>
                  </div>
                </div>
              )}

              <div
                className={
                  isDesignFullscreen
                    ? "flex-1 flex overflow-hidden"
                    : "flex-1 flex gap-4 overflow-hidden"
                }
              >
              {/* LEFT SIDEBAR: CATEGORIZED COMPONENT LIBRARY (DRAW.IO SHAPES PANEL) */}
              <aside
                className={
                  isDesignFullscreen
                    ? "w-68 shrink-0 bg-white border-r border-[#E2EAE7] p-3.5 flex flex-col justify-between overflow-hidden text-xs"
                    : "w-72 shrink-0 ras-card rounded-3xl p-4 flex flex-col justify-between overflow-hidden text-xs"
                }
              >
                <div className="space-y-3 overflow-y-auto pr-1">
                  <div className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Thư viện Thiết bị Phân loại (12 loại)
                  </div>

                  {/* Categorized Collapsible Groups: 1. Bể nuôi | 2. Lọc | 3. Bơm & Oxy */}
                  {CATEGORY_META.map((catMeta) => {
                    const itemsInCat = EQUIPMENT_CATALOG.filter(
                      (i) => i.category === catMeta.key
                    );
                    const isOpen = openCategories[catMeta.key];

                    return (
                      <div
                        key={catMeta.key}
                        className="rounded-2xl border border-[#E2EAE7] bg-[#F7FAF9] overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCategories((prev) => ({
                              ...prev,
                              [catMeta.key]: !prev[catMeta.key],
                            }))
                          }
                          className="w-full px-3.5 py-2.5 flex items-center justify-between text-left font-extrabold text-[#0F1E18] hover:bg-[#EAF7F3]/60 transition cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: catMeta.badgeColor }}
                            />
                            <span className="truncate">{catMeta.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded-full bg-white border border-[#E2EAE7] text-[10px] font-bold text-[#184A38] ras-tabular">
                              {itemsInCat.length}
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="p-2 bg-white border-t border-[#E2EAE7] space-y-1">
                            {itemsInCat.map((item) => (
                              <div
                                key={item.type}
                                draggable
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    "application/ras-equipment",
                                    item.type
                                  );
                                }}
                                onClick={() => handleAddEquipment(item.type)}
                                className="group flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#EAF7F3]/60 border border-transparent hover:border-[#2EB89A]/25 transition cursor-grab active:cursor-grabbing"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white shadow-2xs"
                                    style={{
                                      backgroundColor: item.accentColor,
                                    }}
                                  />
                                  <div className="truncate">
                                    <div className="font-semibold text-slate-800 group-hover:text-[#184A38] truncate transition">
                                      {item.label}
                                    </div>
                                    <div className="text-[10px] text-slate-400 font-mono">
                                      {item.defaultCapacity}
                                    </div>
                                  </div>
                                </div>
                                <span className="w-6 h-6 rounded-lg flex items-center justify-center text-slate-300 group-hover:bg-[#184A38] group-hover:text-white transition shrink-0">
                                  <Plus className="w-3.5 h-3.5" />
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Quick Selector for Placed Equipments on the Floor */}
                  <div className="pt-2.5 border-t border-[#E2EAE7]">
                    <div className="px-1 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#184A38]">
                      Đang đặt trên mặt bằng ({activeModel.equipments.length})
                    </div>
                    <div className="space-y-1.5 mt-1.5">
                      {activeModel.equipments.map((eq, idx) => {
                        const isSelected = selectedEquipment?.id === eq.id;
                        return (
                          <button
                            key={eq.id}
                            type="button"
                            onClick={() => {
                              setSelectedEqId(eq.id);
                              setRightInspectorTab("properties");
                            }}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-2xl text-left font-bold transition cursor-pointer ${
                              isSelected
                                ? "bg-[#184A38] text-white shadow-sm"
                                : "bg-[#F7FAF9] hover:bg-[#EAF7F3] text-slate-700 border border-transparent hover:border-[#2EB89A]/30"
                            }`}
                          >
                            <span className="truncate">
                              {idx + 1}. {eq.name}
                            </span>
                            <span
                              className={`font-mono text-[10px] ras-tabular ${
                                isSelected
                                  ? "text-emerald-200"
                                  : "text-slate-400"
                              }`}
                            >
                              +{eq.elevation}m
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canRelease}
                  onClick={handleReleaseVersion}
                  className="w-full py-2.5 rounded-2xl font-bold text-xs text-white bg-[#184A38] hover:bg-[#12382B] disabled:bg-slate-200 disabled:text-slate-400 shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer mt-3 shrink-0"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  {canRelease
                    ? `Phát hành Bản A${releases.length + 1}`
                    : `Còn ${blockingFindings.length} lỗi chặn`}
                </button>
              </aside>

              {/* CENTER: 2D / 3D / SPLIT WHITEBOARD VIEWPORT */}
              <main
                className={
                  isDesignFullscreen
                    ? "flex-1 bg-white flex flex-col overflow-hidden"
                    : "flex-1 ras-card rounded-3xl flex flex-col overflow-hidden"
                }
              >
                {!isDesignFullscreen && (
                  <div className="px-5 py-3 border-b border-[#E2EAE7] bg-[#FAFCFB] flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-2.5 text-xs font-extrabold text-[#0F1E18]">
                      <span className="w-3.5 h-3.5 rounded-full border-4 border-[#184A38] bg-[#EAF7F3]" />
                      <span>
                        {viewMode === "2d"
                          ? "Mặt bằng 2D (Kéo thiết bị & Nối ống)"
                          : viewMode === "split"
                            ? "Song song Mặt bằng 2D & Không gian 3D"
                            : "Không gian 3D (Hiển thị nhãn tên từng thiết bị)"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] text-[11px] font-bold ras-tabular">
                        {activeModel.equipments.length} thiết bị ·{" "}
                        {activeModel.pipes.length} đường ống
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1 bg-[#F3F7F5] p-1 rounded-2xl border border-[#E2EAE7]">
                        <button
                          type="button"
                          onClick={() => setViewMode("2d")}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            viewMode === "2d"
                              ? "bg-[#184A38] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#184A38]"
                          }`}
                        >
                          Mặt bằng 2D
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("3d")}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            viewMode === "3d"
                              ? "bg-[#184A38] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#184A38]"
                          }`}
                        >
                          Xem 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewMode("split")}
                          title="Chế độ Song song 2D + 3D"
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                            viewMode === "split"
                              ? "bg-[#184A38] text-white shadow-xs"
                              : "text-slate-600 hover:text-[#184A38]"
                          }`}
                        >
                          <Columns2 className="w-3.5 h-3.5" />
                          2D + 3D
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsDesignFullscreen(true);
                          setShowFullscreenInspector(false);
                        }}
                        title="Phóng to toàn màn hình thiết kế kiểu draw.io"
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#EAF7F3] hover:bg-[#184A38] text-[#184A38] hover:text-white border border-[#2EB89A]/40 text-xs font-bold transition cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                        Phóng to
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-hidden relative flex">
                  {viewMode === "2d" && (
                    <Canvas2D
                      model={activeModel}
                      selectedId={selectedEqId}
                      onSelect={(id) => {
                        setSelectedEqId(id);
                        if (id) setRightInspectorTab("properties");
                      }}
                      onMoveEquipment={handleMoveEquipment}
                      onDropNewEquipment={handleAddEquipment}
                      onAddPipe={handleAddPipe}
                      onDeletePipe={handleDeletePipe}
                      findings={findings}
                      fullBleed={isDesignFullscreen}
                    />
                  )}
                  {viewMode === "3d" && (
                    <Viewport3D
                      model={activeModel}
                      selectedId={selectedEqId}
                      onSelect={(id) => {
                        setSelectedEqId(id);
                        if (id) setRightInspectorTab("properties");
                      }}
                      onDropNewEquipment={handleAddEquipment}
                      onMoveEquipment={handleMoveEquipment}
                      findings={findings}
                      fullBleed={isDesignFullscreen}
                    />
                  )}
                  {viewMode === "split" && (
                    <div className="w-full h-full grid grid-cols-2 divide-x divide-[#E2EAE7]">
                      <Canvas2D
                        model={activeModel}
                        selectedId={selectedEqId}
                        onSelect={(id) => {
                          setSelectedEqId(id);
                          if (id) setRightInspectorTab("properties");
                        }}
                        onMoveEquipment={handleMoveEquipment}
                        onDropNewEquipment={handleAddEquipment}
                        onAddPipe={handleAddPipe}
                        onDeletePipe={handleDeletePipe}
                        findings={findings}
                        fullBleed={isDesignFullscreen}
                      />
                      <Viewport3D
                        model={activeModel}
                        selectedId={selectedEqId}
                        onSelect={(id) => {
                          setSelectedEqId(id);
                          if (id) setRightInspectorTab("properties");
                        }}
                        onDropNewEquipment={handleAddEquipment}
                        onMoveEquipment={handleMoveEquipment}
                        findings={findings}
                        fullBleed={isDesignFullscreen}
                      />
                    </div>
                  )}
                </div>

                {selectedEquipment && (
                  <div className="px-5 py-2.5 border-t border-[#E2EAE7] bg-[#FAFCFB] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                    <div className="flex items-center gap-2.5">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#184A38] text-white font-mono font-extrabold text-[11px]">
                        {selectedEquipment.sku}
                      </span>
                      <span className="font-extrabold text-[#0F1E18] uppercase">
                        {selectedEquipment.name}
                      </span>
                      <span className="text-slate-500 ras-tabular">
                        · Kích thước {selectedEquipment.width}m ×{" "}
                        {selectedEquipment.length}m × Cao{" "}
                        {selectedEquipment.height}m · Thể tích nước V ={" "}
                        <strong className="text-[#184A38]">
                          {calcEquipmentWaterVolume(selectedEquipment).toFixed(
                            2
                          )}{" "}
                          m³
                        </strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-3 ras-tabular">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#2EB89A]" />
                        Tọa độ ({selectedEquipment.x}m, {selectedEquipment.y}m)
                      </span>
                      <span className="font-mono font-bold text-[#184A38] px-2.5 py-0.5 rounded-lg bg-[#EAF7F3]">
                        Cao độ đáy: +{selectedEquipment.elevation.toFixed(2)}m
                      </span>

                      {isDesignFullscreen && (
                        <div className="flex items-center gap-1.5 pl-2 border-l border-[#E2EAE7]">
                          <button
                            type="button"
                            onClick={() =>
                              handleDuplicateEquipment(selectedEquipment)
                            }
                            title="Nhân bản thiết bị"
                            className="p-1.5 rounded-lg bg-white border border-[#E2EAE7] hover:border-[#2EB89A] text-slate-600 hover:text-[#184A38] transition cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteEquipment(selectedEquipment.id)
                            }
                            title="Xóa thiết bị"
                            className="p-1.5 rounded-lg bg-white border border-[#E2EAE7] hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowFullscreenInspector(true)}
                            className="px-2.5 py-1 rounded-lg bg-[#EAF7F3] hover:bg-[#184A38] text-[#184A38] hover:text-white font-bold transition cursor-pointer"
                          >
                            Chỉnh thông số
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </main>

              {/* RIGHT PANEL: SHOWN IN NORMAL MODE, OR ON-DEMAND DRAWER IN FULLSCREEN MODE */}
              {(!isDesignFullscreen || showFullscreenInspector) && (
                <aside
                  className={
                    isDesignFullscreen
                      ? "w-80 shrink-0 bg-white border-l border-[#E2EAE7] p-4 flex flex-col justify-between overflow-hidden text-xs ras-animate-in"
                      : "w-80 shrink-0 ras-card rounded-3xl p-4 flex flex-col justify-between overflow-hidden text-xs"
                  }
                >
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F7F5] rounded-2xl border border-[#E2EAE7] shrink-0 mb-3">
                  <button
                    type="button"
                    onClick={() => setRightInspectorTab("properties")}
                    className={`py-2 rounded-xl font-extrabold transition cursor-pointer ${
                      rightInspectorTab === "properties"
                        ? "bg-white text-[#184A38] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Thuộc tính thiết bị
                  </button>
                  <button
                    type="button"
                    onClick={() => setRightInspectorTab("analysis")}
                    className={`py-2 rounded-xl font-extrabold transition cursor-pointer ${
                      rightInspectorTab === "analysis"
                        ? "bg-white text-[#184A38] shadow-xs"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Phân tích hệ ({findings.length})
                  </button>
                </div>

                {/* TAB A: THUỘC TÍNH THIẾT BỊ (CÁC NHÓM ĐÓNG/MỞ GỌN GÀNG) */}
                {rightInspectorTab === "properties" && selectedEquipment && (
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    <div className="p-3.5 rounded-2xl bg-[#F7FAF9] border border-[#E2EAE7] flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          Thiết bị đang chọn
                        </div>
                        <div className="font-extrabold text-sm text-[#0F1E18] mt-0.5">
                          {selectedEquipment.name}
                        </div>
                        <div className="font-mono text-[11px] font-bold text-[#184A38] mt-0.5 ras-tabular">
                          {selectedEquipment.sku} •{" "}
                          {formatVnd(selectedEquipment.unitPrice)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleDuplicateEquipment(selectedEquipment)
                          }
                          title="Nhân bản thiết bị"
                          className="p-2 rounded-xl bg-white border border-[#E2EAE7] hover:border-[#2EB89A] hover:text-[#184A38] text-slate-600 transition cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteEquipment(selectedEquipment.id)
                          }
                          title="Xóa thiết bị"
                          className="p-2 rounded-xl bg-white border border-[#E2EAE7] hover:bg-red-50 hover:border-red-200 text-slate-400 hover:text-red-600 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Accordion 1: Thông tin & Kích thước */}
                    <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenInspectorGroups((p) => ({
                            ...p,
                            size: !p.size,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
                      >
                        <span>1. Thông tin & Kích thước</span>
                        {openInspectorGroups.size ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {openInspectorGroups.size && (
                        <div className="p-3.5 bg-white border-t border-[#E5ECE9] space-y-3">
                          <div>
                            <label className="block text-slate-500 mb-1">
                              Tên hiển thị trên bản vẽ 2D/3D
                            </label>
                            <input
                              type="text"
                              value={selectedEquipment.name}
                              onChange={(e) =>
                                handleUpdateEquipmentField(
                                  selectedEquipment.id,
                                  "name",
                                  e.target.value
                                )
                              }
                              className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-2 font-bold text-slate-800"
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-slate-500 mb-1">
                                Đường kính / Rộng (m)
                              </label>
                              <input
                                type="number"
                                step={0.1}
                                min={0.4}
                                max={10}
                                value={selectedEquipment.width}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  handleUpdateEquipmentField(
                                    selectedEquipment.id,
                                    "width",
                                    v
                                  );
                                  if (
                                    selectedEquipment.type === "round_tank" ||
                                    selectedEquipment.type === "nursery_tank"
                                  ) {
                                    handleUpdateEquipmentField(
                                      selectedEquipment.id,
                                      "length",
                                      v
                                    );
                                  }
                                }}
                                className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                              />
                            </div>

                            <div>
                              <label className="block text-slate-500 mb-1">
                                Chiều dài (m)
                              </label>
                              <input
                                type="number"
                                step={0.1}
                                min={0.4}
                                max={10}
                                value={selectedEquipment.length}
                                onChange={(e) =>
                                  handleUpdateEquipmentField(
                                    selectedEquipment.id,
                                    "length",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                              />
                            </div>

                            <div>
                              <label className="block text-slate-500 mb-1">
                                Chiều cao thành (m)
                              </label>
                              <input
                                type="number"
                                step={0.1}
                                min={0.4}
                                max={5}
                                value={selectedEquipment.height}
                                onChange={(e) =>
                                  handleUpdateEquipmentField(
                                    selectedEquipment.id,
                                    "height",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                              />
                            </div>

                            <div>
                              <label className="block text-slate-500 mb-1">
                                Mực nước (m)
                              </label>
                              <input
                                type="number"
                                step={0.05}
                                min={0}
                                max={selectedEquipment.height}
                                value={selectedEquipment.waterLevel}
                                onChange={(e) =>
                                  handleUpdateEquipmentField(
                                    selectedEquipment.id,
                                    "waterLevel",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#1D4ED8]"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between text-[#184A38] font-bold mb-1">
                              <span>Cao độ đáy +Z (m) [Tự chảy]</span>
                              <span className="font-mono">
                                +{selectedEquipment.elevation}m
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={1.5}
                              step={0.05}
                              value={selectedEquipment.elevation}
                              onChange={(e) =>
                                handleUpdateEquipmentField(
                                  selectedEquipment.id,
                                  "elevation",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full accent-[#184A38] cursor-pointer"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Accordion 2: Vị trí trên mặt bằng (Bấm vào mới mở) */}
                    <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenInspectorGroups((p) => ({
                            ...p,
                            pos: !p.pos,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
                      >
                        <span>2. Vị trí trên mặt bằng (X, Y, Xoay)</span>
                        {openInspectorGroups.pos ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {openInspectorGroups.pos && (
                        <div className="p-3.5 bg-white border-t border-[#E5ECE9] grid grid-cols-3 gap-2">
                          <div>
                            <label className="block text-slate-500 mb-1">
                              Tọa độ X (m)
                            </label>
                            <input
                              type="number"
                              step={0.1}
                              value={selectedEquipment.x}
                              onChange={(e) =>
                                handleUpdateEquipmentField(
                                  selectedEquipment.id,
                                  "x",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-500 mb-1">
                              Tọa độ Y (m)
                            </label>
                            <input
                              type="number"
                              step={0.1}
                              value={selectedEquipment.y}
                              onChange={(e) =>
                                handleUpdateEquipmentField(
                                  selectedEquipment.id,
                                  "y",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                            />
                          </div>
                          <div>
                            <label className="block text-slate-500 mb-1">
                              Góc xoay (°)
                            </label>
                            <input
                              type="number"
                              step={15}
                              value={selectedEquipment.rotation}
                              onChange={(e) =>
                                handleUpdateEquipmentField(
                                  selectedEquipment.id,
                                  "rotation",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2 py-1.5 font-mono font-bold"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Accordion 3: Thông số Vận hành & Kỹ thuật */}
                    <div className="rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenInspectorGroups((p) => ({
                            ...p,
                            tech: !p.tech,
                          }))
                        }
                        className="w-full px-3.5 py-2.5 flex items-center justify-between font-extrabold text-[11px] uppercase tracking-wider text-[#184A38] cursor-pointer"
                      >
                        <span>3. Thông số Vận hành & Kỹ thuật</span>
                        {openInspectorGroups.tech ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {openInspectorGroups.tech && (
                        <div className="p-3.5 bg-white border-t border-[#E5ECE9] space-y-3">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-slate-500 mb-1">
                                Công suất điện (W)
                              </label>
                              <input
                                type="number"
                                step={50}
                                value={selectedEquipment.powerW}
                                onChange={(e) =>
                                  handleUpdateEquipmentField(
                                    selectedEquipment.id,
                                    "powerW",
                                    Number(e.target.value)
                                  )
                                }
                                className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold"
                              />
                            </div>

                            {(selectedEquipment.type === "water_pump" ||
                              selectedEquipment.type === "drum_filter") && (
                              <div>
                                <label className="block text-slate-500 mb-1">
                                  Lưu lượng (m³/h)
                                </label>
                                <input
                                  type="number"
                                  step={1}
                                  value={selectedEquipment.flowCapacityM3h ?? 20}
                                  onChange={(e) =>
                                    handleUpdateEquipmentField(
                                      selectedEquipment.id,
                                      "flowCapacityM3h",
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                                />
                              </div>
                            )}

                            {selectedEquipment.type === "biofilter" && (
                              <div>
                                <label className="block text-slate-500 mb-1">
                                  Giá thể Kaldnes (m³)
                                </label>
                                <input
                                  type="number"
                                  step={0.1}
                                  value={selectedEquipment.mediaVolumeM3 ?? 1.2}
                                  onChange={(e) =>
                                    handleUpdateEquipmentField(
                                      selectedEquipment.id,
                                      "mediaVolumeM3",
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                                />
                              </div>
                            )}

                            {(selectedEquipment.type === "aerator" ||
                              selectedEquipment.type === "oxygen_cone") && (
                              <div>
                                <label className="block text-slate-500 mb-1">
                                  Cấp Oxy (kg O₂/ngày)
                                </label>
                                <input
                                  type="number"
                                  step={0.5}
                                  value={
                                    selectedEquipment.oxygenSupplyKgDay ?? 5.5
                                  }
                                  onChange={(e) =>
                                    handleUpdateEquipmentField(
                                      selectedEquipment.id,
                                      "oxygenSupplyKgDay",
                                      Number(e.target.value)
                                    )
                                  }
                                  className="w-full rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-2.5 py-1.5 font-mono font-bold text-[#184A38]"
                                />
                              </div>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-[#EAF7F3] border border-[#2EB89A]/30 flex items-center justify-between">
                            <span className="font-bold text-[#184A38]">
                              Thể tích nước hữu dụng
                            </span>
                            <span className="font-mono text-base font-extrabold text-[#184A38]">
                              {calcEquipmentWaterVolume(
                                selectedEquipment
                              ).toFixed(3)}{" "}
                              m³
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB B: PHÂN TÍCH HỆ */}
                {rightInspectorTab === "analysis" && (
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
                      <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
                        1. Phân tích Thủy lực & Tuần hoàn
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Lưu lượng bơm tổng:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {metrics.estimatedFlowM3h.toFixed(1)} m³/h
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Tần suất tuần hoàn bể:
                        </span>
                        <strong className="font-mono text-[#184A38]">
                          {metrics.recirculationTurnsPerHour.toFixed(2)}{" "}
                          vòng/giờ
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Tổng tổn thất cột áp:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {metrics.headLossM.toFixed(2)} m
                        </strong>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
                      <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
                        2. Cân bằng Vi sinh (TAN/NO₂) & Oxy
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Phát thải TAN / Khả năng lọc:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {(metrics.tanProductionKgDay * 1000).toFixed(0)}g /{" "}
                          {(metrics.biofilterCapacityKgTanDay * 1000).toFixed(0)}
                          g
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Nhu cầu O₂ / Cấp O₂:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {metrics.oxygenDemandKgDay.toFixed(1)} /{" "}
                          {metrics.oxygenSupplyKgDay.toFixed(1)} kg/ngày
                        </strong>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#F8FAF9] border border-[#E5ECE9] space-y-2">
                      <div className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
                        3. Điện năng & Dự toán Thiết bị
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Điện tiêu thụ mỗi ngày:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {metrics.dailyKwh.toFixed(1)} kWh/ngày
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">
                          Chi phí điện hàng tháng:
                        </span>
                        <strong className="font-mono text-slate-900">
                          {formatVnd(metrics.monthlyElectricCostVnd)}
                        </strong>
                      </div>
                      <div className="flex justify-between pt-1.5 border-t border-[#E5ECE9]">
                        <span className="font-bold text-[#184A38]">
                          Tổng giá trị thiết bị (BOM):
                        </span>
                        <strong className="font-mono text-[#184A38]">
                          {formatVnd(metrics.totalBomCostVnd)}
                        </strong>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[11px] uppercase tracking-wider text-[#184A38]">
                          4. AI Design Verifier ({findings.length})
                        </span>
                        {blockingFindings.length > 0 && (
                          <button
                            type="button"
                            onClick={handleAutoFixBlockingIssues}
                            className="px-2.5 py-1 rounded-full bg-[#184A38] text-white font-bold text-[10px] cursor-pointer"
                          >
                            Tự sửa lỗi
                          </button>
                        )}
                      </div>
                      {findings.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => {
                            if (f.targetId) {
                              setSelectedEqId(f.targetId);
                              setRightInspectorTab("properties");
                            }
                          }}
                          className={`p-3 rounded-2xl border space-y-1 cursor-pointer ${
                            f.severity === "blocking"
                              ? "bg-red-50/70 border-red-200 text-red-950"
                              : "bg-[#F8FAF9] border-[#E5ECE9] text-slate-700"
                          }`}
                        >
                          <div className="font-bold">{f.title}</div>
                          <div className="text-[11px] opacity-80">
                            {f.suggestionText}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </aside>
              )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
