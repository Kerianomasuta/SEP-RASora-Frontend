"use client";

/**
 * [UI Component] Biểu tượng thương hiệu RASora
 * Mục đích: Render logo SVG RASora kèm tùy chọn kích thước, phụ đề và chế độ nền sáng/tối dùng chung trên toàn hệ thống.
 */


import React, { useId } from "react";

interface RasoraLogoMarkProps {
  size?: number;
  onDark?: boolean;
  animated?: boolean;
  className?: string;
}

export function RasoraLogoMark({
  size = 42,
  onDark = false,
  animated = true,
  className = "",
}: RasoraLogoMarkProps) {
  const rawId = useId();
  const uid = `ras${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 overflow-visible ${className}`.trim()}
      style={{
        filter:
          size <= 24
            ? undefined
            : onDark
              ? "drop-shadow(0 0 8px rgba(56, 242, 232, 0.35))"
              : "drop-shadow(0 3px 6px rgba(10, 74, 88, 0.26))",
      }}
      aria-hidden="true"
    >
        <defs>
          {/* Deep ocean-crystal droplet fill so white sparkles & prism pop brightly even on white headers */}
          <radialGradient id={`${uid}_dropCore`} cx="45%" cy="32%" r="68%">
            <stop offset="0%" stopColor={onDark ? "#146372" : "#0e5563"} />
            <stop offset="55%" stopColor={onDark ? "#0b3b46" : "#0a3944"} />
            <stop offset="100%" stopColor="#051c23" />
          </radialGradient>

          <linearGradient
            id={`${uid}_leftArc`}
            x1="10"
            y1="54"
            x2="32"
            y2="6"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={onDark ? "#0d8a8a" : "#0a4f5c"} />
            <stop offset="48%" stopColor={onDark ? "#14e6d4" : "#00bfa5"} />
            <stop offset="100%" stopColor={onDark ? "#a5fff9" : "#22e6d8"} />
          </linearGradient>

          <linearGradient
            id={`${uid}_rightArc`}
            x1="34"
            y1="8"
            x2="50"
            y2="56"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={onDark ? "#7dd3fc" : "#29b6f6"} />
            <stop offset="52%" stopColor={onDark ? "#0ea5e9" : "#0284c7"} />
            <stop offset="100%" stopColor={onDark ? "#14758a" : "#083d4c"} />
          </linearGradient>

          <linearGradient
            id={`${uid}_cubeTop`}
            x1="21"
            y1="26"
            x2="43"
            y2="38"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="48%" stopColor="#80fffa" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>

          <linearGradient
            id={`${uid}_cubeLeft`}
            x1="21"
            y1="32"
            x2="32"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#26e8dc" />
            <stop offset="100%" stopColor="#0c6e78" />
          </linearGradient>

          <linearGradient
            id={`${uid}_cubeRight`}
            x1="32"
            y1="32"
            x2="43"
            y2="50"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#073d57" />
          </linearGradient>

          <radialGradient id={`${uid}_aura`} cx="50%" cy="46%" r="44%">
            <stop offset="0%" stopColor="#5efce8" stopOpacity="0.55" />
            <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#5efce8" stopOpacity="0" />
          </radialGradient>

          <filter
            id={`${uid}_glow`}
            x="-40%"
            y="-40%"
            width="180%"
            height="180%"
          >
            <feGaussianBlur stdDeviation="1.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Deep Jewel-Glass Droplet Cavity */}
        <path
          d="M 32 8 C 23.5 15.5, 14.5 26, 14.5 37 C 14.5 47.8, 22.4 55.5, 32 55.5 C 41.6 55.5, 49.5 47.8, 49.5 37 C 49.5 26, 40.5 15.5, 32 8 Z"
          fill={`url(#${uid}_dropCore)`}
        />

        {/* Inner Bioluminescent Glow inside Droplet */}
        <circle
          cx="32"
          cy="34"
          r="18"
          fill={`url(#${uid}_aura)`}
          className={animated ? "ras-logo-aura" : undefined}
        />

        {/* Left Recirculating Energy Arc */}
        <path
          d="M 27 56 C 14 51, 10 36, 17 22 C 20 16, 25 11, 29 7"
          stroke={`url(#${uid}_leftArc)`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 27 56 C 14 51, 10 36, 17 22 C 20 16, 25 11, 29 7"
          stroke="#e0ffff"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.82"
          className={animated ? "ras-logo-stream" : undefined}
        />
        <path
          d="M 21.5 10.2 L 30.8 4.4 L 31.4 13.8 Z"
          fill={onDark ? "#85fff8" : "#00d4c8"}
          filter={`url(#${uid}_glow)`}
        />

        {/* Right Recirculating Energy Arc */}
        <path
          d="M 35 8 C 42 14, 48 22, 49.5 32 C 51 44, 43 54, 32 56"
          stroke={`url(#${uid}_rightArc)`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        <path
          d="M 35 8 C 42 14, 48 22, 49.5 32 C 51 44, 43 54, 32 56"
          stroke="#d0f4ff"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity="0.78"
          className={animated ? "ras-logo-stream" : undefined}
        />
        <path
          d="M 36.2 51.2 L 28 56 L 36.2 60.8 Z"
          fill={onDark ? "#38bdf8" : "#0284c7"}
        />

        {/* Faceted Holo Prism 3D Cube */}
        <polygon
          points="32,27 43,33 32,39 21,33"
          fill={`url(#${uid}_cubeTop)`}
        />
        <polygon
          points="21,33 32,39 32,50.5 21,44.5"
          fill={`url(#${uid}_cubeLeft)`}
        />
        <polygon
          points="32,39 43,33 43,44.5 32,50.5"
          fill={`url(#${uid}_cubeRight)`}
        />
        {/* Razor-sharp Crystal Edge Reflections */}
        <polyline
          points="21,33 32,39 43,33"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeOpacity="0.95"
          fill="none"
        />
        <line
          x1="32"
          y1="39"
          x2="32"
          y2="50.5"
          stroke="#a5fff9"
          strokeWidth="1.3"
          strokeOpacity="0.92"
        />
        <polygon
          points="32,27 37.5,30 32,33 26.5,30"
          fill="#ffffff"
          opacity="0.72"
        />

        {/* Primary 4-Point Crystal Sparkle blazing inside dark crystal peak */}
        <g
          className={animated ? "ras-logo-sparkle-a" : undefined}
          filter={`url(#${uid}_glow)`}
        >
          <path
            d="M 32 13 L 33.7 18.3 L 39 20 L 33.7 21.7 L 32 27 L 30.3 21.7 L 25 20 L 30.3 18.3 Z"
            fill="#ffffff"
          />
          <circle cx="32" cy="20" r="1.8" fill="#80fffa" />
        </g>

        {/* Secondary Diamond Glint on Top-Right Prism Edge */}
        <g
          className={animated ? "ras-logo-sparkle-b" : undefined}
          filter={`url(#${uid}_glow)`}
        >
          <path
            d="M 43.5 25 L 44.5 27.8 L 47.3 28.8 L 44.5 29.8 L 43.5 32.6 L 42.5 29.8 L 39.7 28.8 L 42.5 27.8 Z"
            fill="#ffffff"
          />
        </g>

        {/* Subtle Third Micro-Glint on Lower-Left Rim */}
        <g className={animated ? "ras-logo-sparkle-b" : undefined}>
          <circle cx="20.5" cy="40.5" r="1.35" fill="#80fffa" opacity="0.9" />
        </g>
      </svg>
  );
}

