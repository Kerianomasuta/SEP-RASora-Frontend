"use client";

import React from "react";

interface RasoraLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showDot?: boolean;
  onDark?: boolean;
}

export default function RasoraLogo({
  size = "md",
  showSubtitle = false,
  showDot = true,
  onDark = false,
}: RasoraLogoProps) {
  const iconSize = size === "sm" ? 32 : size === "lg" ? 48 : 38;
  const textClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-3xl"
      : "text-xl";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Official RASora Recirculating Droplet + Isometric 3D Cube SVG Mark */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="rasLeftArc" x1="12" y1="54" x2="30" y2="8" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#164A3B" />
            <stop offset="55%" stopColor="#26896D" />
            <stop offset="100%" stopColor="#48B88A" />
          </linearGradient>
          <linearGradient id="rasRightArc" x1="34" y1="10" x2="50" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4DA8E8" />
            <stop offset="55%" stopColor="#297FB8" />
            <stop offset="100%" stopColor="#164A3B" />
          </linearGradient>
        </defs>

        {/* Left Recirculating Droplet Arrow (Upward to Top Peak) */}
        <path
          d="M 27 56 C 14 51, 10 37, 17 23 C 20 17, 25 11, 29 7"
          stroke="url(#rasLeftArc)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Arrowhead at top-left peak */}
        <path
          d="M 22 10 L 30 5 L 31 14 Z"
          fill="#48B88A"
        />

        {/* Right Recirculating Droplet Arrow (Downward to Bottom Base) */}
        <path
          d="M 35 8 C 41 14, 47 22, 49 32 C 51 44, 43 54, 32 56"
          stroke="url(#rasRightArc)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Arrowhead at bottom */}
        <path
          d="M 36 51 L 28 56 L 36 61 Z"
          fill="#164A3B"
        />

        {/* Top Water Droplet Dot above Cube */}
        <circle cx="32" cy="21" r="2.8" fill="#3898EC" />

        {/* Isometric 3D Cube Inside Droplet */}
        {/* Top Diamond Face */}
        <polygon
          points="32,27 42,32.5 32,38 22,32.5"
          fill="#4DA8E8"
        />
        {/* Left Face */}
        <polygon
          points="22,32.5 32,38 32,49 22,43.5"
          fill="#2A7B6F"
        />
        {/* Right Face */}
        <polygon
          points="32,38 42,32.5 42,43.5 32,49"
          fill="#164A3B"
        />
      </svg>

      <div className="leading-none">
        <div className={`font-extrabold tracking-tight ${textClass}`}>
          <span className={onDark ? "text-white" : "text-[#18392B]"}>RAS</span>
          <span className="bg-gradient-to-r from-[#2E9E8F] to-[#3898EC] bg-clip-text text-transparent">
            ora
          </span>
          {showDot && <span className="text-[#4CC3B5]">.</span>}
        </div>
        {showSubtitle && (
          <div className="text-[9.5px] font-mono tracking-[0.18em] text-slate-400 uppercase mt-1">
            RECIRCULATING AQUA 3D
          </div>
        )}
      </div>
    </div>
  );
}

