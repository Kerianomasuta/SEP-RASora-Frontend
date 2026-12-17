/**
 * [UI Component] Khối tổng quan giải pháp giả lập 3D RASora
 * Mục đích: Trình bày thông điệp cốt lõi và giá trị của nền tảng giả lập 3D đối với cả Khách hàng lẫn đội ngũ Designer.
 */

import React from "react";
import {
  CUSTOMER_PLATFORM_VALUES,
  DESIGNER_PLATFORM_VALUES,
  RASORA_CORE_MESSAGE,
} from "@/data/landingData";
import { Box, Check, Compass, Users } from "lucide-react";

export default function RasOverviewSection() {
  return (
    <section
      id="giai-phap"
      className="scroll-mt-20 border-b border-aqua-line bg-white py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-aqua-950">
            Một không gian giả lập 3D kết nối Người thiết kế và Khách hàng
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-aqua-800 sm:text-base">
            RASora được xây dựng để người muốn triển khai hệ thống RAS không cần hiểu sâu về bản vẽ kỹ thuật vẫn hình dung sinh động toàn bộ mô hình — cùng xem chung chỉ số, thiết kế vật liệu và chi phí trước khi thi công.
          </p>
        </div>

        {/* 2-Column Audience Value Matrix (Customer vs Designer) */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Dành cho Khách hàng / Chủ trại */}
          <div className="rounded-2xl border border-aqua-line bg-aqua-50 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua-100 text-aqua-700">
                <Users className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-aqua-950 sm:text-lg">
                  Cho Khách hàng & Chủ trại
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Không cần chuyên môn kỹ thuật sâu vẫn hình dung rõ hệ thống
                </p>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-aqua-line border-t border-aqua-line">
              {CUSTOMER_PLATFORM_VALUES.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 py-3.5 text-sm font-medium text-aqua-800"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-aqua-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Dành cho Người thiết kế / Kỹ sư */}
          <div className="rounded-2xl border border-aqua-line bg-aqua-50 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua-100 text-aqua-700">
                <Box className="h-4.5 w-4.5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-aqua-950 sm:text-lg">
                  Cho Người thiết kế & Triển khai
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Gom thiết kế 2D/3D, tính toán, giả lập và báo giá về một nơi
                </p>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-aqua-line border-t border-aqua-line">
              {DESIGNER_PLATFORM_VALUES.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 py-3.5 text-sm font-medium text-aqua-800"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2E86C1]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Thông điệp cốt lõi */}
        <div className="mt-6 rounded-2xl bg-aqua-300 p-6 text-aqua-950 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-aqua-800">
                <Compass className="h-4 w-4" />
                <span>{RASORA_CORE_MESSAGE.eyebrow}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold leading-snug text-aqua-950 sm:text-2xl">
                {RASORA_CORE_MESSAGE.headline}
              </h3>
            </div>

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
              {RASORA_CORE_MESSAGE.pillars.map((pillar) => (
                <li
                  key={pillar.title}
                  className="rounded-xl border border-white/70 bg-white/65 px-4 py-3 text-aqua-950"
                >
                  <div className="text-xs font-bold sm:text-sm">
                    {pillar.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-aqua-800">
                    {pillar.detail}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