interface RasoraLogoProps {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  showDot?: boolean;
  onDark?: boolean;
  animated?: boolean;
}

export default function RasoraLogo({
  size = "md",
  showSubtitle = false,
  showDot = true,
  onDark = false,
  animated = true,
}: RasoraLogoProps) {
  const iconSize = size === "sm" ? 34 : size === "lg" ? 52 : 42;
  const textClass =
    size === "sm"
      ? "text-lg"
      : size === "lg"
      ? "text-3xl"
      : "text-[22px]";

  const oraGradient = onDark
    ? "linear-gradient(90deg, #5efce8 0%, #ffffff 35%, #38bdf8 70%, #7dfcf4 100%)"
    : "linear-gradient(90deg, #00898f 0%, #00b8c9 35%, #0284c7 70%, #00bfa5 100%)";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Vivid Holo Prism Cube — Deep Ocean-Crystal Droplet + Luminous Faceted 3D Cube */}
      <RasoraLogoMark size={iconSize} onDark={onDark} animated={animated} />

      <div className="leading-none">
        <div className={`font-extrabold tracking-tight ${textClass}`}>
          <span className={onDark ? "text-white" : "text-[#082830]"}>RAS</span>
          <span
            className={`bg-clip-text text-transparent ${
              animated ? "ras-logo-shimmer" : ""
            }`}
            style={{ backgroundImage: oraGradient }}
          >
            ora
          </span>
          {showDot && (
            <span
              style={{
                color: onDark ? "#5efce8" : "#00b4c6",
                textShadow: onDark
                  ? "0 0 10px rgba(94, 252, 232, 0.8)"
                  : "0 0 6px rgba(0, 180, 198, 0.35)",
              }}
            >
              .
            </span>
          )}
        </div>
        {showSubtitle && (
          <div
            className={`text-[9.5px] font-mono tracking-[0.18em] uppercase mt-1 ${
              onDark ? "text-aqua-200/90" : "text-[#185d64]"
            }`}
          >
            RECIRCULATING AQUA 3D
          </div>
        )}
      </div>
    </div>
  );
}
