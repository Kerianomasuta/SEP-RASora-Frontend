"use client";

/**
 * [UI Component] Hồ cá tuần hoàn RAS phong cách Zen & thẻ chỉ số nước cho màn hình Auth
 * Mục đích: Vẽ hồ tròn RAS nhìn từ trên xuống với đàn cá Koi nhiều màu bơi chìm, lá sen, hoa sen, sỏi cuội, sóng gợn đồng tâm và 3 thẻ chỉ số mô phỏng (DO, pH, Tuần hoàn).
 */

import { useEffect, useRef } from "react";

interface SpinePoint {
  x: number;
  y: number;
  nx: number;
  ny: number;
}

interface FishPatch {
  t: number;
  offsetY: number;
  rx: number;
  ry: number;
  color: string;
}

interface FishPalette {
  headColor: string;
  tailColor: string;
  finColor: string;
  ridgeColor: string;
  patches: readonly FishPatch[];
}

interface FishSpec {
  depth: 0 | 1 | 2;
  baseLength: number;
  angle: number;
  orbitRatio: number;
  eccentricity: number;
  angularSpeed: number;
  wobbleAmp: number;
  wobbleFreq: number;
  phaseOffset: number;
  swimPhase: number;
  tailFreq: number;
  palette: FishPalette;
  x: number;
  y: number;
  heading: number;
  turnBend: number;
}

interface BubbleSpec {
  angle: number;
  radiusRatio: number;
  size: number;
  angularSpeed: number;
  pulsePhase: number;
  alpha: number;
}

interface PebbleSpec {
  angle: number;
  distOffset: number;
  rx: number;
  ry: number;
  rot: number;
  light: string;
  dark: string;
}

const BODY_PROFILE: readonly { t: number; width: number }[] = [
  { t: 0.0, width: 0.0 },
  { t: 0.07, width: 0.11 },
  { t: 0.17, width: 0.155 },
  { t: 0.3, width: 0.148 },
  { t: 0.46, width: 0.114 },
  { t: 0.62, width: 0.07 },
  { t: 0.78, width: 0.032 },
];

const PALETTES: Record<string, FishPalette> = {
  kohaku: {
    headColor: "#f7faf9",
    tailColor: "#e6f2f2",
    finColor: "rgba(255, 245, 238, 0.62)",
    ridgeColor: "rgba(255, 255, 255, 0.36)",
    patches: [
      { t: 0.14, offsetY: 0.0, rx: 0.11, ry: 0.1, color: "#eb5534" },
      { t: 0.42, offsetY: -0.02, rx: 0.17, ry: 0.11, color: "#e84f2f" },
      { t: 0.66, offsetY: 0.01, rx: 0.08, ry: 0.06, color: "#f06844" },
    ],
  },
  yamabukiGold: {
    headColor: "#f7c43c",
    tailColor: "#e89220",
    finColor: "rgba(254, 236, 174, 0.58)",
    ridgeColor: "rgba(255, 250, 214, 0.42)",
    patches: [
      { t: 0.28, offsetY: 0.0, rx: 0.18, ry: 0.085, color: "#fde068" },
    ],
  },
  sanke: {
    headColor: "#f5f9f8",
    tailColor: "#e3efef",
    finColor: "rgba(248, 252, 252, 0.6)",
    ridgeColor: "rgba(255, 255, 255, 0.34)",
    patches: [
      { t: 0.22, offsetY: 0.02, rx: 0.13, ry: 0.1, color: "#e95b3a" },
      { t: 0.48, offsetY: -0.03, rx: 0.12, ry: 0.09, color: "#e85435" },
      { t: 0.34, offsetY: -0.05, rx: 0.065, ry: 0.055, color: "#1d353e" },
      { t: 0.58, offsetY: 0.03, rx: 0.055, ry: 0.045, color: "#1d353e" },
    ],
  },
  deepCoral: {
    headColor: "#e05334",
    tailColor: "#c93f28",
    finColor: "rgba(247, 165, 132, 0.5)",
    ridgeColor: "rgba(255, 214, 194, 0.26)",
    patches: [
      { t: 0.26, offsetY: 0.0, rx: 0.15, ry: 0.08, color: "#f47952" },
    ],
  },
  tangerine: {
    headColor: "#f8823c",
    tailColor: "#f5b841",
    finColor: "rgba(255, 224, 168, 0.56)",
    ridgeColor: "rgba(255, 241, 206, 0.35)",
    patches: [
      { t: 0.18, offsetY: 0.0, rx: 0.12, ry: 0.09, color: "#ea5b2a" },
      { t: 0.52, offsetY: 0.01, rx: 0.13, ry: 0.075, color: "#fcd462" },
    ],
  },
  platinumAqua: {
    headColor: "#dcf5f9",
    tailColor: "#7dc7d3",
    finColor: "rgba(224, 248, 252, 0.54)",
    ridgeColor: "rgba(255, 255, 255, 0.42)",
    patches: [
      { t: 0.34, offsetY: 0.0, rx: 0.18, ry: 0.075, color: "#bcecf4" },
    ],
  },
};

