"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { AdminUserRecord, INITIAL_ADMIN_USERS } from "@/data/adminMockData";
import {
  applyUserChange,
  signIn,
  SignInInput,
  UserChange,
  userChangeBlocker,
} from "@/lib/accounts";
import { AutoFixProposal, proposeAutoFix } from "@/lib/autoFix";
import { clearState, loadState, saveState } from "@/lib/storage";
import AutoFixDialog from "@/features/designer/AutoFixDialog";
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

const DESIGNER_TABS: DesignerTabKey[] = [
  "design",
  "my_models",
  "config",
  "simulation",
  "versions",
];

interface StoredState {
  session: UserSession | null;
  models: RasModel[];
  activeModelId: string;
  activeDesignerTab: DesignerTabKey;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  users: AdminUserRecord[];
}

interface UndoState {
  modelId: string;
  past: RasModel[];
  future: RasModel[];
}

const EMPTY_UNDO: UndoState = { modelId: "", past: [], future: [] };
const UNDO_LIMIT = 50;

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
  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);
  const [hydrated, setHydrated] = useState(false);
  const [undo, setUndo] = useState<UndoState>(EMPTY_UNDO);
  const lastEdit = useRef({ key: "", at: 0 });
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [autoFixProposal, setAutoFixProposal] =
    useState<AutoFixProposal | null>(null);

  // Restore the last session and data once, in the browser.
  useEffect(() => {
    const saved = loadState<StoredState>();
    if (saved) {
      if (Array.isArray(saved.models) && saved.models.length > 0) {
        setModels(saved.models);
        const activeId =
          saved.models.find((m) => m.id === saved.activeModelId)?.id ??
          saved.models[0].id;
        setActiveModelId(activeId);
        setSelectedEqId(null);
      }
      if (Array.isArray(saved.requests)) setRequests(saved.requests);
      if (Array.isArray(saved.releases)) setReleases(saved.releases);
      if (Array.isArray(saved.warehouse)) setWarehouse(saved.warehouse);
      if (Array.isArray(saved.orders)) setOrders(saved.orders);
      if (Array.isArray(saved.notifications))
        setNotifications(saved.notifications);
      if (Array.isArray(saved.users)) setUsers(saved.users);
      if (saved.activeDesignerTab && DESIGNER_TABS.includes(saved.activeDesignerTab))
        setActiveDesignerTab(saved.activeDesignerTab);
      const savedUser =
        saved.session &&
        (saved.users ?? INITIAL_ADMIN_USERS).find(
          (u) => u.id === saved.session?.id
        );
      // A locked account is signed out on the next load.
      if (saved.session && savedUser?.status === "active") {
        setSession({ ...saved.session, role: savedUser.role });
        setRole(savedUser.role);
      }
    }
    const hashTab = window.location.hash.slice(1) as DesignerTabKey;
    if (DESIGNER_TABS.includes(hashTab)) setActiveDesignerTab(hashTab);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveState<StoredState>({
      session,
      models,
      activeModelId,
      activeDesignerTab,
      requests,
      releases,
      warehouse,
      orders,
      notifications,
      users,
    });
  }, [
    hydrated,
    session,
    models,
    activeModelId,
    activeDesignerTab,
    requests,
    releases,
    warehouse,
    orders,
    notifications,
    users,
  ]);

  // The designer tab lives in the URL, so Back moves between tabs.
  useEffect(() => {
    const onHashChange = () => {
      const tab = window.location.hash.slice(1) as DesignerTabKey;
      if (DESIGNER_TABS.includes(tab)) setActiveDesignerTab(tab);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const selectDesignerTab = (tab: DesignerTabKey) => {
    setActiveDesignerTab(tab);
    if (window.location.hash !== `#${tab}`) window.location.hash = tab;
  };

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
    showToast(title);
  };

  const showToast = (message: string, ms = 3500) => {
    setToastMessage(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), ms);
  };

  const activeModel = useMemo(
    () => models.find((m) => m.id === activeModelId) ?? models[0],
    [models, activeModelId]
  );

  // Nothing is selected unless the designer picked it.
  const selectedEquipment = useMemo(
    () => activeModel.equipments.find((e) => e.id === selectedEqId) ?? null,
    [activeModel, selectedEqId]
  );

  const metrics = useMemo(
    () => calculateSystemMetrics(activeModel),
    [activeModel]
  );
  const findings = useMemo(() => runAiVerification(activeModel), [activeModel]);

  const blockingFindings = findings.filter((f) => f.severity === "blocking");
  const warningFindings = findings.filter((f) => f.severity === "warning");
  const warningNotes = activeModel.warningNotes ?? {};
  const unjustifiedWarnings = warningFindings.filter(
    (w) => (warningNotes[w.id] ?? "").trim().length < 10
  ).length;
  const canRelease =
    blockingFindings.length === 0 && unjustifiedWarnings === 0;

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

  /**
   * Every edit to the open model goes through here, so it can be undone.
   * Edits that share a key within a short time (one drag, one typed number)
   * become a single undo step.
   */
  const updateActiveModel = (
    updater: (prev: RasModel) => RasModel,
    mergeKey?: string
  ) => {
    const before = activeModel;
    const now = Date.now();
    const merge =
      mergeKey !== undefined &&
      lastEdit.current.key === mergeKey &&
      now - lastEdit.current.at < 1000;
    lastEdit.current = { key: mergeKey ?? "", at: now };
    setUndo((u) => {
      const past = u.modelId === before.id ? u.past : [];
      return merge && past.length > 0
        ? { modelId: before.id, past, future: [] }
        : {
            modelId: before.id,
            past: [...past, before].slice(-UNDO_LIMIT),
            future: [],
          };
    });
    setModels((prev) =>
      prev.map((m) =>
        m.id === before.id ? { ...updater(m), updatedAt: "Vừa xong" } : m
      )
    );
  };

  const canUndo = undo.modelId === activeModel.id && undo.past.length > 0;
  const canRedo = undo.modelId === activeModel.id && undo.future.length > 0;

  const restoreModel = (next: RasModel) => {
    setModels((prev) => prev.map((m) => (m.id === next.id ? next : m)));
    if (selectedEqId && !next.equipments.some((e) => e.id === selectedEqId)) {
      setSelectedEqId(null);
    }
    lastEdit.current = { key: "", at: 0 };
  };

  const handleUndo = () => {
    if (!canUndo) return;
    const previous = undo.past[undo.past.length - 1];
    setUndo({
      modelId: activeModel.id,
      past: undo.past.slice(0, -1),
      future: [activeModel, ...undo.future],
    });
    restoreModel(previous);
  };

  const handleRedo = () => {
    if (!canRedo) return;
    const [next, ...rest] = undo.future;
    setUndo({
      modelId: activeModel.id,
      past: [...undo.past, activeModel],
      future: rest,
    });
    restoreModel(next);
  };

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, except while typing in a field.
  const undoKeysRef = useRef({ handleUndo, handleRedo });
  undoKeysRef.current = { handleUndo, handleRedo };
  useEffect(() => {
    if (role !== "designer" || !session) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undoKeysRef.current.handleUndo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        undoKeysRef.current.handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [role, session]);

  const handleMoveEquipment = (id: string, x: number, y: number) => {
    updateActiveModel((m) => ({
      ...m,
      equipments: m.equipments.map((eq) =>
        eq.id === id ? { ...eq, x, y } : eq
      ),
    }), `move:${id}`);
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
    }), `field:${id}:${String(field)}`);
  };

  const handleDeleteEquipment = (id: string) => {
    const removed = activeModel.equipments.find((e) => e.id === id);
    if (!removed) return;
    updateActiveModel((m) => ({
      ...m,
      equipments: m.equipments.filter((e) => e.id !== id),
      pipes: m.pipes.filter((p) => p.fromId !== id && p.toId !== id),
    }));
    setSelectedEqId(null);
    showToast(`Đã xóa ${removed.name}. Bấm Hoàn tác hoặc Ctrl+Z để lấy lại.`, 6000);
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
    showToast("Đã xóa đường ống. Bấm Hoàn tác hoặc Ctrl+Z để lấy lại.", 6000);
  };

  const handleUpdateWarningNote = (findingId: string, note: string) => {
    updateActiveModel(
      (m) => ({
        ...m,
        warningNotes: { ...(m.warningNotes ?? {}), [findingId]: note },
      }),
      `note:${findingId}`
    );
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
    selectDesignerTab("design");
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
    selectDesignerTab("design");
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

  // Shows what auto-fix would change; nothing is applied until confirmed.
  const handleAutoFixBlockingIssues = () => {
    setAutoFixProposal(proposeAutoFix(activeModel, runAiVerification));
  };

  const handleApplyAutoFix = () => {
    if (!autoFixProposal) return;
    const { model: fixed, blockingAfter } = autoFixProposal;
    setAutoFixProposal(null);
    updateActiveModel(() => fixed);
    showToast(
      blockingAfter === 0
        ? "Đã sửa hết lỗi chặn trên bản vẽ. Ctrl+Z để hoàn tác."
        : `Đã áp dụng đề xuất, bản vẽ còn ${blockingAfter} lỗi chặn cần bạn xử lý.`,
      6000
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
      problemSolvedSummary: `Hệ thống RAS Nước Ngọt ${metrics.totalWaterVolumeM3.toFixed(1)}m³, lọc vi sinh và cấp ${metrics.oxygenSupplyKgDay.toFixed(1)}kg Oxy/ngày.`,
      qualitySummary:
        warningFindings.length === 0
          ? "0 lỗi chặn, 0 cảnh báo."
          : `0 lỗi chặn, ${warningFindings.length} cảnh báo đã có giải trình.`,
      acceptedWarnings: warningFindings.map(
        (w) => `${w.title}: ${(warningNotes[w.id] ?? "").trim()}`
      ),
      policyAccepted: false,
      status: "pending_review",
      customerFeedback: [],
      snapshotModel: JSON.parse(JSON.stringify(activeModel)),
    };
    setReleases((prev) => [...prev, newRel]);
    updateActiveModel((m) => ({ ...m, status: "released" }));
    pushNotif(
      "WebSocket.io",
      `Đã phát hành bản ${nextTag} cho khách hàng.`
    );
  };

  // A customer only sees their own requests, drawings and orders.
  const myRequests = session
    ? requests.filter((r) => r.customerEmail === session.email)
    : [];
  const myReleases = releases.filter((rel) =>
    myRequests.some((r) => r.id === rel.requestId)
  );
  const myOrders = session
    ? orders.filter((o) => o.customerEmail === session.email)
    : [];

  const handleSignIn = (input: SignInInput): string | null => {
    const result = signIn(users, input);
    if (!result.ok) return result.error;
    setUsers(result.users);
    setSession(result.session);
    setRole(result.session.role);
    return null;
  };

  const handleChangeUser = (targetId: string, change: UserChange) => {
    if (!session) return;
    const blocker = userChangeBlocker(users, session.id, targetId, change);
    if (blocker) {
      showToast(blocker, 5000);
      return;
    }
    const target = users.find((u) => u.id === targetId);
    if (!target) return;
    const question =
      "lock" in change
        ? change.lock
          ? `Khóa tài khoản ${target.name}? Người này sẽ không đăng nhập được.`
          : `Mở khóa tài khoản ${target.name}?`
        : `Đổi vai trò của ${target.name} từ ${target.role} sang ${change.role}?`;
    if (!window.confirm(question)) return;
    setUsers((prev) => applyUserChange(prev, targetId, change));
    showToast(
      "lock" in change
        ? `${change.lock ? "Đã khóa" : "Đã mở khóa"} tài khoản ${target.name}.`
        : `Đã đổi vai trò của ${target.name} thành ${change.role}.`
    );
  };

  const handleResetDemo = () => {
    if (
      !window.confirm(
        "Khôi phục dữ liệu mẫu? Mọi bản vẽ, đơn hàng và thay đổi đã lưu trên máy này sẽ bị xóa."
      )
    ) {
      return;
    }
    clearState();
    window.location.hash = "";
    window.location.reload();
  };

  if (!hydrated) return null;

  if (!session) {
    return (
      <AuthScreen onSignIn={handleSignIn} />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-aqua-50 text-aqua-950 overflow-hidden">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[60] bg-aqua-300 text-aqua-950 text-xs font-semibold px-4.5 py-3 rounded-2xl shadow-xl border border-aqua-600/30 flex items-center gap-2.5 ras-animate-in">
          <Sparkles className="w-4 h-4 text-aqua-800 shrink-0" aria-hidden />
          <span>{toastMessage}</span>
        </div>
      )}
      {/* Always in the page so screen readers announce each new message. */}
      <div role="status" aria-live="polite" className="sr-only">
        {toastMessage}
      </div>

      {autoFixProposal && (
        <AutoFixDialog
          proposal={autoFixProposal}
          onApply={handleApplyAutoFix}
          onClose={() => setAutoFixProposal(null)}
        />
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
        onLogout={() => {
          setSession(null);
          setUndo(EMPTY_UNDO);
        }}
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
          onResetDemo={handleResetDemo}
        />
      )}

      {role === "customer" && (
        <CustomerPortal
          session={session}
          requests={myRequests}
          releases={myReleases}
          warehouse={warehouse}
          orders={myOrders}
          onSubmitIntakeRequest={(newReq) => {
            const nextNumber =
              requests.reduce(
                (max, r) => Math.max(max, Number(r.id.split("-").pop()) || 0),
                0
              ) + 1;
            const id = `REQ-2026-${String(nextNumber).padStart(2, "0")}`;
            setRequests((prev) => [
              {
                ...newReq,
                id,
                customerEmail: session.email,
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
              id: `ORD-${Date.now().toString().slice(-6)}`,
              customerName: session.name,
              customerEmail: session.email,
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
              // A new order is packed first; shipping or pickup comes later.
              shippingStatus: "preparing",
              createdAt: new Date().toLocaleString("vi-VN"),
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
              `Thanh toán ${formatVnd(quote.totalAmount)} thành công. Đơn ${newOrd.id} đang được chuẩn bị.`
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
          users={users}
          currentUserId={session.id}
          onChangeUser={handleChangeUser}
          onSetItemHidden={(sku, hidden) => {
            setWarehouse((prev) =>
              prev.map((w) => (w.sku === sku ? { ...w, hidden } : w))
            );
            showToast(
              hidden
                ? `Đã tạm ẩn ${sku}: khách không mua được mã này.`
                : `Đã mở bán lại ${sku}.`
            );
          }}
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
            onSelectTab={selectDesignerTab}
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
              unjustifiedWarnings={unjustifiedWarnings}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
            />
          )}

          {activeDesignerTab === "my_models" && (
            <MyModelsTab
              models={models}
              activeModelId={activeModel.id}
              onCreateModel={handleCreateNewDesignerModel}
              onOpenModel={(m) => {
                setActiveModelId(m.id);
                setSelectedEqId(null);
                selectDesignerTab("design");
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
              onBackToDesign={() => selectDesignerTab("design")}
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
              warningNotes={warningNotes}
              unjustifiedWarnings={unjustifiedWarnings}
              onUpdateWarningNote={handleUpdateWarningNote}
              onAutoFixBlocking={handleAutoFixBlockingIssues}
              onReleaseVersion={handleReleaseVersion}
            />
          )}
        </div>
      )}
    </div>
  );
}
