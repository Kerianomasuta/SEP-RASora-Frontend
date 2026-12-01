import React from "react";
import { TRADITIONAL_LIMITATIONS } from "@/data/landingData";
import { AlertTriangle, ArrowDown } from "lucide-react";

export default function TraditionalLimitationsSection() {
  return (
    <section
      id="han-che"
      className="scroll-mt-20 border-y border-[#DCE7E3] bg-[#F4F8F6] py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Heading + Transition Cue */}
          <div className="lg:col-span-5">
            <h2 className="text-[clamp(1.65rem,2.8vw,2.3rem)] font-bold leading-[1.15] tracking-[-0.02em] text-[#0C2A21]">
              Hạn chế của các hệ thống thường chưa khắc phục được
            </h2>

            <a
              href="#tong-quan"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#164A3B] transition-colors duration-200 hover:text-[#28947C]"
            >
              <ArrowDown className="h-4 w-4" />
              <span>Xem cách hệ thống RAS giải quyết</span>
            </a>
          </div>

          {/* Right Crisp Title-Only List of Unsolved Limitations */}
          <div className="lg:col-span-7">
            <ul className="divide-y divide-[#DCE7E3] rounded-2xl border border-[#DCE7E3] bg-white px-5 py-1 sm:px-6">
              {TRADITIONAL_LIMITATIONS.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-3.5 py-4 text-sm font-semibold text-[#1F342D] sm:text-[15px]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF3E6] text-[#B45309]">
                    <AlertTriangle className="h-4 w-4" />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
