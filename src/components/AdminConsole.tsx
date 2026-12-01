"use client";

import React, { useState } from "react";
import {
  ConsultationRequest,
  OrderRecord,
  UserRole,
  WarehouseItem,
} from "@/types/ras";
import { formatVnd } from "@/lib/rasEngine";
import {
  AlertTriangle,
  PackagePlus,
  CheckCircle2,
  ShieldAlert,
  Users,
  ShoppingBag,
  Store,
  Truck,
  MapPin,
  Search,
  UserCheck,
  Ban,
  ChevronDown,
  ChevronUp,
  Wallet,
  ArrowUpRight,
  Receipt,
} from "lucide-react";

interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  authProvider: "local" | "google";
  otpVerified: boolean;
  activeQueueCount?: number;
  status: "active" | "locked";
  joinedAt: string;
}

const INITIAL_ADMIN_USERS: AdminUserRecord[] = [
  {
    id: "USR-01",
    name: "Trần Minh Quân",
    email: "quan.aquafarm@gmail.com",
    phone: "0908 552 119",
    address: "Xã Tân Thạnh Đông, H. Củ Chi, TP.HCM",
    role: "customer",
    authProvider: "local",
    otpVerified: true,
    status: "active",
    joinedAt: "10/10/2026",
  },
  {
    id: "USR-02",
    name: "Lê Hoàng Nam (Trại Cá Bình Dương)",
    email: "nam.freshwater@gmail.com",
    phone: "0919 302 881",
    address: "TX. Bến Cát, Bình Dương",
    role: "customer",
    authProvider: "google",
    otpVerified: true,
    status: "active",
    joinedAt: "18/10/2026",
  },
  {
    id: "USR-03",
    name: "Nguyễn Trung Kiên",
    email: "kiennt.designer@rasora.vn",
    phone: "0912 884 301",
    address: "Quận Bình Thạnh, TP.HCM",
    role: "designer",
    authProvider: "local",
    otpVerified: true,
    activeQueueCount: 2,
    status: "active",
    joinedAt: "01/09/2026",
  },
  {
    id: "USR-04",
    name: "Trần Bảo Ngọc",
    email: "ngoctb.designer@rasora.vn",
    phone: "0983 114 209",
    address: "TP. Thủ Đức, TP.HCM",
    role: "designer",
    authProvider: "google",
    otpVerified: true,
    activeQueueCount: 1,
    status: "active",
    joinedAt: "15/09/2026",
  },
  {
    id: "USR-05",
    name: "Trần Quản Trị",
    email: "admin@rasora.vn",
    phone: "0988 999 000",
    address: "Khu Công Nghệ Cao, TP. Thủ Đức",
    role: "admin",
    authProvider: "local",
    otpVerified: true,
    status: "active",
    joinedAt: "01/08/2026",
  },
];

interface PartnerShopMeta {
  shopId: string;
  shopName: string;
  specialty: string;
  ownerName: string;
  hotline: string;
  geohash: string;
  warehouseAddress: string;
  commissionPct: number;
}

const PARTNER_SHOPS: PartnerShopMeta[] = [
  {
    shopId: "SHOP-01",
    shopName: "Shop Đại Thành Composite & Bể Nuôi",
    specialty: "Chuyên sản xuất bể tròn composite, bể chữ nhật Raceway & bồn gom Sump nước ngọt",
    ownerName: "Ông Đỗ Đại Thành",
    hotline: "0903 118 229",
    geohash: "w3gvxb",
    warehouseAddress: "KCN Tây Bắc Củ Chi, TP.HCM (4.2 km)",
    commissionPct: 8,
  },
  {
    shopId: "SHOP-02",
    shopName: "Shop EcoRAS Lọc Cơ Học & Vi Sinh",
    specialty: "Chuyên Drum Filter Inox 304, bể lắng xoáy, giá thể Kaldnes K1, tháp khử CO₂ & đèn UV",
    ownerName: "KS. Vũ Minh Đức",
    hotline: "0918 440 992",
    geohash: "w3gvy2",
    warehouseAddress: "Khu Công Nghệ Cao Thủ Đức, TP.HCM (14.5 km)",
    commissionPct: 10,
  },
  {
    shopId: "SHOP-03",
    shopName: "Shop AquaFlow Bơm & Thiết Bị Oxy",
    specialty: "Chuyên bơm tuần hoàn tiết kiệm điện, máy thổi khí Root Blower & côn hòa tan Oxy Speece",
    ownerName: "Ông Hoàng Văn Phúc",
    hotline: "0989 772 105",
    geohash: "w3gvxb",
    warehouseAddress: "Xã Tân Phú Trung, Củ Chi, TP.HCM (4.2 km)",
    commissionPct: 10,
  },
];