const ZEN_PEBBLES: readonly PebbleSpec[] = [
  // Cụm sỏi cuội bên trái hồ
  { angle: 2.74, distOffset: 11, rx: 10.5, ry: 7.5, rot: 0.45, light: "#f4faf9", dark: "#b6d8da" },
  { angle: 2.91, distOffset: 15, rx: 7.2, ry: 5.4, rot: -0.3, light: "#d5eded", dark: "#79b2b7" },
  { angle: 2.57, distOffset: 17, rx: 6.2, ry: 4.8, rot: 0.85, light: "#eaf6f6", dark: "#9ec9cc" },
  { angle: 2.81, distOffset: 24, rx: 4.4, ry: 3.4, rot: 0.2, light: "#f7fcfc", dark: "#bddcdf" },
  // Cụm sỏi cuội bên phải-dưới hồ
  { angle: 0.24, distOffset: 12, rx: 9.8, ry: 6.8, rot: -0.5, light: "#f2f9f9", dark: "#adcdd0" },
  { angle: 0.41, distOffset: 16, rx: 7.4, ry: 5.5, rot: 0.35, light: "#cde7e8", dark: "#6ba5ab" },
  { angle: 0.1, distOffset: 19, rx: 5.6, ry: 4.2, rot: -0.8, light: "#eef8f8", dark: "#9ac7ca" },
  // Cụm sỏi nhỏ gần lá sen góc trên-phải
  { angle: -0.96, distOffset: 13, rx: 7.6, ry: 5.6, rot: 0.65, light: "#f5fbfb", dark: "#b2d4d7" },
  { angle: -1.11, distOffset: 17, rx: 5.0, ry: 3.8, rot: -0.25, light: "#d7efef", dark: "#7eb5ba" },
];

