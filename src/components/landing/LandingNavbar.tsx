"use client";

import React, { useState } from "react";
import Link from "next/link";
import RasoraLogo from "@/components/common/RasoraLogo";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "#han-che", label: "Hạn chế hệ thường" },
  { href: "#tong-quan", label: "Mục tiêu & Tầm nhìn" },
  { href: "#thanh-phan", label: "Cấu trúc tuần hoàn" },
  { href: "#gia-thanh", label: "Tiêu chí giá thành" },
];

export default function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#DCE7E3] bg-[#F4F8F6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-[#28947C]"
          aria-label="Trang chủ RASora"
        >
          <RasoraLogo size="md" />
        </Link>

        <nav
          className="hidden items-center gap-7 md:flex"
          aria-label="Điều hướng chính"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#2E463E] transition-colors duration-200 hover:text-[#164A3B]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/app"
            className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#164A3B] transition-colors duration-200 hover:bg-[#E8F6F2]"
          >
            Đăng nhập
          </Link>
          <Link
            href="/app"
            className="rounded-lg bg-[#164A3B] px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#10372C]"
          >
            Mở nền tảng 3D
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DCE7E3] bg-white text-[#0F1E18] transition-colors duration-200 hover:bg-[#E8F6F2] md:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#DCE7E3] bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#0F1E18] transition-colors hover:bg-[#F4F8F6]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-[#DCE7E3] pt-3">
            <Link
              href="/app"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-[#164A3B] px-4 py-2.5 text-center text-sm font-semibold text-[#164A3B]"
            >
              Đăng nhập tài khoản
            </Link>
            <Link
              href="/app"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-[#164A3B] px-4 py-2.5 text-center text-sm font-semibold text-white"
            >
              Mở nền tảng thiết kế 3D
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
