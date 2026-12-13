import React from "react";
import {
  RAS_BENEFITS,
  RAS_OBJECTIVES,
  RAS_VISION,
} from "@/data/landingData";
import { Check, Compass, ShieldCheck, Target } from "lucide-react";

export default function RasOverviewSection() {
  return (
    <section
      id="tong-quan"
      className="scroll-mt-20 border-b border-aqua-line bg-white py-14 sm:py-18 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-aqua-950">
          Công dụng, mục tiêu & tầm nhìn hệ thống RAS
        </h2>

        {/* 2-Column Goals & Benefits Matrix */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Mục tiêu thiết kế */}
          <div className="rounded-2xl border border-aqua-line bg-aqua-50 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua-100 text-aqua-700">
                <Target className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-base font-bold text-aqua-950 sm:text-lg">
                Mục tiêu thiết kế
              </h3>
            </div>

            <ul className="mt-5 divide-y divide-aqua-line border-t border-aqua-line">
              {RAS_OBJECTIVES.map((item) => (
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

          {/* Công dụng nổi bật */}
          <div className="rounded-2xl border border-aqua-line bg-aqua-50 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-aqua-100 text-aqua-700">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-base font-bold text-aqua-950 sm:text-lg">
                Công dụng & ưu điểm cốt lõi
              </h3>
            </div>

            <ul className="mt-5 divide-y divide-aqua-line border-t border-aqua-line">
              {RAS_BENEFITS.map((item) => (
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

        {/* Tầm nhìn phát triển */}
        <div className="mt-6 rounded-2xl bg-aqua-300 p-6 text-aqua-950 sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-aqua-800">
                <Compass className="h-4 w-4" />
                <span>Tầm nhìn ứng dụng</span>
              </div>
              <h3 className="mt-2 text-xl font-bold leading-snug text-aqua-950 sm:text-2xl">
                {RAS_VISION.headline}
              </h3>
            </div>

            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
              {RAS_VISION.pillars.map((pillar) => (
                <li
                  key={pillar}
                  className="rounded-xl border border-white/70 bg-white/60 px-4 py-3 text-xs font-medium leading-relaxed text-aqua-950 sm:text-sm"
                >
                  {pillar}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
