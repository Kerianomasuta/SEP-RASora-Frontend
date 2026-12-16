"use client";

/**
 * [UI Component] Thanh điều hướng trang Landing
 * Mục đích: Hiển thị logo, menu cuộn nhanh tới các phần trên trang giới thiệu và nút truy cập vào ứng dụng (hỗ trợ cả desktop và mobile).
 */


import { useEffect, useState } from "react";
import Link from "next/link";
import RasoraLogo from "@/components/common/RasoraLogo";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "#van-de", label: "Vấn đề triển khai" },
  { href: "#giai-phap", label: "Giải pháp RASora 3D" },
  { href: "#thanh-phan", label: "Mô phỏng 3D" },
  { href: "#gia-thanh", label: "Chỉ số & Chi phí" },
];

export default function LandingNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overVideo, setOverVideo] = useState(true);

  useEffect(() => {
    const frame = document.getElementById("ras-video-frame");
    if (!frame) return;

    const observer = new IntersectionObserver(([entry]) => {
      setOverVideo(entry.isIntersecting);
    }, { rootMargin: "-64px 0px 0px" });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200 motion-reduce:transition-none ${
      overVideo
        ? "border-transparent bg-transparent bg-linear-to-b from-black/65 to-transparent text-white"
        : "border-aqua-line/50 bg-white/45 backdrop-blur-md text-aqua-950"
    }`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-aqua-600"
          aria-label="Trang chủ RASora"
        >
          <RasoraLogo size="md" onDark={overVideo} />
        </Link>

        <nav
          className="hidden items-center gap-7 lg:flex"
          aria-label="Điều hướng chính"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium hover:underline hover:underline-offset-4"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="rounded-lg px-3.5 py-2 text-sm font-semibold hover:underline hover:underline-offset-4"
          >
            Đăng nhập
          </Link>
          <Link
            href="/designer"
            className="rounded-lg bg-aqua-800 px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-aqua-950"
          >
            Mở nền tảng 3D
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"}
          aria-expanded={mobileOpen}
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg border border-current/40 lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-aqua-line bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-aqua-950 transition-colors hover:bg-aqua-50"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-aqua-line pt-3">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-aqua-700 px-4 py-2.5 text-center text-sm font-semibold text-aqua-700"
            >
              Đăng nhập tài khoản
            </Link>
            <Link
              href="/designer"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-aqua-300 px-4 py-2.5 text-center text-sm font-semibold text-aqua-950"
            >
              Mở nền tảng thiết kế 3D
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
