"use client";

/**
 * [UI Component] Provider quản lý trạng thái dùng chung toàn ứng dụng RASora
 * Mục đích: Cung cấp React Context đồng bộ phiên đăng nhập, mô hình, yêu cầu, đơn hàng, kho, thông báo và lưu trữ localStorage xuyên suốt các route theo vai trò.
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
import {
  applyUserChange,
  signIn as performSignIn,
  SignInInput,
  SignInResult,
  UserChange,
  userChangeBlocker,
} from "@/lib/accounts";
import { clearState, loadState, saveState } from "@/lib/storage";

interface StoredState {
  session: UserSession | null;
  models: RasModel[];
  activeModelId: string;
  activeDesignerTab?: string;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  users: AdminUserRecord[];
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

interface WorkspaceContextValue {
  hydrated: boolean;
  session: UserSession | null;
  users: AdminUserRecord[];
  models: RasModel[];
  activeModelId: string;
  activeDesignerTab: string;
  requests: ConsultationRequest[];
  releases: ReleasedVersion[];
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  notifications: AppNotification[];
  toastMessage: string | null;

  setModels: React.Dispatch<React.SetStateAction<RasModel[]>>;
  setActiveModelId: React.Dispatch<React.SetStateAction<string>>;
  setActiveDesignerTab: React.Dispatch<React.SetStateAction<string>>;
  setRequests: React.Dispatch<React.SetStateAction<ConsultationRequest[]>>;
  setReleases: React.Dispatch<React.SetStateAction<ReleasedVersion[]>>;
  setWarehouse: React.Dispatch<React.SetStateAction<WarehouseItem[]>>;
  setOrders: React.Dispatch<React.SetStateAction<OrderRecord[]>>;

  signIn: (input: SignInInput) => SignInResult;
  logout: () => void;
  resetDemo: () => boolean;
  pushNotif: (channel: AppNotification["channel"], title: string) => void;
  showToast: (message: string, ms?: number) => void;
  markNotificationsRead: () => void;
  sendChatMessage: (requestId: string, text: string, senderRole: UserRole) => void;
  changeUser: (targetId: string, change: UserChange) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<UserSession | null>(null);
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore saved demo state once in browser
  useEffect(() => {
    const saved = loadState<StoredState>();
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

      const savedUser =
        saved.session &&
        (saved.users ?? INITIAL_ADMIN_USERS).find(
          (u) => u.id === saved.session?.id,
        );
      if (saved.session && savedUser?.status === "active") {
        setSession({ ...saved.session, role: savedUser.role });
      }
    }
    setHydrated(true);
  }, []);

  // Persist changes back to localStorage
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

  const showToast = useCallback((message: string, ms = 3500) => {
    setToastMessage(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), ms);
  }, []);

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
      showToast(title);
    },
    [showToast],
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const signIn = useCallback(
    (input: SignInInput): SignInResult => {
      const result = performSignIn(users, input);
      if (!result.ok) return result;
      setUsers(result.users);
      setSession(result.session);
      return result;
    },
    [users],
  );

  const logout = useCallback(() => {
    setSession(null);
  }, []);

  const resetDemo = useCallback((): boolean => {
    if (
      !window.confirm(
        "Khôi phục dữ liệu mẫu? Mọi bản vẽ, đơn hàng và thay đổi đã lưu trên máy này sẽ bị xóa.",
      )
    ) {
      return false;
    }
    clearState();
    setSession(null);
    setUsers(INITIAL_ADMIN_USERS);
    setModels(INITIAL_MODELS);
    setActiveModelId(INITIAL_MODELS[0].id);
    setActiveDesignerTab("design");
    setRequests(INITIAL_REQUESTS);
    setReleases(INITIAL_RELEASES);
    setWarehouse(INITIAL_WAREHOUSE);
    setOrders(INITIAL_ORDERS);
    setNotifications(INITIAL_NOTIFICATIONS);
    return true;
  }, []);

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
          : `Đã đổi vai trò của ${target.name} thành ${change.role}.`,
      );
    },
    [session, users, showToast],
  );

  return (
    <WorkspaceContext.Provider
      value={{
        hydrated,
        session,
        users,
        models,
        activeModelId,
        activeDesignerTab,
        requests,
        releases,
        warehouse,
        orders,
        notifications,
        toastMessage,
        setModels,
        setActiveModelId,
        setActiveDesignerTab,
        setRequests,
        setReleases,
        setWarehouse,
        setOrders,
        signIn,
        logout,
        resetDemo,
        pushNotif,
        showToast,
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