function createInitialFish(): FishSpec[] {
  return [
    {
      depth: 0,
      baseLength: 54,
      angle: 0.55,
      orbitRatio: 0.66,
      eccentricity: 0.06,
      angularSpeed: 0.24,
      wobbleAmp: 0.045,
      wobbleFreq: 0.72,
      phaseOffset: 0.3,
      swimPhase: 0.5,
      tailFreq: 3.4,
      palette: PALETTES.deepCoral,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 0,
      baseLength: 48,
      angle: 3.7,
      orbitRatio: 0.52,
      eccentricity: -0.05,
      angularSpeed: 0.27,
      wobbleAmp: 0.04,
      wobbleFreq: 0.85,
      phaseOffset: 2.2,
      swimPhase: 2.1,
      tailFreq: 3.7,
      palette: PALETTES.platinumAqua,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 1,
      baseLength: 50,
      angle: 1.9,
      orbitRatio: 0.59,
      eccentricity: 0.05,
      angularSpeed: 0.31,
      wobbleAmp: 0.05,
      wobbleFreq: 0.95,
      phaseOffset: 1.4,
      swimPhase: 1.2,
      tailFreq: 4.3,
      palette: PALETTES.kohaku,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 1,
      baseLength: 45,
      angle: 4.95,
      orbitRatio: 0.69,
      eccentricity: -0.04,
      angularSpeed: 0.29,
      wobbleAmp: 0.045,
      wobbleFreq: 0.88,
      phaseOffset: 3.7,
      swimPhase: 3.4,
      tailFreq: 4.1,
      palette: PALETTES.tangerine,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 2,
      baseLength: 46,
      angle: 2.85,
      orbitRatio: 0.42,
      eccentricity: 0.05,
      angularSpeed: 0.36,
      wobbleAmp: 0.045,
      wobbleFreq: 1.1,
      phaseOffset: 0.9,
      swimPhase: 0.8,
      tailFreq: 4.8,
      palette: PALETTES.yamabukiGold,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 2,
      baseLength: 43,
      angle: 5.9,
      orbitRatio: 0.48,
      eccentricity: -0.05,
      angularSpeed: 0.34,
      wobbleAmp: 0.05,
      wobbleFreq: 1.05,
      phaseOffset: 4.6,
      swimPhase: 2.9,
      tailFreq: 4.6,
      palette: PALETTES.sanke,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
    {
      depth: 2,
      baseLength: 33,
      angle: 1.15,
      orbitRatio: 0.33,
      eccentricity: 0.04,
      angularSpeed: 0.42,
      wobbleAmp: 0.04,
      wobbleFreq: 1.35,
      phaseOffset: 5.4,
      swimPhase: 4.4,
      tailFreq: 5.5,
      palette: PALETTES.tangerine,
      x: 0,
      y: 0,
      heading: 0,
      turnBend: 0,
    },
  ];
}

function createTankBubbles(): BubbleSpec[] {
  return [
    { angle: -2.2, radiusRatio: 0.82, size: 2.3, angularSpeed: 0.32, pulsePhase: 0.2, alpha: 0.42 },
    { angle: -1.85, radiusRatio: 0.76, size: 1.7, angularSpeed: 0.36, pulsePhase: 1.4, alpha: 0.34 },
    { angle: 0.2, radiusRatio: 0.8, size: 2.0, angularSpeed: 0.29, pulsePhase: 2.8, alpha: 0.3 },
    { angle: 1.9, radiusRatio: 0.22, size: 1.8, angularSpeed: 0.42, pulsePhase: 3.9, alpha: 0.28 },
    { angle: 4.1, radiusRatio: 0.26, size: 1.4, angularSpeed: 0.46, pulsePhase: 5.1, alpha: 0.26 },
    { angle: -2.4, radiusRatio: 0.87, size: 1.5, angularSpeed: 0.25, pulsePhase: 4.4, alpha: 0.38 },
  ];
}

function normalizeAngleDelta(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function buildFishSpine(length: number, swimPhase: number, turnBend: number): SpinePoint[] {
  const points: { x: number; y: number }[] = [];

  for (const seg of BODY_PROFILE) {
    const t = seg.t;
    const x = -t * length;
    const wave = Math.sin(swimPhase - t * 4.2) * (0.015 + 0.115 * t * t) * length;
    const curve = turnBend * t * t * length * 0.42;
    points.push({ x, y: wave + curve });
  }

  return points.map((pt, idx) => {
    const prev = points[Math.max(0, idx - 1)];
    const next = points[Math.min(points.length - 1, idx + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: pt.x, y: pt.y, nx: dy / len, ny: -dx / len };
  });
}

function traceFishPath(
  ctx: CanvasRenderingContext2D,
  length: number,
  swimPhase: number,
  turnBend: number,
): SpinePoint[] {
  const spine = buildFishSpine(length, swimPhase, turnBend);
  const leftEdge: { x: number; y: number }[] = [];
  const rightEdge: { x: number; y: number }[] = [];

  for (let i = 0; i < BODY_PROFILE.length; i++) {
    const halfW = BODY_PROFILE[i].width * length;
    const p = spine[i];
    leftEdge.push({ x: p.x + p.nx * halfW, y: p.y + p.ny * halfW });
    rightEdge.push({ x: p.x - p.nx * halfW, y: p.y - p.ny * halfW });
  }

  const tailBase = spine[spine.length - 1];
  const tailTipX = -length * 1.05;
  const tailWave = Math.sin(swimPhase - 4.4) * 0.16 * length + turnBend * length * 0.52;
  const tailFlare = 0.135 * length;
  const notchX = -length * 0.91;
  const notchY = Math.sin(swimPhase - 3.9) * 0.12 * length + turnBend * length * 0.45;

  ctx.beginPath();
  ctx.moveTo(spine[0].x, spine[0].y);

  for (let i = 1; i < leftEdge.length; i++) {
    const prev = leftEdge[i - 1];
    const curr = leftEdge[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
  }
  const lastLeft = leftEdge[leftEdge.length - 1];
  ctx.lineTo(lastLeft.x, lastLeft.y);
  ctx.quadraticCurveTo(
    (tailBase.x + tailTipX) * 0.5,
    tailWave + tailFlare * 0.72,
    tailTipX,
    tailWave + tailFlare,
  );
  ctx.quadraticCurveTo(notchX, notchY + tailFlare * 0.16, notchX, notchY);
  ctx.quadraticCurveTo(notchX, notchY - tailFlare * 0.16, tailTipX, tailWave - tailFlare);
  ctx.quadraticCurveTo(
    (tailBase.x + tailTipX) * 0.5,
    tailWave - tailFlare * 0.72,
    rightEdge[rightEdge.length - 1].x,
    rightEdge[rightEdge.length - 1].y,
  );

  for (let i = rightEdge.length - 2; i >= 0; i--) {
    const next = rightEdge[i + 1];
    const curr = rightEdge[i];
    ctx.quadraticCurveTo(next.x, next.y, (next.x + curr.x) * 0.5, (next.y + curr.y) * 0.5);
  }
  ctx.closePath();

  return spine;
}

function drawPectoralFins(
  ctx: CanvasRenderingContext2D,
  spine: SpinePoint[],
  length: number,
  swimPhase: number,
  fillStyle: string,
) {
  const anchor = spine[2];
  const finLen = length * 0.22;
  const finWidth = length * 0.095;
  const flutter = Math.sin(swimPhase * 0.65) * 0.13;

  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(anchor.x, anchor.y + side * length * 0.09);
    ctx.rotate(-side * (0.56 + flutter));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-finLen * 0.48, side * finWidth * 1.18, -finLen, side * finWidth * 0.3);
    ctx.quadraticCurveTo(-finLen * 0.52, -side * finWidth * 0.15, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }
}

function drawColorfulFish(ctx: CanvasRenderingContext2D, fish: FishSpec, scale: number) {
  const length = fish.baseLength * scale;
  const depthCfg =
    fish.depth === 0
      ? { shadowX: 3.5, shadowY: 5, shadowAlpha: 0.16, opacity: 0.56, waterVeil: 0.34 }
      : fish.depth === 1
        ? { shadowX: 6.5, shadowY: 9.5, shadowAlpha: 0.17, opacity: 0.78, waterVeil: 0.2 }
        : { shadowX: 9.5, shadowY: 13.5, shadowAlpha: 0.14, opacity: 0.9, waterVeil: 0.1 };

  ctx.save();
  ctx.translate(fish.x + depthCfg.shadowX * scale, fish.y + depthCfg.shadowY * scale);
  ctx.rotate(fish.heading);
  traceFishPath(ctx, length * 1.02, fish.swimPhase, fish.turnBend);
  ctx.fillStyle = `rgba(10, 44, 50, ${depthCfg.shadowAlpha})`;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(fish.x, fish.y);
  ctx.rotate(fish.heading);
  ctx.globalAlpha = depthCfg.opacity;

  const spine = traceFishPath(ctx, length, fish.swimPhase, fish.turnBend);
  drawPectoralFins(ctx, spine, length, fish.swimPhase, fish.palette.finColor);

  traceFishPath(ctx, length, fish.swimPhase, fish.turnBend);
  const bodyGrad = ctx.createLinearGradient(0, 0, -length * 1.05, 0);
  bodyGrad.addColorStop(0, fish.palette.headColor);
  bodyGrad.addColorStop(0.75, fish.palette.tailColor);
  bodyGrad.addColorStop(1, fish.palette.finColor);
  ctx.fillStyle = bodyGrad;
  ctx.fill();

  ctx.save();
  traceFishPath(ctx, length, fish.swimPhase, fish.turnBend);
  ctx.clip();
  for (const patch of fish.palette.patches) {
    const px = -patch.t * length;
    const py =
      Math.sin(fish.swimPhase - patch.t * 4.2) * (0.015 + 0.115 * patch.t * patch.t) * length +
      fish.turnBend * patch.t * patch.t * length * 0.42 +
      patch.offsetY * length;
    ctx.beginPath();
    ctx.ellipse(px, py, patch.rx * length, patch.ry * length, 0, 0, Math.PI * 2);
    ctx.fillStyle = patch.color;
    ctx.fill();
  }

  ctx.fillStyle = `rgba(47, 152, 160, ${depthCfg.waterVeil})`;
  ctx.fillRect(-length * 1.15, -length * 0.45, length * 1.3, length * 0.9);
  ctx.restore();

  traceFishPath(ctx, length, fish.swimPhase, fish.turnBend);
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "rgba(13, 48, 54, 0.22)";
  ctx.stroke();

  const eyeX = -length * 0.085;
  const eyeOffsetY = length * 0.068;
  const eyeR = Math.max(0.95, length * 0.022);
  ctx.fillStyle = "rgba(13, 48, 54, 0.72)";
  ctx.beginPath();
  ctx.arc(eyeX, eyeOffsetY, eyeR, 0, Math.PI * 2);
  ctx.arc(eyeX, -eyeOffsetY, eyeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(spine[1].x, spine[1].y);
  for (let i = 2; i <= 5; i++) {
    ctx.lineTo(spine[i].x, spine[i].y);
  }
  ctx.strokeStyle = fish.palette.ridgeColor;
  ctx.lineWidth = Math.max(1.2, length * 0.036);
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.restore();
}

function drawZenPebbles(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  scale: number,
) {
  for (const p of ZEN_PEBBLES) {
    const dist = outerR + p.distOffset * scale;
    const x = cx + Math.cos(p.angle) * dist;
    const y = cy + Math.sin(p.angle) * dist;
    const rx = p.rx * scale;
    const ry = p.ry * scale;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.rot);

    // Bóng sỏi mềm
    ctx.beginPath();
    ctx.ellipse(2 * scale, 3 * scale, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(13, 48, 54, 0.14)";
    ctx.fill();

    // Thân sỏi cuội tròn màu ngọc-kem
    const grad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.3, rx * 0.1, 0, 0, rx * 1.15);
    grad.addColorStop(0, p.light);
    grad.addColorStop(1, p.dark);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.restore();
  }
}

function drawLotusPad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  notchAngle: number,
  tone: "emerald" | "jade" = "emerald",
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(notchAngle);

  // Bóng lá sen dưới mặt nước
  ctx.beginPath();
  ctx.moveTo(2.5, 4.5);
  ctx.arc(2.5, 4.5, radius, 0.24, Math.PI * 2 - 0.24);
  ctx.closePath();
  ctx.fillStyle = "rgba(10, 44, 50, 0.19)";
  ctx.fill();

  // Lá sen xanh ngọc có rãnh chữ V đặc trưng
  const padGrad = ctx.createRadialGradient(-radius * 0.22, -radius * 0.22, radius * 0.08, 0, 0, radius);
  if (tone === "emerald") {
    padGrad.addColorStop(0, "#68c7ad");
    padGrad.addColorStop(0.55, "#369b86");
    padGrad.addColorStop(1, "#1f6f66");
  } else {
    padGrad.addColorStop(0, "#7bd4ba");
    padGrad.addColorStop(0.58, "#42a892");
    padGrad.addColorStop(1, "#267a70");
  }

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, radius, 0.22, Math.PI * 2 - 0.22);
  ctx.closePath();
  ctx.fillStyle = padGrad;
  ctx.fill();

  ctx.lineWidth = 1;
  ctx.strokeStyle = "rgba(218, 249, 240, 0.45)";
  ctx.stroke();

  // Gân lá tỏa đều từ tâm
  ctx.strokeStyle = "rgba(218, 249, 240, 0.34)";
  ctx.lineWidth = 0.85;
  for (let i = 1; i <= 7; i++) {
    const a = 0.45 + ((Math.PI * 2 - 0.9) * (i - 1)) / 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * radius * 0.84, Math.sin(a) * radius * 0.84);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLotusBlossom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);

  // Bóng hoa nhẹ
  ctx.beginPath();
  ctx.arc(1.5, 2.5, radius * 0.95, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(13, 48, 54, 0.14)";
  ctx.fill();

  // Lớp cánh ngoài màu hồng phấn-san hô dịu
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.save();
    ctx.rotate(a);
    const petalGrad = ctx.createLinearGradient(0, 0, radius, 0);
    petalGrad.addColorStop(0, "#fff8f6");
    petalGrad.addColorStop(0.65, "#ffc8bd");
    petalGrad.addColorStop(1, "#f49684");
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(radius * 0.55, -radius * 0.36, radius, 0);
    ctx.quadraticCurveTo(radius * 0.55, radius * 0.36, 0, 0);
    ctx.closePath();
    ctx.fillStyle = petalGrad;
    ctx.fill();
    ctx.restore();
  }

  // Lớp cánh trong sáng hơn
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6 + 0.26;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(radius * 0.38, -radius * 0.22, radius * 0.68, 0);
    ctx.quadraticCurveTo(radius * 0.38, radius * 0.22, 0, 0);
    ctx.closePath();
    ctx.fillStyle = "rgba(255, 245, 242, 0.92)";
    ctx.fill();
    ctx.restore();
  }

  // Nhụy hoa vàng ấm
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = "#f7c948";
  ctx.fill();
  ctx.restore();
}

