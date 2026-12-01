import React from "react";
import Link from "next/link";
import RasoraLogo from "@/components/common/RasoraLogo";
import { PLATFORM_WORKFLOW_STEPS } from "@/data/landingData";

export default function PlatformBridgeFooter() {
  return (
    <>
      <section
        id="quy-trinh"
        className="scroll-mt-20 bg-[#F4F8F6] py-14 sm:py-18 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#0C2A21]">
            Triển khai thiết kế trên nền tảng RASora
          </h2>

          <ol className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">
            {PLATFORM_WORKFLOW_STEPS.map((item) => (
              <li
                key={item.step}
                className="flex items-center gap-3.5 rounded-2xl border border-[#DCE7E3] bg-white p-5"
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F6F2] text-sm font-bold text-[#164A3B] ras-tabular">
                  {item.step}
                </span>
                <h3 className="text-sm font-bold leading-snug text-[#0C2A21] sm:text-base">
                  {item.title}
                </h3>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#0C2A21] px-6 py-8 text-white sm:px-10 lg:flex-row lg:items-center">
            <h2 className="text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl">
              Bắt đầu dựng mô hình RAS 2D/3D cho mặt bằng của bạn
            </h2>

            <Link
              href="/app"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#28947C] px-6 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-[#227D69]"
            >
              Mở nền tảng RASora
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#DCE7E3] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <RasoraLogo size="sm" />

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#435750]">
            <a href="#han-che" className="hover:text-[#164A3B]">
              Hạn chế hệ thường
            </a>
            <a href="#tong-quan" className="hover:text-[#164A3B]">
              Mục tiêu & Tầm nhìn
            </a>
            <a href="#thanh-phan" className="hover:text-[#164A3B]">
              Cấu trúc tuần hoàn
            </a>
            <a href="#gia-thanh" className="hover:text-[#164A3B]">
              Giá thành
            </a>
            <Link href="/app" className="font-semibold text-[#164A3B]">
              Ứng dụng 3D
            </Link>
          </div>

          <span className="text-xs text-[#5D726A]">
            RASora — SP27 (RAS nước ngọt 0‰)
          </span>
        </div>
      </footer>
    </>
  );
}
