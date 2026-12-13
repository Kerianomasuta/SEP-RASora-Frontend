import type { UserRole } from "@/types/ras";

export interface AdminUserRecord {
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

export interface PartnerShopMeta {
  shopId: string;
  shopName: string;
  specialty: string;
  ownerName: string;
  hotline: string;
  geohash: string;
  warehouseAddress: string;
  commissionPct: number;
}

export const INITIAL_ADMIN_USERS: AdminUserRecord[] = [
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

export const PARTNER_SHOPS: PartnerShopMeta[] = [
  {
    shopId: "SHOP-01",
    shopName: "Shop Đại Thành Composite & Bể Nuôi",
    specialty:
      "Chuyên sản xuất bể tròn composite, bể chữ nhật Raceway & bồn gom Sump nước ngọt",
    ownerName: "Ông Đỗ Đại Thành",
    hotline: "0903 118 229",
    geohash: "w3gvxb",
    warehouseAddress: "KCN Tây Bắc Củ Chi, TP.HCM (4.2 km)",
    commissionPct: 8,
  },
  {
    shopId: "SHOP-02",
    shopName: "Shop EcoRAS Lọc Cơ Học & Vi Sinh",
    specialty:
      "Chuyên Drum Filter Inox 304, bể lắng xoáy, giá thể Kaldnes K1, tháp khử CO₂ & đèn UV",
    ownerName: "KS. Vũ Minh Đức",
    hotline: "0918 440 992",
    geohash: "w3gvy2",
    warehouseAddress: "Khu Công Nghệ Cao Thủ Đức, TP.HCM (14.5 km)",
    commissionPct: 10,
  },
  {
    shopId: "SHOP-03",
    shopName: "Shop AquaFlow Bơm & Thiết Bị Oxy",
    specialty:
      "Chuyên bơm tuần hoàn tiết kiệm điện, máy thổi khí Root Blower & côn hòa tan Oxy Speece",
    ownerName: "Ông Hoàng Văn Phúc",
    hotline: "0989 772 105",
    geohash: "w3gvxb",
    warehouseAddress: "Xã Tân Phú Trung, Củ Chi, TP.HCM (4.2 km)",
    commissionPct: 10,
  },
];
