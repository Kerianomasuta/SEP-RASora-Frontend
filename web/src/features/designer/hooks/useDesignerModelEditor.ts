"use client";

/**
 * [Custom Hook] Quản lý chỉnh sửa mô hình, Undo/Redo, Auto-Fix và phát hành bản vẽ cho Designer
 * Mục đích: Đóng gói toàn bộ logic thao tác thiết bị/ống, lịch sử hoàn tác (Ctrl+Z/Y), nhận yêu cầu từ hàng đợi và phát hành phiên bản trong không gian Designer.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ConsultationRequest,
  EquipmentType,
  PipeType,
  RasEquipment,
  RasModel,
  ReleasedVersion,
} from "@/types/ras";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import { calculateSystemMetrics, runAiVerification } from "@/lib/rasEngine";
import { nextVersionTag } from "@/lib/orderQuote";
import { AutoFixProposal, proposeAutoFix } from "@/lib/autoFix";
import { useWorkspace } from "@/components/workspace/WorkspaceProvider";
import type { DesignerTabKey } from "../components/DesignerKpiBar";

const DESIGNER_TABS: DesignerTabKey[] = [
  "design",
  "my_models",
  "config",
  "simulation",
  "versions",
];

interface UndoState {
  modelId: string;
  past: RasModel[];
  future: RasModel[];
}

const EMPTY_UNDO: UndoState = { modelId: "", past: [], future: [] };
const UNDO_LIMIT = 50;

export function useDesignerModelEditor() {
  const {
    session,
    models,
    activeModelId,
    activeDesignerTab: storedTab,
    requests,
    releases,
    setModels,
    setActiveModelId,
    setActiveDesignerTab,
    setRequests,
    setReleases,
    sendChatMessage,
    pushNotif,
    showToast,
  } = useWorkspace();

  const [selectedEqId, setSelectedEqId] = useState<string | null>(null);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [undo, setUndo] = useState<UndoState>(EMPTY_UNDO);
  const [autoFixProposal, setAutoFixProposal] =
    useState<AutoFixProposal | null>(null);
  const lastEdit = useRef({ key: "", at: 0 });

  const activeTab: DesignerTabKey = DESIGNER_TABS.includes(
    storedTab as DesignerTabKey,
  )
    ? (storedTab as DesignerTabKey)
    : "design";

  // Sync active Designer tab with URL hash so browser Back moves between tabs
  useEffect(() => {
    const syncFromHash = () => {
      const hashTab = window.location.hash.slice(1) as DesignerTabKey;
      if (DESIGNER_TABS.includes(hashTab)) {
        setActiveDesignerTab(hashTab);
      }
    };
    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [setActiveDesignerTab]);

  const selectDesignerTab = (tab: DesignerTabKey) => {
    setActiveDesignerTab(tab);
    if (window.location.hash !== `#${tab}`) {
      window.location.hash = tab;
    }
  };

  const activeModel = useMemo(
    () => models.find((m) => m.id === activeModelId) ?? models[0],
    [models, activeModelId],
  );

  const selectedEquipment = useMemo(
    () => activeModel.equipments.find((e) => e.id === selectedEqId) ?? null,
    [activeModel, selectedEqId],
  );

  const metrics = useMemo(
    () => calculateSystemMetrics(activeModel),
    [activeModel],
  );
  const findings = useMemo(() => runAiVerification(activeModel), [activeModel]);

  const blockingFindings = findings.filter((f) => f.severity === "blocking");
  const warningFindings = findings.filter((f) => f.severity === "warning");
  const warningNotes = activeModel.warningNotes ?? {};
  const unjustifiedWarnings = warningFindings.filter(
    (w) => (warningNotes[w.id] ?? "").trim().length < 10,
  ).length;
  const canRelease =
    blockingFindings.length === 0 && unjustifiedWarnings === 0;

  const releaseRequestId = activeModel.requestId ?? "REQ-2026-01";
  const nextReleaseTag = nextVersionTag(releases, releaseRequestId);

  const myClaimedRequests = requests.filter(
    (r) => r.claimedByDesigner && r.status !== "accepted",
  );

  const updateActiveModel = (
    updater: (prev: RasModel) => RasModel,
    mergeKey?: string,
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
        m.id === before.id ? { ...updater(m), updatedAt: "Vừa xong" } : m,
      ),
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

  const undoKeysRef = useRef({ handleUndo, handleRedo });
  undoKeysRef.current = { handleUndo, handleRedo };

  useEffect(() => {
    if (!session || session.role !== "designer") return;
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
  }, [session]);

  const handleMoveEquipment = (id: string, x: number, y: number) => {
    updateActiveModel(
      (m) => ({
        ...m,
        equipments: m.equipments.map((eq) =>
          eq.id === id ? { ...eq, x, y } : eq,
        ),
      }),
      `move:${id}`,
    );
  };

  const handleAddEquipment = (type: EquipmentType, x?: number, y?: number) => {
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
    value: RasEquipment[K],
  ) => {
    updateActiveModel(
      (m) => ({
        ...m,
        equipments: m.equipments.map((eq) =>
          eq.id === id ? { ...eq, [field]: value } : eq,
        ),
      }),
      `field:${id}:${String(field)}`,
    );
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
    showToast(
      `Đã xóa ${removed.name}. Bấm Hoàn tác hoặc Ctrl+Z để lấy lại.`,
      6000,
    );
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
      `note:${findingId}`,
    );
  };

  const handleCreateNewModel = () => {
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

  const handleOpenModel = (m: RasModel) => {
    setActiveModelId(m.id);
    setSelectedEqId(null);
    selectDesignerTab("design");
  };

  const handleClaimRequestFromQueue = (req: ConsultationRequest) => {
    if (myClaimedRequests.length >= 3) {
      pushNotif(
        "WebSocket.io",
        "Bạn đã nhận tối đa 3/3 yêu cầu cùng lúc! Hãy hoàn thành bớt trước.",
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
          : r,
      ),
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
      `Đã nhận yêu cầu ${req.id} từ Queue & khởi tạo Workspace riêng!`,
    );
  };

  const handleLockSpec = (reqId: string) => {
    setRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, specLocked: true } : r)),
    );
    pushNotif("WebSocket.io", `Đã chốt thông số bản vẽ ${reqId} với Customer!`);
  };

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
      6000,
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
        (w) => `${w.title}: ${(warningNotes[w.id] ?? "").trim()}`,
      ),
      policyAccepted: false,
      status: "pending_review",
      customerFeedback: [],
      snapshotModel: JSON.parse(JSON.stringify(activeModel)),
    };
    setReleases((prev) => [...prev, newRel]);
    updateActiveModel((m) => ({ ...m, status: "released" }));
    pushNotif("WebSocket.io", `Đã phát hành bản ${nextTag} cho khách hàng.`);
  };

  return {
    models,
    activeModel,
    selectedEquipment,
    selectedEqId,
    setSelectedEqId,
    activeTab,
    selectDesignerTab,
    metrics,
    findings,
    blockingCount: blockingFindings.length,
    warningNotes,
    unjustifiedWarnings,
    canRelease,
    nextReleaseTag,
    releases,
    requests,
    myClaimedCount: myClaimedRequests.length,
    showQueueModal,
    setShowQueueModal,
    autoFixProposal,
    setAutoFixProposal,
    canUndo,
    canRedo,
    handleUndo,
    handleRedo,
    updateActiveModel,
    handleMoveEquipment,
    handleAddEquipment,
    handleUpdateEquipmentField,
    handleDeleteEquipment,
    handleDuplicateEquipment,
    handleAddPipe,
    handleDeletePipe,
    handleUpdateWarningNote,
    handleCreateNewModel,
    handleDuplicateModel,
    handleExportModelJson,
    handleOpenModel,
    handleClaimRequestFromQueue,
    handleLockSpec,
    handleSendChat: (reqId: string, txt: string) =>
      sendChatMessage(reqId, txt, "designer"),
    handleAutoFixBlockingIssues,
    handleApplyAutoFix,
    handleReleaseVersion,
  };
}