function drawAmbientZenRipples(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  elapsed: number,
) {
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const cycle = (elapsed * 0.14 + i * 0.5) % 1;
    const r = outerR + 8 + cycle * 34;
    const alpha = (1 - cycle) * 0.24;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCalloutConnectors(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  width: number,
  height: number,
) {
  // Đường chỉ mảnh nối nhẹ từ 3 thẻ chỉ số (DO, pH, Tuần hoàn) vào thành hồ
  const links = [
    { startX: 84, startY: 44, angle: -2.12 }, // DO 7.8 mg/L (top-left)
    { startX: 56, startY: height - 118, angle: 2.22 }, // pH 7.4 (bottom-left)
    { startX: width - 78, startY: height - 118, angle: 0.88 }, // Tuần hoàn 98% (bottom-right)
  ];

  ctx.save();
  for (const link of links) {
    const endX = cx + Math.cos(link.angle) * (outerR + 2);
    const endY = cy + Math.sin(link.angle) * (outerR + 2);
    const midX = (link.startX + endX) * 0.5;
    const midY = link.startY;

    ctx.beginPath();
    ctx.moveTo(link.startX, link.startY);
    ctx.quadraticCurveTo(midX, midY, endX, endY);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.58)";
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.stroke();

    // Chấm cảm biến neo tại thành hồ
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(endX, endY, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(endX, endY, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = "#185d64";
    ctx.fill();
  }
  ctx.restore();
}

function drawRasPondBasin(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + 5, cy + 10, outerR + 2, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(13, 48, 54, 0.16)";
  ctx.fill();
  ctx.restore();

  const rimGrad = ctx.createLinearGradient(
    cx - outerR,
    cy - outerR,
    cx + outerR,
    cy + outerR,
  );
  rimGrad.addColorStop(0, "rgba(246, 253, 253, 0.94)");
  rimGrad.addColorStop(0.45, "rgba(204, 236, 238, 0.88)");
  rimGrad.addColorStop(1, "rgba(56, 134, 141, 0.85)");

  ctx.beginPath();
  ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
  ctx.stroke();

  const waterGrad = ctx.createRadialGradient(
    cx - innerR * 0.25,
    cy - innerR * 0.28,
    innerR * 0.08,
    cx,
    cy,
    innerR,
  );
  waterGrad.addColorStop(0, "#6fd0d6");
  waterGrad.addColorStop(0.52, "#3da3ac");
  waterGrad.addColorStop(0.86, "#227d87");
  waterGrad.addColorStop(1, "#165c65");

  ctx.beginPath();
  ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
  ctx.fillStyle = waterGrad;
  ctx.fill();
}

function drawPondFloorAndDrain(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  innerR: number,
) {
  ctx.save();
  ctx.strokeStyle = "rgba(221, 242, 243, 0.14)";
  ctx.lineWidth = 1;
  for (const factor of [0.36, 0.62, 0.84]) {
    ctx.beginPath();
    ctx.arc(cx, cy, innerR * factor, 0, Math.PI * 2);
    ctx.stroke();
  }

  const drainR = innerR * 0.14;
  const drainGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, drainR);
  drainGrad.addColorStop(0, "rgba(10, 42, 48, 0.42)");
  drainGrad.addColorStop(0.7, "rgba(16, 67, 74, 0.26)");
  drainGrad.addColorStop(1, "rgba(16, 67, 74, 0.05)");
  ctx.beginPath();
  ctx.arc(cx, cy, drainR, 0, Math.PI * 2);
  ctx.fillStyle = drainGrad;
  ctx.fill();

  ctx.strokeStyle = "rgba(203, 236, 238, 0.26)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(cx, cy, drainR * 0.82, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * drainR * 0.22, cy + Math.sin(a) * drainR * 0.22);
    ctx.lineTo(cx + Math.cos(a) * drainR * 0.78, cy + Math.sin(a) * drainR * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPondWaterSurface(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  innerR: number,
  elapsed: number,
  bubbles: BubbleSpec[],
  dt: number,
) {
  ctx.save();

  const surfaceTint = ctx.createRadialGradient(
    cx - innerR * 0.2,
    cy - innerR * 0.25,
    innerR * 0.1,
    cx,
    cy,
    innerR,
  );
  surfaceTint.addColorStop(0, "rgba(176, 238, 241, 0.12)");
  surfaceTint.addColorStop(0.7, "rgba(74, 178, 186, 0.08)");
  surfaceTint.addColorStop(1, "rgba(13, 48, 54, 0.22)");
  ctx.fillStyle = surfaceTint;
  ctx.fillRect(cx - innerR, cy - innerR, innerR * 2, innerR * 2);

  // Sóng gợn đồng tâm dịu trên mặt nước
  const rippleCycle = (elapsed * 0.22) % 1;
  ctx.beginPath();
  ctx.arc(
    cx - innerR * 0.22,
    cy + innerR * 0.18,
    innerR * (0.08 + rippleCycle * 0.28),
    0,
    Math.PI * 2,
  );
  ctx.strokeStyle = `rgba(242, 253, 253, ${(1 - rippleCycle) * 0.26})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const swirl = elapsed * 0.22;
  ctx.strokeStyle = "rgba(242, 252, 252, 0.22)";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.78, swirl - 0.9, swirl + 0.35);
  ctx.stroke();

  ctx.strokeStyle = "rgba(221, 245, 247, 0.18)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.56, swirl + 2.1, swirl + 3.25);
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, innerR * 0.93, Math.PI * 1.08, Math.PI * 1.48);
  ctx.stroke();

  for (const b of bubbles) {
    if (dt > 0) {
      b.angle += b.angularSpeed * dt;
    }
    const r = innerR * (b.radiusRatio + Math.sin(elapsed * 1.6 + b.pulsePhase) * 0.025);
    const bx = cx + Math.cos(b.angle) * r;
    const by = cy + Math.sin(b.angle) * r;
    const pulse = 0.75 + 0.25 * Math.sin(elapsed * 2.4 + b.pulsePhase);
    ctx.beginPath();
    ctx.arc(bx, by, b.size * pulse, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(245, 253, 253, ${b.alpha})`;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, innerR - 0.5, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(11, 44, 50, 0.26)";
  ctx.stroke();

  ctx.restore();
}

function drawInletPipeAccent(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
) {
  // Ống cấp nước tuần hoàn đặt gọn ở góc trên-trái (gần cảm biến DO)
  const angle = -Math.PI * 0.82;
  const x1 = cx + Math.cos(angle) * (outerR + 3);
  const y1 = cy + Math.sin(angle) * (outerR + 3);
  const x2 = cx + Math.cos(angle) * (innerR - 9);
  const y2 = cy + Math.sin(angle) * (innerR - 9);

  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(22, 75, 82, 0.72)";
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = "rgba(224, 246, 247, 0.9)";
  ctx.stroke();
  ctx.restore();
}

export default function AuthAquaticBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const fishes = createInitialFish();
    const bubbles = createTankBubbles();
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;
    let rafId = 0;
    let elapsed = 0;
    let lastTs = 0;

    const getPondMetrics = () => {
      const reservedBottom = 114;
      const topMargin = 32;
      const usableHeight = Math.max(160, height - reservedBottom - topMargin);
      const cx = width * 0.5;
      const cy = topMargin + usableHeight * 0.5;
      const outerR = Math.max(74, Math.min(width * 0.35, usableHeight * 0.4));
      const rimWidth = Math.max(7, outerR * 0.08);
      const innerR = outerR - rimWidth;
      const fishScale = Math.max(0.66, Math.min(1.08, innerR / 124));
      return { cx, cy, outerR, innerR, fishScale };
    };

    const updateFishPosition = (fish: FishSpec, dt: number, initialize: boolean) => {
      const { cx, cy, innerR } = getPondMetrics();
      const prevX = fish.x;
      const prevY = fish.y;
      const prevHeading = fish.heading;

      fish.angle += fish.angularSpeed * dt;
      const radialMod =
        fish.orbitRatio +
        Math.sin(elapsed * fish.wobbleFreq + fish.phaseOffset) * fish.wobbleAmp;
      const rx = innerR * Math.min(0.79, Math.max(0.24, radialMod + fish.eccentricity));
      const ry = innerR * Math.min(0.79, Math.max(0.24, radialMod - fish.eccentricity));

      fish.x = cx + Math.cos(fish.angle) * rx;
      fish.y = cy + Math.sin(fish.angle) * ry;

      if (initialize) {
        const tx = -Math.sin(fish.angle) * rx;
        const ty = Math.cos(fish.angle) * ry;
        fish.heading = Math.atan2(ty, tx);
        fish.turnBend = 0.28;
      } else {
        const dx = fish.x - prevX;
        const dy = fish.y - prevY;
        if (Math.hypot(dx, dy) > 0.01) {
          const targetHeading = Math.atan2(dy, dx);
          const delta = normalizeAngleDelta(targetHeading - prevHeading);
          fish.heading = prevHeading + delta * Math.min(1, dt * 7);
          const targetBend = Math.max(-0.55, Math.min(0.55, delta * 15));
          fish.turnBend += (targetBend - fish.turnBend) * Math.min(1, dt * 4.5);
        }
        fish.swimPhase += dt * fish.tailFreq;
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (const fish of fishes) {
        updateFishPosition(fish, 0, true);
      }
    };

    const renderFrame = (dt: number) => {
      ctx.clearRect(0, 0, width, height);
      const { cx, cy, outerR, innerR, fishScale } = getPondMetrics();

      // 1. Sóng gợn đồng tâm dịu và sỏi cuội Zen xung quanh hồ
      drawAmbientZenRipples(ctx, cx, cy, outerR, elapsed);
      drawZenPebbles(ctx, cx, cy, outerR, fishScale);

      // 2. Đường nối mảnh từ 3 thẻ chỉ số nước vào mép hồ (ẩn trên khung rất hẹp)
      if (width >= 300 && height >= 420) {
        drawCalloutConnectors(ctx, cx, cy, outerR, width, height);
      }

      // 3. Thành hồ tròn RAS & lòng nước
      drawRasPondBasin(ctx, cx, cy, outerR, innerR);

      // 4. Nội dung bên trong lòng hồ (đáy, đàn cá màu, lá sen nổi trên mặt nước, phản chiếu)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.clip();

      drawPondFloorAndDrain(ctx, cx, cy, innerR);

      for (const fish of fishes) {
        if (dt > 0) {
          updateFishPosition(fish, dt, false);
        }
        drawColorfulFish(ctx, fish, fishScale);
      }

      // Một lá sen nhỏ nổi trên mặt nước góc dưới-trái để cá bơi chui bên dưới
      const innerPadSway = Math.sin(elapsed * 0.9) * 0.08;
      drawLotusPad(
        ctx,
        cx + Math.cos(2.35) * (innerR * 0.78) + Math.cos(elapsed * 0.7) * 1.5,
        cy + Math.sin(2.35) * (innerR * 0.78) + Math.sin(elapsed * 0.8) * 1.5,
        16 * fishScale,
        -0.75 + innerPadSway,
        "jade",
      );

      drawPondWaterSurface(ctx, cx, cy, innerR, elapsed, bubbles, dt);
      ctx.restore();

      // 5. Ống cấp nước tuần hoàn & cụm lá sen + hoa sen cách điệu góc trên-phải thành hồ
      drawInletPipeAccent(ctx, cx, cy, outerR, innerR);

      const leafSwayA = Math.sin(elapsed * 0.72) * 0.07;
      const leafSwayB = Math.sin(elapsed * 0.65 + 1.4) * 0.06;
      const trAngle = -0.62;
      const trX = cx + Math.cos(trAngle) * (outerR + 2);
      const trY = cy + Math.sin(trAngle) * (outerR + 2);

      drawLotusPad(
        ctx,
        trX + 12 * fishScale,
        trY - 12 * fishScale,
        24 * fishScale,
        2.45 + leafSwayA,
        "emerald",
      );
      drawLotusPad(
        ctx,
        trX - 18 * fishScale,
        trY - 22 * fishScale,
        15 * fishScale,
        1.7 + leafSwayB,
        "jade",
      );
      drawLotusBlossom(
        ctx,
        trX + 2 * fishScale,
        trY - 16 * fishScale,
        11.5 * fishScale,
        0.3 + leafSwayA * 0.6,
      );
    };

    resize();
    renderFrame(0);

    const tick = (ts: number) => {
      if (document.hidden) {
        lastTs = ts;
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;
      elapsed += dt;
      renderFrame(dt);
      rafId = window.requestAnimationFrame(tick);
    };

    const startIfAllowed = () => {
      window.cancelAnimationFrame(rafId);
      lastTs = 0;
      if (!reducedMotionQuery.matches) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        renderFrame(0);
      }
    };

    startIfAllowed();

    const ro = new ResizeObserver(() => {
      resize();
      renderFrame(0);
    });
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const handleMotionChange = () => startIfAllowed();
    reducedMotionQuery.addEventListener("change", handleMotionChange);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      reducedMotionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Nền xanh chuyển sắc nhẹ tạo chiều sâu xung quanh hồ */}
      <div className="absolute inset-0 bg-linear-to-b from-[#8fd5d8]/45 via-aqua-300/20 to-[#6bbdc2]/40" />

      {/* Canvas hồ tròn RAS + đàn cá nhiều màu + lá sen, hoa sen, sỏi cuội & sóng gợn */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* 3 thẻ chỉ số nước nổi kính mờ quanh hồ */}
      <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-aqua-950 shadow-sm backdrop-blur-md sm:left-5 sm:top-5 sm:px-3 sm:py-1.5 sm:text-[11px]">
        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse motion-reduce:animate-none" />
        <span className="text-aqua-800">DO</span>
        <span className="font-extrabold ras-tabular">7.8 mg/L</span>
      </div>

      <div className="absolute bottom-[98px] left-4 hidden items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-aqua-950 shadow-sm backdrop-blur-md sm:inline-flex sm:left-5 sm:px-3 sm:py-1.5 sm:text-[11px]">
        <span className="h-2 w-2 rounded-full bg-sky-500" />
        <span className="text-aqua-800">pH</span>
        <span className="font-extrabold ras-tabular">7.4</span>
      </div>

      <div className="absolute bottom-[98px] right-4 hidden items-center gap-1.5 rounded-full border border-white/85 bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-aqua-950 shadow-sm backdrop-blur-md sm:inline-flex sm:right-5 sm:px-3 sm:py-1.5 sm:text-[11px]">
        <span className="h-2 w-2 rounded-full bg-teal-600" />
        <span className="text-aqua-800">Tuần hoàn</span>
        <span className="font-extrabold ras-tabular">98%</span>
      </div>
    </div>
  );
}