interface AdminConsoleProps {
  warehouse: WarehouseItem[];
  orders: OrderRecord[];
  requests?: ConsultationRequest[];
  onRestockItem: (sku: string, addQty: number) => void;
  onUpdatePrice?: (sku: string, newPrice: number) => void;
  onUpdateOrderStatus?: (
    orderId: string,
    status: OrderRecord["shippingStatus"]
  ) => void;
  auditLogs: string[];
}

export default function AdminConsole({
  warehouse,
  orders,
  requests = [],
  onRestockItem,
  onUpdatePrice,
  onUpdateOrderStatus,
}: AdminConsoleProps) {
  // 4 SEPARATED ADMIN TABS:
  // 1. "users" (Quản lý User)
  // 2. "orders" (Quản lý Đơn)
  // 3. "shop" (Shop bán thiết bị - Bấm vào Shop mới hiện mặt hàng Shop bán)
  // 4. "revenue" (Giao dịch & Doanh thu)
  const [activeTab, setActiveTab] = useState<
    "users" | "orders" | "shop" | "revenue"
  >("shop");

  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [userStatusFilter, setUserStatusFilter] = useState<
    "all" | "active" | "locked"
  >("all");

  const [orderStatusFilter, setOrderStatusFilter] = useState<
    "all" | OrderRecord["shippingStatus"]
  >("all");
  const [txStatusFilter, setTxStatusFilter] = useState<
    "all" | "paid" | "pending" | "failed"
  >("all");

  // Click-to-expand detail states (Progressive Disclosure)
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [expandedShopId, setExpandedShopId] = useState<string | null>(
    "SHOP-03"
  );
  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);

  const [shopEnabledMap, setShopEnabledMap] = useState<Record<string, boolean>>(
    {}
  );
  const [editingPriceMap, setEditingPriceMap] = useState<
    Record<string, number>
  >({});

  const outOfStockItems = warehouse.filter(
    (w) => w.stockQty === 0 || w.restockAlertSent
  );

  const filteredUsers = users.filter((u) => {
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    const matchStatus =
      userStatusFilter === "all" || u.status === userStatusFilter;
    const matchQuery =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.phone.includes(userSearch);
    return matchRole && matchStatus && matchQuery;
  });

  const activeUsersCount = users.filter((u) => u.status === "active").length;
  const lockedUsersCount = users.filter((u) => u.status === "locked").length;

  // Financial & Transaction Calculations for Tab 4
  const totalDepositRevenue = requests.reduce(
    (sum, r) => sum + r.depositPaidVnd,
    0
  );
  const totalDesignBalanceRevenue = orders.reduce(
    (sum, o) => sum + o.designBalanceDue,
    0
  );
  const totalComponentsRevenue = orders.reduce(
    (sum, o) => sum + o.componentsTotal,
    0
  );
  const totalPlatformGmv =
    totalDepositRevenue + totalDesignBalanceRevenue + totalComponentsRevenue;
  const platformFeeRevenue = Math.round(totalPlatformGmv * 0.1);

  const allTransactions = [
    ...orders.map((o) => ({
      id: `TX-${o.id}`,
      refCode: o.id,
      type: "Tất toán Bản vẽ & Mua Thiết bị",
      payer: o.customerName,
      amount: o.totalAmount,
      gateway: "PayOS QR",
      status: o.paymentStatus || "paid",
      time: o.createdAt,
      detailText: `Tất toán bản vẽ ${o.versionTag}: ${formatVnd(o.designBalanceDue)} + Mua ${o.items.length} mã linh kiện: ${formatVnd(o.componentsTotal)}. Kho xuất: ${o.nearestWarehouse ?? "Nhận tại kho"} (Geohash: ${o.geohash ?? "—"}).`,
    })),
    ...requests.map((r, idx) => ({
      id: `TX-DEP-${r.id}`,
      refCode: r.id,
      type: "Đặt cọc Yêu cầu Bản vẽ RAS",
      payer: r.customerName,
      amount: r.depositPaidVnd,
      gateway: "PayOS QR",
      status: (idx === 1 ? "pending" : "paid") as "paid" | "pending" | "failed",
      time: r.createdAt,
      detailText: `Đặt cọc thiết kế hệ thống ${r.fishSpecies} (${r.scaleKg}kg - Nước ngọt). Tổng phí bản vẽ: ${formatVnd(r.designFeeVnd)}, còn lại thu sau khi nghiệm thu: ${formatVnd(r.designFeeVnd - r.depositPaidVnd)}.`,
    })),
  ];

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter === "all") return true;
    return o.shippingStatus === orderStatusFilter;
  });

  const filteredTransactions = allTransactions.filter((tx) => {
    if (txStatusFilter === "all") return true;
    return tx.status === txStatusFilter;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#F3F7F5]">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Top Admin Navigation Bar with 4 Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 ras-card rounded-3xl px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-extrabold text-[#0F1E18]">
              Hệ Thống Quản Trị Admin (RASora Console)
            </span>
            <span className="text-[11px] font-bold text-[#184A38] bg-[#EAF7F3] border border-[#2EB89A]/25 px-3 py-0.5 rounded-full">
              Bấm vào từng mục để xem chi tiết
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-[#F3F7F5] p-1.5 rounded-2xl border border-[#E2EAE7]">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "users"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              1. Quản lý User ({users.length})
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
              2. Quản lý Đơn ({orders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("shop")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "shop"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              3. Shop bán thiết bị ({PARTNER_SHOPS.length} Shop)
              {outOfStockItems.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-red-500 text-white text-[10px] ras-tabular">
                  {outOfStockItems.length} hết hàng
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("revenue")}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === "revenue"
                  ? "bg-[#184A38] text-white shadow-xs"
                  : "text-slate-600 hover:text-[#184A38] hover:bg-white/60"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              4. Giao dịch & Doanh thu
            </button>
          </div>
        </div>

        {/* =========================================================
            TAB 1: QUẢN LÝ USER (BẤM VÀO USER MỚI HIỆN FULL DETAIL)
           ========================================================= */}
        {activeTab === "users" && (
          <div className="ras-card rounded-3xl p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#11241D]">
                  Danh sách Người dùng ({filteredUsers.length} tài khoản)
                </h2>
                <p className="text-slate-500">
                  Mặc định hiển thị tóm tắt gọn — bấm vào một User bất kỳ để mở
                  toàn bộ thông tin chi tiết & phân quyền
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex items-center">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm tên, email, SĐT..."
                    className="rounded-full bg-[#F5F8F7] border border-[#E5ECE9] pl-8 pr-3.5 py-1.5 text-xs focus:outline-none"
                  />
                </div>

                {/* Filter by Status: Đang hoạt động vs Đã khóa */}
                <div className="flex items-center gap-1 bg-[#F5F8F7] p-1 rounded-full border border-[#E5ECE9]">
                  {(
                    [
                      ["all", `Tất cả (${users.length})`],
                      ["active", `Đang hoạt động (${activeUsersCount})`],
                      ["locked", `Đã khóa (${lockedUsersCount})`],
                    ] as const
                  ).map(([st, label]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setUserStatusFilter(st)}
                      className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                        userStatusFilter === st
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Filter by Role */}
                <div className="flex items-center gap-1 bg-[#F5F8F7] p-1 rounded-full border border-[#E5ECE9]">
                  {(
                    [
                      ["all", "Mọi role"],
                      ["customer", "Customer"],
                      ["designer", "Designer"],
                      ["admin", "Admin"],
                    ] as const
                  ).map(([r, label]) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRoleFilter(r)}
                      className={`px-3 py-1 rounded-full font-bold cursor-pointer ${
                        roleFilter === r
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredUsers.map((u) => {
                const isExpanded = expandedUserId === u.id;
                return (
                  <div
                    key={u.id}
                    className={`rounded-2xl border overflow-hidden transition ${
                      isExpanded
                        ? "bg-white border-[#2EB89A]/50 shadow-sm"
                        : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                    }`}
                  >
                    {/* Aligned Compact Summary Row */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUserId(isExpanded ? null : u.id)
                      }
                      className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                    >
                      <span className="col-span-2 sm:col-span-1 font-mono font-bold text-slate-400 ras-tabular">
                        {u.id}
                      </span>
                      <span className="col-span-5 sm:col-span-5 font-bold text-sm text-[#0F1E18] truncate">
                        {u.name}
                      </span>
                      <div className="col-span-2 sm:col-span-2">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#EAF7F3] text-[#184A38] border border-[#2EB89A]/20">
                          {u.role}
                        </span>
                      </div>
                      <div className="col-span-3 sm:col-span-4 flex items-center justify-end gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                              : "bg-red-50 text-red-600 border border-red-200/70"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.status === "active"
                                ? "bg-emerald-500"
                                : "bg-red-500"
                            }`}
                          />
                          {u.status === "active" ? "Hoạt động" : "Đã khóa"}
                        </span>
                        <span className="hidden md:inline text-[11px] font-semibold text-[#184A38]">
                          {isExpanded ? "Thu gọn" : "Xem chi tiết"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-[#184A38]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {/* Expanded Full Detail Panel */}
                    {isExpanded && (
                      <div className="px-5 pb-4 pt-3.5 bg-white border-t border-[#E2EAE7] border-l-4 border-l-[#184A38] flex flex-wrap items-center justify-between gap-4 ras-animate-in">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-slate-600">
                          <div>
                            <strong>Email đăng nhập:</strong> {u.email}
                          </div>
                          <div>
                            <strong>Số điện thoại (SMS OTP):</strong> {u.phone}
                          </div>
                          <div>
                            <strong>Địa chỉ:</strong> {u.address}
                          </div>
                          <div>
                            <strong>Ngày tham gia:</strong> {u.joinedAt}
                          </div>
                          <div>
                            <strong>Phương thức xác thực:</strong>{" "}
                            {u.authProvider === "google"
                              ? "Google OAuth2 / OIDC Upsert (Ẩn đổi mật khẩu)"
                              : "Tài khoản nội bộ (Đã xác thực OTP Email + SMS)"}
                          </div>
                          {u.role === "designer" && (
                            <div>
                              <strong>Số yêu cầu đang nhận trong Queue:</strong>{" "}
                              <span className="font-mono font-bold text-[#184A38]">
                                {u.activeQueueCount ?? 0} / 3 yêu cầu
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={u.role}
                            onChange={(e) => {
                              const nextRole = e.target.value as UserRole;
                              setUsers((prev) =>
                                prev.map((item) =>
                                  item.id === u.id
                                    ? { ...item, role: nextRole }
                                    : item
                                )
                              );
                            }}
                            aria-label="Đổi vai trò"
                            className="rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-1.5 font-bold text-slate-700"
                          >
                            <option value="customer">Customer (Cu)</option>
                            <option value="designer">Designer (Ds)</option>
                            <option value="admin">Admin (Ad)</option>
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              setUsers((prev) =>
                                prev.map((item) =>
                                  item.id === u.id
                                    ? {
                                        ...item,
                                        status:
                                          item.status === "active"
                                            ? "locked"
                                            : "active",
                                      }
                                    : item
                                )
                              )
                            }
                            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl font-bold cursor-pointer ${
                              u.status === "active"
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-[#EAF7F3] text-[#184A38]"
                            }`}
                          >
                            {u.status === "active" ? (
                              <>
                                <Ban className="w-3.5 h-3.5" /> Khóa tài khoản
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" /> Mở khóa
                              </>
                            )}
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
            TAB 2: QUẢN LÝ ĐƠN HÀNG (BẤM VÀO ĐƠN MỚI HIỆN FULL DETAIL)
           ========================================================= */}
        {activeTab === "orders" && (
          <div className="ras-card rounded-3xl p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-[#0F1E18]">
                  Danh sách Đơn hàng ({filteredOrders.length}/{orders.length} đơn)
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Lọc theo đúng 6 trạng thái nghiệp vụ và bấm vào từng đơn hàng để xem chi tiết
                </p>
              </div>
              <span className="px-3.5 py-1.5 rounded-full bg-[#EAF7F3] border border-[#2EB89A]/25 text-[#184A38] font-mono font-bold ras-tabular">
                Tổng giá trị đơn:{" "}
                {formatVnd(orders.reduce((sum, o) => sum + o.totalAmount, 0))}
              </span>
            </div>

            {/* 6 ORDER STATUS FILTER TABS */}
            <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F3F7F5] rounded-2xl border border-[#E2EAE7]">
              {(
                [
                  ["all", `Tất cả (${orders.length})`, "bg-slate-400"],
                  ["pending_review", `Pending Review (${orders.filter(o => o.shippingStatus === "pending_review").length})`, "bg-amber-400"],
                  ["preparing", `Chuẩn bị (${orders.filter(o => o.shippingStatus === "preparing").length})`, "bg-amber-500"],
                  ["in_transit", `Đang giao (${orders.filter(o => o.shippingStatus === "in_transit").length})`, "bg-blue-500"],
                  ["ready_for_pickup", `Chờ lấy (${orders.filter(o => o.shippingStatus === "ready_for_pickup").length})`, "bg-purple-500"],
                  ["delivered", `Đã nhận (${orders.filter(o => o.shippingStatus === "delivered").length})`, "bg-emerald-500"],
                  ["cancelled", `Đã hủy (${orders.filter(o => o.shippingStatus === "cancelled").length})`, "bg-red-500"],
                ] as const
              ).map(([st, label, dotClass]) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderStatusFilter(st)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer text-xs ${
                    orderStatusFilter === st
                      ? "bg-[#184A38] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#184A38] hover:bg-white/70"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      orderStatusFilter === st ? "bg-[#4CC3B5]" : dotClass
                    }`}
                  />
                  {label}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {filteredOrders.map((ord) => {
                const isExpanded = expandedOrderId === ord.id;
                return (
                  <div
                    key={ord.id}
                    className={`rounded-2xl border overflow-hidden transition ${
                      isExpanded
                        ? "bg-white border-[#2EB89A]/50 shadow-sm"
                        : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                    }`}
                  >
                    {/* Compact Order Summary Row */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedOrderId(isExpanded ? null : ord.id)
                      }
                      className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                    >
                      <span className="col-span-3 sm:col-span-2 font-mono font-extrabold text-sm text-[#184A38] ras-tabular truncate">
                        #{ord.id}
                      </span>
                      <span className="col-span-4 sm:col-span-3 font-bold text-[#0F1E18] truncate">
                        {ord.customerName}
                      </span>
                      <div className="hidden sm:flex sm:col-span-3 items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] font-bold text-[10px]">
                          Bản {ord.versionTag} • {ord.paymentGateway}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            ord.shippingStatus === "delivered"
                              ? "bg-emerald-100 text-emerald-800"
                              : ord.shippingStatus === "cancelled"
                                ? "bg-red-100 text-red-700"
                                : ord.shippingStatus === "in_transit"
                                  ? "bg-blue-100 text-blue-800"
                                  : ord.shippingStatus === "ready_for_pickup"
                                    ? "bg-purple-100 text-purple-800"
                                    : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {ord.shippingStatus === "pending_review" && "Pending Review"}
                          {ord.shippingStatus === "preparing" && "Chuẩn bị hàng"}
                          {ord.shippingStatus === "in_transit" && "Đang giao"}
                          {ord.shippingStatus === "ready_for_pickup" && "Chờ lấy tại kho"}
                          {ord.shippingStatus === "delivered" && "Đã nhận"}
                          {ord.shippingStatus === "cancelled" && "Đã hủy"}
                        </span>
                      </div>

                      <div className="col-span-5 sm:col-span-4 flex items-center justify-end gap-3">
                        <span className="font-mono font-extrabold text-sm text-[#184A38] ras-tabular">
                          {formatVnd(ord.totalAmount)}
                        </span>
                        <span className="hidden md:inline text-[11px] font-semibold text-[#184A38]">
                          {isExpanded ? "Thu gọn" : "Chi tiết"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-[#184A38]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </button>

                    {/* Expanded Order Detail */}
                    {isExpanded && (
                      <div className="px-5 pb-4 pt-3.5 bg-white border-t border-[#E2EAE7] border-l-4 border-l-[#184A38] space-y-3 ras-animate-in">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <div className="font-bold text-[#184A38]">
                              1. Danh mục thanh toán trong đơn:
                            </div>
                            {ord.items.map((it) => (
                              <div
                                key={it.sku}
                                className="flex justify-between text-slate-700"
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
                          </div>

                          <div className="space-y-1.5 text-slate-600">
                            <div className="font-bold text-[#184A38]">
                              2. Thông tin Giao nhận & Kho Geohash:
                            </div>
                            <div>
                              <strong>SĐT người nhận (Đã OTP):</strong>{" "}
                              {ord.phone}
                            </div>
                            <div>
                              <strong>Địa chỉ giao:</strong>{" "}
                              {ord.address ?? "Khách tới nhận tại kho"}
                            </div>
                            {ord.geohash && (
                              <div className="flex items-center gap-1 text-[#1D4ED8] font-mono font-semibold">
                                <MapPin className="w-3.5 h-3.5" /> Geohash:{" "}
                                {ord.geohash} ({ord.nearestWarehouse})
                              </div>
                            )}
                            <div>
                              <strong>Shipper phụ trách:</strong>{" "}
                              {ord.shipperName ?? "Chưa gán"} (Mã vận đơn:{" "}
                              {ord.trackingCode ?? "—"})
                            </div>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-slate-400 flex items-center gap-1">
                            <Truck className="w-3.5 h-3.5" /> Thời gian tạo đơn:{" "}
                            {ord.createdAt}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">
                              Cập nhật trạng thái:
                            </span>
                            <select
                              value={ord.shippingStatus}
                              onChange={(e) =>
                                onUpdateOrderStatus?.(
                                  ord.id,
                                  e.target.value as OrderRecord["shippingStatus"]
                                )
                              }
                              aria-label="Trạng thái vận chuyển"
                              className="rounded-xl bg-[#F5F8F7] border border-[#E5ECE9] px-3 py-1.5 font-bold text-[#184A38]"
                            >
                              <option value="pending_review">
                                Pending Review (Chờ duyệt)
                              </option>
                              <option value="preparing">
                                Chuẩn bị (Đang chuẩn bị kho)
                              </option>
                              <option value="in_transit">
                                Đang giao (Shipper Geohash)
                              </option>
                              <option value="ready_for_pickup">
                                Chờ lấy (Chờ khách tới lấy tại chỗ)
                              </option>
                              <option value="delivered">
                                Đã nhận (Đã hoàn tất bàn giao)
                              </option>
                              <option value="cancelled">
                                Đã hủy (Hủy đơn hàng)
                              </option>
                            </select>
                          </div>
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
            TAB 3: SHOP BÁN THIẾT BỊ (HIỆN TÊN CÁC SHOP -> BẤM VÀO MỚI HIỆN MẶT HÀNG SHOP BÁN)
           ========================================================= */}
        {activeTab === "shop" && (
          <div className="space-y-4 text-xs">
            {/* Alert Banner if any item is out of stock */}
            {outOfStockItems.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-red-950">
                      Cảnh báo hết hàng tại Shop ({outOfStockItems.length} thiết
                      bị cần nhập kho)
                    </h2>
                    <p className="text-xs text-red-700">
                      Hệ thống đã tự động ẩn đề xuất bán cho khách hàng và gửi
                      cảnh báo Nhánh (3) về Admin.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {outOfStockItems.map((item) => (
                    <button
                      key={item.sku}
                      type="button"
                      onClick={() => onRestockItem(item.sku, 10)}
                      className="flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      Nhập gấp +10 ({item.name} • {item.shopName})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* List of Partner Shops (Click a Shop to expand its catalog of items) */}
            <div className="ras-card rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-[#11241D]">
                  Danh sách các Shop Bán Thiết Bị RAS trên Sàn (
                  {PARTNER_SHOPS.length} Shop)
                </h2>
                <p className="text-slate-500">
                  Bấm vào tên từng Shop để xem chi tiết thông tin Shop và danh
                  sách các mặt hàng thiết bị mà Shop đó đang bán
                </p>
              </div>

              <div className="space-y-3">
                {PARTNER_SHOPS.map((shop) => {
                  const shopItems = warehouse.filter(
                    (w) => w.shopId === shop.shopId
                  );
                  const shopOutCount = shopItems.filter(
                    (w) => w.stockQty === 0
                  ).length;
                  const isExpanded = expandedShopId === shop.shopId;

                  return (
                    <div
                      key={shop.shopId}
                      className="rounded-3xl border border-[#E5ECE9] bg-[#F8FAF9] overflow-hidden transition"
                    >
                      {/* Shop Header Row (Click to toggle shop details & products) */}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedShopId(isExpanded ? null : shop.shopId)
                        }
                        className="w-full p-5 flex flex-wrap items-center justify-between gap-4 text-left hover:bg-[#EAF7F3]/60 transition cursor-pointer"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#184A38] text-white font-mono font-bold text-[11px]">
                              {shop.shopId}
                            </span>
                            <span className="text-sm font-extrabold text-[#11241D]">
                              {shop.shopName}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF7F3] text-[#184A38] font-bold text-[11px]">
                              {shopItems.length} mặt hàng thiết bị
                            </span>
                            {shopOutCount > 0 && (
                              <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-bold text-[11px]">
                                {shopOutCount} mặt hàng hết kho
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500">{shop.specialty}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="px-3 py-1 rounded-full bg-white border border-[#E5ECE9] text-[#184A38] font-bold">
                            {isExpanded
                              ? "Đóng danh sách mặt hàng"
                              : "Xem mặt hàng Shop bán"}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-500" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-500" />
                          )}
                        </div>
                      </button>

                      {/* Expanded Shop Details & Products Sold by that Shop */}
                      {isExpanded && (
                        <div className="p-5 bg-white border-t border-[#E5ECE9] space-y-4">
                          {/* Shop Metadata Bar */}
                          <div className="p-3.5 rounded-2xl bg-[#F5F8F7] border border-[#E5ECE9] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-600">
                            <div>
                              <strong>Chủ Shop:</strong> {shop.ownerName} •{" "}
                              <strong>Hotline:</strong> {shop.hotline}
                            </div>
                            <div className="flex items-center gap-1 text-[#1D4ED8] font-mono font-bold">
                              <MapPin className="w-3.5 h-3.5" /> Kho:{" "}
                              {shop.warehouseAddress} (Geohash: {shop.geohash})
                            </div>
                            <div>
                              <strong>Chiết khấu sàn:</strong>{" "}
                              <span className="font-mono font-bold text-[#184A38]">
                                {shop.commissionPct}%
                              </span>
                            </div>
                          </div>

                          {/* Items Sold by This Shop */}
                          <div className="divide-y divide-[#E5ECE9]">
                            {shopItems.map((w) => {
                              const isOut = w.stockQty === 0;
                              const isShopActive =
                                shopEnabledMap[w.sku] ?? !isOut;
                              const currentEditPrice =
                                editingPriceMap[w.sku] ?? w.unitPrice;

                              return (
                                <div
                                  key={w.sku}
                                  className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                                >
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-[#11241D] text-sm">
                                        {w.name}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-[#F5F8F7] border border-[#E5ECE9] font-mono text-[10px] text-slate-500">
                                        {w.sku}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                      Nhập kho gần nhất: {w.lastRestockedAt} •
                                      Tối thiểu: {w.minThreshold} cái
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <div className="flex items-center gap-1.5 bg-[#F5F8F7] border border-[#E5ECE9] rounded-xl px-2.5 py-1">
                                      <span className="text-slate-400">
                                        Giá bán:
                                      </span>
                                      <input
                                        type="number"
                                        step={100000}
                                        value={currentEditPrice}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setEditingPriceMap((prev) => ({
                                            ...prev,
                                            [w.sku]: val,
                                          }));
                                          onUpdatePrice?.(w.sku, val);
                                        }}
                                        className="w-24 font-mono font-bold text-[#184A38] bg-transparent focus:outline-none"
                                      />
                                      <span className="text-slate-400">₫</span>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setShopEnabledMap((prev) => ({
                                          ...prev,
                                          [w.sku]: !isShopActive,
                                        }))
                                      }
                                      className={`px-3 py-1.5 rounded-full font-bold cursor-pointer ${
                                        isShopActive && !isOut
                                          ? "bg-[#EAF7F3] text-[#184A38]"
                                          : "bg-slate-100 text-slate-500"
                                      }`}
                                    >
                                      {isShopActive && !isOut
                                        ? "Đang mở bán"
                                        : "Tạm ẩn"}
                                    </button>

                                    {isOut ? (
                                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold bg-red-50 text-red-600">
                                        <ShieldAlert className="w-3.5 h-3.5" />{" "}
                                        Hết hàng (0)
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-bold bg-[#EAF7F3] text-[#184A38]">
                                        <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                                        Tồn: {w.stockQty}
                                      </span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => onRestockItem(w.sku, 5)}
                                      className="flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#184A38] hover:bg-[#12382B] text-white font-bold transition cursor-pointer"
                                    >
                                      <PackagePlus className="w-3.5 h-3.5" />{" "}
                                      +5
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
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
            TAB 4: GIAO DỊCH & DOANH THU (MỚI THÊM THEO YÊU CẦU)
           ========================================================= */}
        {activeTab === "revenue" && (
          <div className="space-y-5 text-xs">
            {/* 4 Financial KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    1. Tổng giao dịch (GMV)
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Wallet className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xl font-mono font-extrabold text-[#184A38] ras-tabular py-1">
                  {formatVnd(totalPlatformGmv)}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" /> 100% qua cổng PayOS
                </div>
              </div>

              <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    2. Cọc & Tất toán Bản vẽ
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Receipt className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xl font-mono font-extrabold text-[#0F1E18] ras-tabular py-1">
                  {formatVnd(totalDepositRevenue + totalDesignBalanceRevenue)}
                </div>
                <div className="text-[11px] text-slate-500 ras-tabular">
                  Cọc: {formatVnd(totalDepositRevenue)} • Tất toán:{" "}
                  {formatVnd(totalDesignBalanceRevenue)}
                </div>
              </div>

              <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    3. Bán Thiết bị (3 Shop)
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#184A38] flex items-center justify-center shrink-0">
                    <Store className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xl font-mono font-extrabold text-[#0F1E18] ras-tabular py-1">
                  {formatVnd(totalComponentsRevenue)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Từ {orders.length} đơn hàng linh kiện RAS
                </div>
              </div>

              <div className="ras-card ras-card-hover rounded-3xl p-5 flex flex-col justify-between min-h-[112px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    4. Hoa hồng Sàn (10%)
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#EAF7F3] text-[#2EB89A] flex items-center justify-center shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
                <div className="text-xl font-mono font-extrabold text-[#2EB89A] ras-tabular py-1">
                  {formatVnd(platformFeeRevenue)}
                </div>
                <div className="text-[11px] text-slate-500">
                  Lợi nhuận ròng nền tảng RASora
                </div>
              </div>
            </div>

            {/* Transaction Ledger (Click any transaction row to expand full receipt details) */}
            <div className="ras-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#0F1E18]">
                    Sổ cái Giao dịch PayOS ({filteredTransactions.length}/{allTransactions.length} giao dịch)
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    Lọc giao dịch theo trạng thái và bấm vào từng giao dịch để mở biên lai đối soát chi tiết
                  </p>
                </div>

                {/* 3 TRANSACTION STATUS FILTER TABS */}
                <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F7F5] rounded-2xl border border-[#E2EAE7]">
                  {(
                    [
                      ["all", `Tất cả (${allTransactions.length})`, "bg-slate-400"],
                      ["paid", `Đã thanh toán (${allTransactions.filter(t => t.status === "paid").length})`, "bg-emerald-500"],
                      ["pending", `Đang chờ (${allTransactions.filter(t => t.status === "pending").length})`, "bg-amber-500"],
                      ["failed", `Thất bại (${allTransactions.filter(t => t.status === "failed").length})`, "bg-red-500"],
                    ] as const
                  ).map(([st, label, dotClass]) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setTxStatusFilter(st)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition cursor-pointer text-xs ${
                        txStatusFilter === st
                          ? "bg-[#184A38] text-white shadow-xs"
                          : "text-slate-600 hover:text-[#184A38] hover:bg-white/70"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          txStatusFilter === st ? "bg-[#4CC3B5]" : dotClass
                        }`}
                      />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {filteredTransactions.map((tx) => {
                  const isOpen = expandedTxId === tx.id;
                  return (
                    <div
                      key={tx.id}
                      className={`rounded-2xl border overflow-hidden transition ${
                        isOpen
                          ? "bg-white border-[#2EB89A]/50 shadow-sm"
                          : "bg-[#F7FAF9] border-[#E2EAE7] hover:border-[#CDDBD5]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedTxId(isOpen ? null : tx.id)}
                        className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-[#EAF7F3]/40 transition cursor-pointer"
                      >
                        <div className="col-span-4 sm:col-span-3 flex items-center gap-2 min-w-0">
                          <Receipt className="w-4 h-4 text-[#184A38] shrink-0" />
                          <span className="font-mono font-extrabold text-[#184A38] truncate ras-tabular">
                            {tx.id}
                          </span>
                        </div>
                        <div className="col-span-4 sm:col-span-4 truncate">
                          <span className="font-bold text-[#0F1E18]">
                            {tx.type}
                          </span>
                          <span className="text-slate-500 hidden md:inline"> • {tx.payer}</span>
                        </div>
                        <div className="hidden sm:block sm:col-span-2">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                              tx.status === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : tx.status === "pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-red-100 text-red-700"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                tx.status === "paid"
                                  ? "bg-emerald-500"
                                  : tx.status === "pending"
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              }`}
                            />
                            {tx.status === "paid" && "Đã thanh toán"}
                            {tx.status === "pending" && "Đang chờ"}
                            {tx.status === "failed" && "Thất bại"}
                          </span>
                        </div>

                        <div className="col-span-4 sm:col-span-3 flex items-center justify-end gap-2.5">
                          <span className="font-mono font-extrabold text-sm text-[#184A38] ras-tabular">
                            +{formatVnd(tx.amount)}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#184A38] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-4 pt-3.5 bg-white border-t border-[#E2EAE7] border-l-4 border-l-[#184A38] space-y-1.5 text-slate-600 ras-animate-in">
                          <div>
                            <strong>Mã tham chiếu:</strong>{" "}
                            <span className="font-mono">{tx.refCode}</span> •{" "}
                            <strong>Thời gian ghi nhận:</strong> {tx.time}
                          </div>
                          <div>
                            <strong>Nội dung đối soát PayOS:</strong>{" "}
                            {tx.detailText}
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
