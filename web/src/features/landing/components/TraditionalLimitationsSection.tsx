/**
 * [UI Component] Khối phân tích hạn chế khi thiết kế RAS thủ công
 * Mục đích: Nêu các khó khăn khi xây dựng hệ thống RAS không có nền tảng giả lập 3D (phụ thuộc chuyên gia, tốn chi phí, thiếu trực quan).
 */

import React from "react";
import { WITHOUT_PLATFORM_CHALLENGES } from "@/data/landingData";
import { AlertTriangle, ArrowDown } from "lucide-react";

export default function TraditionalLimitationsSection() {
  return (
    <section
      id="van-de"
      className="scroll-mt-20 border-y border-aqua-line bg-aqua-50 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Heading + Transition Cue */}
          <div className="lg:col-span-5">
            <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-aqua-950">
              Xây dựng hệ thống RAS không có nền tảng giả lập gặp khó khăn gì?
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-aqua-800 sm:text-base">
              Khi thiếu một không gian trực quan chung, việc chuyển từ khảo sát mặt bằng sang mô hình thực tế thường tốn kém, rời rạc và khó kiểm chứng trước khi bỏ tiền lắp đặt.
            </p>

            <a
              href="#giai-phap"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-aqua-700 transition-colors duration-200 hover:text-aqua-600"
            >
              <ArrowDown className="h-4 w-4" />
              <span>Xem cách RASora giải quyết trong một không gian 3D</span>
            </a>
          </div>

          {/* Right List of Challenges Without RASora */}
          <div className="lg:col-span-7">
            <ul className="divide-y divide-aqua-line rounded-2xl border border-aqua-line bg-white px-5 py-1 sm:px-6">
              {WITHOUT_PLATFORM_CHALLENGES.map((item) => (
                <li
                  key={item.title}
                  className="flex items-start gap-3.5 py-4"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF3E6] text-[#B45309]">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-sm font-bold text-aqua-950 sm:text-[15px]">
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-aqua-800 sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
