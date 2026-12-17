"use client";

/**
 * [UI Component] Provider quản lý phiên đăng nhập thật, hệ thống Pop-up thông báo/xác nhận toàn cục và trạng thái dùng chung của Workspace
 * Mục đích: Đồng bộ phiên người dùng từ /api/auth/session + refreshToken, quản lý hàng đợi pop-up Toast, hộp thoại xác nhận thay thế window.confirm và lưu dữ liệu workspace cục bộ.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type {
  AdminUserRecord,
  AppNotification,
  AuthProvider,
  ConsultationRequest,
  OrderRecord,
  RasModel,
  ReleasedVersion,
  UserRole,
  UserSession,
  WarehouseItem,
} from "@/types/ras";
import {
  INITIAL_MODELS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_RELEASES,
  INITIAL_REQUESTS,
  INITIAL_WAREHOUSE,
} from "@/data/mockData";
import { INITIAL_ADMIN_USERS } from "@/data/adminMockData";
import { applyUserChange, UserChange, userChangeBlocker } from "@/lib/accounts";
import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { clearState, loadState, saveState } from "@/lib/storage";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastPopUpItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "primary";
}

export interface ActiveConfirmDialog extends ConfirmDialogOptions {
  resolve: (accepted: boolean) => void;
}

interface SessionMetaHint {
  email?: string;
  phone?: string;
  address?: string;
  authProvider?: AuthProvider;
}

interface StoredWorkspaceState {
  models: RasModel[];
  activeModelId: string;
  activeDesignerTab?: string;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  users: AdminUserRecord[];
  sessionHints?: Record<string, SessionMetaHint>;
}

interface RawServerSession {
  authenticated: boolean;
  hasRefreshToken: boolean;
  user: {
    userId: string;
    deviceId: string;
    fullName: string;
    email?: string;
    phone?: string;
    role: string;
    exp: number;
  } | null;
}

export function getRoleHomePath(role: UserRole): string {
  switch (role) {
    case "customer":
      return "/customer";
    case "admin":
      return "/admin";
    case "designer":
    default:
      return "/designer";
  }
}

export function isUserRole(value: string | null): value is UserRole {
  return value === "designer" || value === "customer" || value === "admin";
}

function mapRole(rawRole: string): UserRole {
  const upper = rawRole.trim().toUpperCase();
  if (upper === "ADMIN") return "admin";
  if (upper === "DESIGNER") return "designer";
  return "customer";
}

interface WorkspaceContextValue {
  hydrated: boolean;
  session: UserSession | null;
  profileModalOpen: boolean;
  users: AdminUserRecord[];
  models: RasModel[];
  activeModelId: string;
  activeDesignerTab: string;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  toasts: ToastPopUpItem[];
  confirmDialog: ActiveConfirmDialog | null;

  setModels: React.Dispatch<React.SetStateAction<RasModel[]>>;
  setActiveModelId: React.Dispatch<React.SetStateAction<string>>;
  setActiveDesignerTab: React.Dispatch<React.SetStateAction<string>>;
  setRequests: React.Dispatch<React.SetStateAction<ConsultationRequest[]>>;
  setReleases: React.Dispatch<React.SetStateAction<ReleasedVersion[]>>;
  setWarehouse: React.Dispatch<React.SetStateAction<WarehouseItem[]>>;
  setOrders: React.Dispatch<React.SetStateAction<OrderRecord[]>>;

  syncSessionFromBackend: (
    hints?: SessionMetaHint,
  ) => Promise<UserSession | null>;
  logout: () => Promise<void>;
  clearLocalSession: () => void;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  resetDemo: () => Promise<boolean>;
  pushNotif: (channel: AppNotification["channel"], title: string) => void;
  showToast: (
    message: string,
    msOrTone?: number | ToastTone,
    ms?: number,
  ) => void;
  notifySuccess: (message: string, ms?: number) => void;
  notifyError: (message: string, ms?: number) => void;
  notifyWarning: (message: string, ms?: number) => void;
  notifyInfo: (message: string, ms?: number) => void;
  dismissToast: (id: string) => void;
  confirmAction: (options: ConfirmDialogOptions) => Promise<boolean>;
  resolveConfirmDialog: (accepted: boolean) => void;
  markNotificationsRead: () => void;
  sendChatMessage: (requestId: string, text: string, senderRole: UserRole) => void;
  changeUser: (targetId: string, change: UserChange) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [sessionHints, setSessionHints] = useState<
    Record<string, SessionMetaHint>
  >({});
  const sessionHintsRef = useRef<Record<string, SessionMetaHint>>({});

  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);
  const [models, setModels] = useState<RasModel[]>(INITIAL_MODELS);
  const [activeModelId, setActiveModelId] = useState<string>(INITIAL_MODELS[0].id);
  const [activeDesignerTab, setActiveDesignerTab] = useState<string>("design");
  const [requests, setRequests] =
    useState<ConsultationRequest[]>(INITIAL_REQUESTS);
  const [releases, setReleases] = useState<ReleasedVersion[]>(INITIAL_RELEASES);
  const [warehouse, setWarehouse] =
    useState<WarehouseItem[]>(INITIAL_WAREHOUSE);
  const [orders, setOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    INITIAL_NOTIFICATIONS,
  );

  const [toasts, setToasts] = useState<ToastPopUpItem[]>([]);
  const toastTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map(),
  );
  const [confirmDialog, setConfirmDialog] =
    useState<ActiveConfirmDialog | null>(null);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, msOrTone?: number | ToastTone, ms?: number) => {
      const tone: ToastTone =
        typeof msOrTone === "string" ? msOrTone : "info";
      const duration =
        typeof msOrTone === "number"
          ? msOrTone
          : ms ?? (tone === "error" ? 5000 : 3800);
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      setToasts((prev) => [{ id, message, tone }, ...prev].slice(0, 4));
      const timer = setTimeout(() => {
        toastTimers.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, duration);
      toastTimers.current.set(id, timer);
    },
    [],
  );

  const notifySuccess = useCallback(
    (message: string, ms?: number) => showToast(message, "success", ms),
    [showToast],
  );
  const notifyError = useCallback(
    (message: string, ms?: number) => showToast(message, "error", ms),
    [showToast],
  );
  const notifyWarning = useCallback(
    (message: string, ms?: number) => showToast(message, "warning", ms),
    [showToast],
  );
  const notifyInfo = useCallback(
    (message: string, ms?: number) => showToast(message, "info", ms),
    [showToast],
  );

  const confirmAction = useCallback(
    (options: ConfirmDialogOptions): Promise<boolean> => {
      return new Promise((resolve) => {
        setConfirmDialog({ ...options, resolve });
      });
    },
    [],
  );

  const resolveConfirmDialog = useCallback((accepted: boolean) => {
    setConfirmDialog((current) => {
      if (current) current.resolve(accepted);
      return null;
    });
  }, []);

  useEffect(() => {
    const timersMap = toastTimers.current;
    return () => {
      for (const timer of timersMap.values()) {
        clearTimeout(timer);
      }
      timersMap.clear();
    };
  }, []);

  const syncSessionFromBackend = useCallback(
    async (hints?: SessionMetaHint): Promise<UserSession | null> => {
      try {
        let serverSession = await apiClient.get<RawServerSession>(
          API_ENDPOINTS.auth.session,
          { skipAuthRefresh: true },
        );

        if (!serverSession.authenticated && serverSession.hasRefreshToken) {
          const refreshed = await apiClient.refreshSession();
          if (refreshed) {
            serverSession = await apiClient.get<RawServerSession>(
              API_ENDPOINTS.auth.session,
              { skipAuthRefresh: true },
            );
          }
        }

        if (!serverSession.authenticated || !serverSession.user) {
          setSession(null);
          return null;
        }

        const jwtUser = serverSession.user;
        const prevHint = sessionHintsRef.current[jwtUser.userId] ?? {};
        const mergedHint: SessionMetaHint = {
          email: hints?.email ?? jwtUser.email ?? prevHint.email,
          phone: hints?.phone ?? jwtUser.phone ?? prevHint.phone,
          address: hints?.address ?? prevHint.address,
          authProvider: hints?.authProvider ?? prevHint.authProvider ?? "local",
        };

        const nextHintsMap = {
          ...sessionHintsRef.current,
          [jwtUser.userId]: mergedHint,
        };
        sessionHintsRef.current = nextHintsMap;
        setSessionHints(nextHintsMap);

        const nextSession: UserSession = {
          id: jwtUser.userId,
          name: jwtUser.fullName,
          email: mergedHint.email ?? "",
          phone: mergedHint.phone ?? "",
          address: mergedHint.address ?? "",
          role: mapRole(jwtUser.role),
          authProvider: mergedHint.authProvider ?? "local",
        };
        setSession(nextSession);
        return nextSession;
      } catch {
        setSession(null);
        return null;
      }
    },
    [],
  );

  // Restore non-auth workspace state and verify real Backend session on mount
  useEffect(() => {
    let active = true;

    const saved = loadState<StoredWorkspaceState>();
    if (saved) {
      if (Array.isArray(saved.models) && saved.models.length > 0) {
        setModels(saved.models);
        const activeId =
          saved.models.find((m) => m.id === saved.activeModelId)?.id ??
          saved.models[0].id;
        setActiveModelId(activeId);
      }
      if (typeof saved.activeDesignerTab === "string") {
        setActiveDesignerTab(saved.activeDesignerTab);
      }
      if (Array.isArray(saved.requests)) setRequests(saved.requests);
      if (Array.isArray(saved.releases)) setReleases(saved.releases);
      if (Array.isArray(saved.warehouse)) setWarehouse(saved.warehouse);
      if (Array.isArray(saved.orders)) setOrders(saved.orders);
      if (Array.isArray(saved.notifications)) {
        setNotifications(saved.notifications);
      }
      if (Array.isArray(saved.users)) setUsers(saved.users);
      if (saved.sessionHints && typeof saved.sessionHints === "object") {
        sessionHintsRef.current = saved.sessionHints;
        setSessionHints(saved.sessionHints);
      }
    }

    void syncSessionFromBackend().finally(() => {
      if (active) setHydrated(true);
    });

    return () => {
      active = false;
    };
  }, [syncSessionFromBackend]);

  // Persist workspace data and non-sensitive display hints to localStorage
  useEffect(() => {
    if (!hydrated) return;
    saveState<StoredWorkspaceState>({
      models,
      activeModelId,
      activeDesignerTab,
      requests,
      releases,
      warehouse,
      orders,
      notifications,
      users,
      sessionHints,
    });
  }, [
    hydrated,
    models,
    activeModelId,
    activeDesignerTab,
    requests,
    releases,
    warehouse,
    orders,
    notifications,
    users,
    sessionHints,
  ]);

  const pushNotif = useCallback(
    (channel: AppNotification["channel"], title: string) => {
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
      showToast(title, "success");
    },
    [showToast],
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const clearLocalSession = useCallback(() => {
    setSession(null);
    setProfileModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.delete(API_ENDPOINTS.auth.logout, {
        skipAuthRefresh: true,
      });
    } catch {
      // Nếu accessToken đã hết hạn hoặc mạng gián đoạn vẫn dọn phiên phía client
    } finally {
      setSession(null);
      setProfileModalOpen(false);
      notifyInfo("Đã đăng xuất khỏi thiết bị này.");
    }
  }, [notifyInfo]);

  const openProfileModal = useCallback(() => setProfileModalOpen(true), []);
  const closeProfileModal = useCallback(() => setProfileModalOpen(false), []);

  const resetDemo = useCallback(async (): Promise<boolean> => {
    const ok = await confirmAction({
      title: "Khôi phục dữ liệu mẫu",
      message:
        "Mọi bản vẽ, đơn hàng và tồn kho mẫu đã chỉnh trên trình duyệt này sẽ được đặt lại. Tài khoản đăng nhập vẫn được giữ nguyên.",
      confirmLabel: "Khôi phục",
      cancelLabel: "Hủy",
      tone: "danger",
    });
    if (!ok) return false;

    clearState();
    setUsers(INITIAL_ADMIN_USERS);
    setModels(INITIAL_MODELS);
    setActiveModelId(INITIAL_MODELS[0].id);
    setActiveDesignerTab("design");
    setRequests(INITIAL_REQUESTS);
    setReleases(INITIAL_RELEASES);
    setWarehouse(INITIAL_WAREHOUSE);
    setOrders(INITIAL_ORDERS);
    setNotifications(INITIAL_NOTIFICATIONS);
    notifySuccess("Đã khôi phục dữ liệu mẫu workspace.");
    return true;
  }, [confirmAction, notifySuccess]);

  const sendChatMessage = useCallback(
    (requestId: string, text: string, senderRole: UserRole) => {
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
            : r,
        ),
      );
    },
    [],
  );

  const changeUser = useCallback(
    (targetId: string, change: UserChange) => {
      if (!session) return;
      const blocker = userChangeBlocker(users, session.id, targetId, change);
      if (blocker) {
        notifyWarning(blocker, 5000);
        return;
      }
      const target = users.find((u) => u.id === targetId);
      if (!target) return;

      const isLockAction = "lock" in change;
      const title = isLockAction
        ? change.lock
          ? "Khóa tài khoản"
          : "Mở khóa tài khoản"
        : "Đổi vai trò tài khoản";
      const message = isLockAction
        ? change.lock
          ? `Khóa tài khoản ${target.name}? Người này sẽ không đăng nhập được nữa.`
          : `Mở khóa tài khoản ${target.name}?`
        : `Đổi vai trò của ${target.name} từ ${target.role} sang ${change.role}?`;

      void confirmAction({
        title,
        message,
        confirmLabel: isLockAction
          ? change.lock
            ? "Khóa tài khoản"
            : "Mở khóa"
          : "Xác nhận đổi",
        tone: isLockAction && change.lock ? "danger" : "primary",
      }).then((confirmed) => {
        if (!confirmed) return;
        setUsers((prev) => applyUserChange(prev, targetId, change));
        notifySuccess(
          isLockAction
            ? `${change.lock ? "Đã khóa" : "Đã mở khóa"} tài khoản ${target.name}.`
            : `Đã đổi vai trò của ${target.name} thành ${change.role}.`,
        );
      });
    },
    [session, users, confirmAction, notifyWarning, notifySuccess],
  );

  return (
    <WorkspaceContext.Provider
      value={{
        hydrated,
        session,
        profileModalOpen,
        users,
        models,
        activeModelId,
        activeDesignerTab,
        requests,
        releases,
        warehouse,
        orders,
        notifications,
        toasts,
        confirmDialog,
        setModels,
        setActiveModelId,
        setActiveDesignerTab,
        setRequests,
        setReleases,
        setWarehouse,
        setOrders,
        syncSessionFromBackend,
        logout,
        clearLocalSession,
        openProfileModal,
        closeProfileModal,
        resetDemo,
        pushNotif,
        showToast,
        notifySuccess,
        notifyError,
        notifyWarning,
        notifyInfo,
        dismissToast,
        confirmAction,
        resolveConfirmDialog,
        markNotificationsRead,
        sendChatMessage,
        changeUser,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  }
  return ctx;
}
