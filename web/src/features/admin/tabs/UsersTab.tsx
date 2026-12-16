"use client";

/**
 * [UI Component] Tab quản lý tài khoản người dùng của Admin
 * Mục đích: Tìm kiếm, lọc tài khoản và thao tác đổi vai trò hoặc khóa/mở khóa tài khoản theo các ràng buộc bảo vệ Admin.
 */


import React, { useState } from "react";
import { UserRole } from "@/types/ras";
import { AdminUserRecord } from "@/data/adminMockData";
import { Ban, ChevronDown, ChevronUp, Search, UserCheck } from "lucide-react";

interface UsersTabProps {
  users: AdminUserRecord[];
  currentUserId: string;
  onChangeRole: (userId: string, nextRole: UserRole) => void;
  onToggleStatus: (userId: string) => void;
}

export default function UsersTab({
  users,
  currentUserId,
  onChangeRole,
  onToggleStatus,
}: UsersTabProps) {
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [userStatusFilter, setUserStatusFilter] = useState<
    "all" | "active" | "locked"
  >("all");
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  const activeUsersCount = users.filter((u) => u.status === "active").length;
  const lockedUsersCount = users.filter((u) => u.status === "locked").length;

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

  return (
    <div className="ras-card rounded-3xl p-6 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-aqua-950">
            Danh sách Người dùng ({filteredUsers.length} tài khoản)
          </h2>
          <p className="text-slate-500">
            Mặc định hiển thị tóm tắt gọn — bấm vào một User bất kỳ để mở toàn
            bộ thông tin chi tiết & phân quyền
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-600 absolute left-3" />
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              aria-label="Tìm người dùng"
              placeholder="Tìm tên, email, SĐT..."
              className="rounded-full bg-aqua-50 border border-aqua-line pl-8 pr-3.5 py-1.5 text-xs focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 bg-aqua-50 p-1 rounded-full border border-aqua-line">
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
                    ? "bg-aqua-300 text-aqua-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-aqua-50 p-1 rounded-full border border-aqua-line">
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
                    ? "bg-aqua-300 text-aqua-950 shadow-xs"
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
                  ? "bg-white border-aqua-600/50 shadow-sm"
                  : "bg-aqua-50 border-aqua-line hover:border-aqua-200"
              }`}
            >
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpandedUserId(isExpanded ? null : u.id)}
                className="w-full px-5 py-3.5 grid grid-cols-12 items-center gap-3 text-left hover:bg-aqua-100/40 transition cursor-pointer"
              >
                <span className="col-span-2 sm:col-span-1 font-mono font-bold text-slate-600 ras-tabular">
                  {u.id}
                </span>
                <span className="col-span-5 sm:col-span-5 font-bold text-sm text-aqua-950 truncate">
                  {u.name}
                  {u.id === currentUserId && (
                    <span className="ml-1.5 text-[11px] font-bold text-aqua-700">
                      (Bạn)
                    </span>
                  )}
                </span>
                <div className="col-span-2 sm:col-span-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-aqua-100 text-aqua-700 border border-aqua-600/20">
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
                        u.status === "active" ? "bg-emerald-500" : "bg-red-500"
                      }`}
                    />
                    {u.status === "active" ? "Hoạt động" : "Đã khóa"}
                  </span>
                  <span className="hidden md:inline text-[11px] font-semibold text-aqua-700">
                    {isExpanded ? "Thu gọn" : "Xem chi tiết"}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-aqua-700" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-5 pb-4 pt-3.5 bg-white border-t border-aqua-line border-l-4 border-l-[#184A38] flex flex-wrap items-center justify-between gap-4 ras-animate-in">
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
                        <span className="font-mono font-bold text-aqua-700">
                          {u.activeQueueCount ?? 0} / 3 yêu cầu
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      disabled={u.id === currentUserId}
                      title={
                        u.id === currentUserId
                          ? "Bạn không thể tự đổi vai trò của mình"
                          : undefined
                      }
                      onChange={(e) =>
                        onChangeRole(u.id, e.target.value as UserRole)
                      }
                      aria-label={`Vai trò của ${u.name}`}
                      className="rounded-xl bg-aqua-50 border border-aqua-line px-3 py-1.5 font-bold text-slate-700"
                    >
                      <option value="customer">Customer (Cu)</option>
                      <option value="designer">Designer (Ds)</option>
                      <option value="admin">Admin (Ad)</option>
                    </select>

                    <button
                      type="button"
                      disabled={u.id === currentUserId}
                      title={
                        u.id === currentUserId
                          ? "Bạn không thể tự khóa tài khoản của mình"
                          : undefined
                      }
                      onClick={() => onToggleStatus(u.id)}
                      className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        u.status === "active"
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-aqua-100 text-aqua-700"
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
  );
}
