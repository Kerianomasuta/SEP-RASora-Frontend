/**
 * [3D Scene] Bộ dựng mô hình 3D tham số cho từng loại thiết bị RAS
 * Mục đích: Tạo hình học Three.js khớp kích thước rộng (X) × dài (Z) × cao (Y) trên mặt sàn y = 0 cho mọi thiết bị trong catalog, tách riêng lớp nước theo mức chất lượng.
 */

import * as T from "three";
import { EquipmentType, RasEquipment } from "@/types/ras";
import { Assembly, RasKit, Vec3, createRandom } from "./kit";

export interface EquipmentModel {
  group: T.Group;
  /** Shown only while the "Nước" toggle is on. */
  water: T.Object3D[];
  /** Subset of `water` that is purely decorative, hidden in light quality. */
  decor: Set<T.Object3D>;
  tick: Array<(time: number) => void>;
}

interface Ctx {
  a: Assembly;
  kit: RasKit;
  w: number;
  l: number;
  h: number;
  level: number;
  code: string;
  rand: () => number;
  out: EquipmentModel;
}

const ROUND_TYPES: ReadonlySet<EquipmentType> = new Set<EquipmentType>([
  "round_tank",
  "nursery_tank",
  "pump_sump",
  "settling_basin",
  "biofilter",
  "degassing_tower",
  "oxygen_cone",
]);

const CODES: Record<EquipmentType, string> = {
  round_tank: "T",
  rect_tank: "RW",
  nursery_tank: "N",
  pump_sump: "SP",
  settling_basin: "ST",
  drum_filter: "DF",
  biofilter: "BF",
  degassing_tower: "DG",
  uv_sterilizer: "UV",
  water_pump: "P",
  aerator: "AB",
  oxygen_cone: "OX",
};

export const equipmentCode = (type: EquipmentType, ordinal: number) =>
  `${CODES[type]}-${String(ordinal).padStart(2, "0")}`;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

/** Size actually drawn: round equipment uses its width as the diameter. */
export function equipmentSize(eq: RasEquipment) {
  const round = ROUND_TYPES.has(eq.type);
  const w = Math.max(0.3, eq.width);
  return {
    round,
    w,
    l: round ? w : Math.max(0.3, eq.length),
    h: Math.max(0.3, eq.height),
    elevation: Math.max(0, eq.elevation),
  };
}

// ---------------------------------------------------------------- water life

function addWater(ctx: Ctx, geometry: T.BufferGeometry, y: number) {
  const mesh = new T.Mesh(geometry, ctx.kit.water);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 2;
  ctx.out.group.add(mesh);
  ctx.out.water.push(mesh);
}

function addInstances(
  ctx: Ctx,
  geometry: T.BufferGeometry,
  material: T.Material,
  count: number,
  place: (dummy: T.Object3D, index: number, time: number) => void,
  decorative = true
) {
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.frustumCulled = false;
  if (material.transparent) mesh.renderOrder = 3;
  const dummy = new T.Object3D();
  const update = (time: number) => {
    if (!mesh.visible) return;
    for (let i = 0; i < count; i++) {
      place(dummy, i, time);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  update(0);
  ctx.out.group.add(mesh);
  ctx.out.water.push(mesh);
  if (decorative) ctx.out.decor.add(mesh);
  ctx.out.tick.push(update);
}

function fishGeometry(kit: RasKit) {
  const a = new Assembly(kit);
  const body = new T.SphereGeometry(1, 12, 8);
  body.scale(0.08, 0.104, 0.31);
  a.add(body, kit.fishSkin);
  const tail = new T.ConeGeometry(0.14, 0.21, 3);
  tail.rotateX(Math.PI / 2);
  tail.scale(0.23, 1, 1);
  a.add(tail, kit.fishSkin, 0, 0, -0.31);
  const fin = new T.ConeGeometry(0.105, 0.11, 3);
  fin.scale(0.2, 1, 1);
  a.add(fin, kit.fishSkin, 0, 0.1, -0.035);
  return (a.build().children[0] as T.Mesh).geometry;
}

function addFish(
  ctx: Ctx,
  count: number,
  rx: number,
  rz: number,
  size: number
) {
  const { level, rand } = ctx;
  const school = Array.from({ length: count }, () => ({
    k: 0.35 + rand() * 0.5,
    phase: rand() * Math.PI * 2,
    speed: 0.14 + rand() * 0.14,
    depth: level - 0.07 - rand() * Math.min(0.16, level * 0.25),
    scale: size * (0.75 + rand() * 0.45),
  }));
  addInstances(
    ctx,
    fishGeometry(ctx.kit),
    ctx.kit.fishSkin,
    count,
    (d, i, t) => {
      const f = school[i];
      const a = f.phase + t * f.speed;
      d.position.set(
        Math.cos(a) * rx * f.k,
        f.depth + 0.012 * Math.sin(t * 2 + f.phase),
        Math.sin(a) * rz * f.k
      );
      d.rotation.set(
        0,
        Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) +
          0.06 * Math.sin(t * 5 + f.phase),
        0
      );
      d.scale.setScalar(f.scale);
    }
  );
}

function addBubbles(
  ctx: Ctx,
  count: number,
  centre: Vec3,
  rx: number,
  rz: number
) {
  const foam = Array.from({ length: count }, () => [
    ctx.rand(),
    ctx.rand(),
    ctx.rand(),
  ]);
  addInstances(
    ctx,
    new T.SphereGeometry(1, 6, 4),
    ctx.kit.suds,
    count,
    (d, i, t) => {
      const [p, b, c] = foam[i];
      const u = (p + t * (0.2 + c * 0.16)) % 1;
      const phi = b * Math.PI * 2;
      d.position.set(
        centre[0] + Math.cos(phi) * u * rx,
        centre[1] + 0.008,
        centre[2] + Math.sin(phi) * u * rz
      );
      const r = 0.02 * (0.6 + c * 0.7) * Math.sin(Math.PI * u);
      d.scale.set(r, r * 0.45, r);
    }
  );
}

// -------------------------------------------------------------------- tanks

function ladder(a: Assembly, x: number, z: number, h: number, s: number) {
  const { steel } = a.kit;
  const half = 0.2 * s;
  const lean = 0.26 * s;
  for (const dx of [-half, half]) {
    a.rod([x + dx, 0.02, z + lean], [x + dx, h + 0.3 * s, z], 0.024 * s, steel);
    a.pipe(
      [
        [x + dx, h + 0.22 * s, z + 0.01],
        [x + dx, h + 0.42 * s, z - 0.02],
        [x + dx, h + 0.42 * s, z - 0.24 * s],
        [x + dx, h + 0.02, z - 0.24 * s],
      ],
      0.023 * s,
      steel
    );
  }
  for (let y = 0.16; y < h; y += 0.22) {
    const zz = z + lean * (1 - y / h);
    a.rod([x - half, y, zz], [x + half, y, zz], 0.018 * s, steel);
  }
}

function roundTank(ctx: Ctx, nursery: boolean) {
  const { a, kit, h, level } = ctx;
  const r = ctx.w / 2;
  const s = clamp(r / 1.6, 0.45, 1.25);
  const shell = nursery ? kit.nurseryShell : kit.tankShell;

  a.cyl(0, h / 2, 0, r - 0.02, r - 0.05, h, shell, {
    open: true,
    segments: 64,
  });
  a.cyl(0, 0.04, 0, r - 0.05, r - 0.05, 0.06, kit.tankFloor, { segments: 64 });
  a.cyl(0, h * 0.11, 0, r - 0.03, r - 0.04, h * 0.17, kit.teal, {
    open: true,
    segments: 64,
  });
  for (const k of [0.04, 0.35, 0.66])
    a.ring(0, h * k, 0, r - 0.045 + 0.03 * k, 0.02 * s, kit.aluminum);
  a.ring(0, h, 0, r - 0.02, 0.05 * s, kit.offWhite);
  const ribs = nursery ? 10 : 16;
  for (let i = 0; i < ribs; i++) {
    const t = ((i + 0.5) * Math.PI * 2) / ribs;
    a.rod(
      [(r - 0.05) * Math.sin(t), 0.05, (r - 0.05) * Math.cos(t)],
      [(r - 0.02) * Math.sin(t), h * 0.98, (r - 0.02) * Math.cos(t)],
      0.013 * s,
      kit.aluminum,
      6
    );
  }
  // Centre standpipe and slotted drain that collects solids.
  a.cyl(0, 0.09, 0, 0.16 * s, 0.2 * s, 0.05, kit.graphite);
  a.cyl(
    0,
    (level + 0.12) / 2,
    0,
    0.04 * s,
    0.04 * s,
    level + 0.12,
    kit.offWhite,
    { segments: 16 }
  );
  a.plate(0, h * 0.5, r + 0.012, ctx.code, clamp(r * 0.42, 0.28, 0.8));
  if (!nursery && h > 0.9) {
    const x = -r * 0.45;
    ladder(a, x, Math.sqrt(r * r - x * x) + 0.03, h, clamp(s, 0.7, 1));
  }

  addWater(ctx, new T.CircleGeometry(r - 0.055, 72), level);
  addFish(
    ctx,
    nursery ? 16 : Math.round(clamp(r * 9, 8, 20)),
    r - 0.1,
    r - 0.1,
    nursery ? 0.32 : clamp(r * 0.42, 0.4, 0.95)
  );
  addBubbles(ctx, 22, [r * 0.4, level, r * 0.3], r * 0.34, r * 0.34);
}

function rectTank(ctx: Ctx) {
  const { a, kit, w, l, h, level } = ctx;
  const t = 0.05;
  const iw = w - 2 * t;
  const il = l - 2 * t;
  a.box(0, 0.04, 0, iw, 0.06, il, kit.tankFloor);
  for (const side of [-1, 1]) {
    a.box(0, h / 2, side * (l / 2 - t / 2), w, h, t, kit.tankShell);
    a.box(side * (w / 2 - t / 2), h / 2, 0, t, h, il, kit.tankShell);
    // Rolled rim and the two stiffening belts.
    a.box(0, h, side * (l / 2 - t / 2), w + 0.05, 0.07, 0.1, kit.offWhite);
    a.box(side * (w / 2 - t / 2), h, 0, 0.1, 0.07, l - 0.1, kit.offWhite);
    for (const k of [0.32, 0.64]) {
      a.box(0, h * k, side * (l / 2 + 0.008), w, 0.035, 0.035, kit.aluminum);
      a.box(side * (w / 2 + 0.008), h * k, 0, 0.035, 0.035, l, kit.aluminum);
    }
    a.box(0, h * 0.08, side * (l / 2 + 0.005), w, h * 0.15, 0.02, kit.teal);
    a.box(side * (w / 2 + 0.005), h * 0.08, 0, 0.02, h * 0.15, l, kit.teal);
  }
  const nx = Math.max(2, Math.round(w / 0.6));
  for (let i = 0; i <= nx; i++)
    for (const side of [-1, 1])
      a.box(
        -w / 2 + (w * i) / nx,
        h / 2,
        side * (l / 2 + 0.014),
        0.035,
        h,
        0.045,
        kit.aluminum
      );
  const nz = Math.max(2, Math.round(l / 0.6));
  for (let i = 1; i < nz; i++)
    for (const side of [-1, 1])
      a.box(
        side * (w / 2 + 0.014),
        h / 2,
        -l / 2 + (l * i) / nz,
        0.045,
        h,
        0.035,
        kit.aluminum
      );
  // Outlet screen across the downstream end.
  const sx = w / 2 - Math.min(0.35, w * 0.14);
  for (let z = -il / 2 + 0.04; z < il / 2; z += 0.07)
    a.rod([sx, 0.06, z], [sx, h * 0.97, z], 0.008, kit.steel, 6);
  a.box(sx, h * 0.97, 0, 0.05, 0.04, il, kit.steel);
  a.plate(0, h * 0.48, l / 2 + 0.042, ctx.code, clamp(w * 0.17, 0.3, 0.6));

  addWater(ctx, new T.PlaneGeometry(iw, il), level);
  addFish(
    ctx,
    Math.round(clamp(w * l * 2.4, 8, 22)),
    iw * 0.38,
    il * 0.46,
    clamp(l * 0.28, 0.35, 0.8)
  );
  addBubbles(ctx, 20, [-iw * 0.36, level, 0], iw * 0.1, il * 0.4);
}

function pumpSump(ctx: Ctx) {
  const { a, kit, h, level } = ctx;
  const r = ctx.w / 2;
  a.cyl(0, h / 2, 0, r - 0.02, r - 0.02, h, kit.sumpShell, {
    open: true,
    segments: 48,
  });
  a.cyl(0, 0.05, 0, r, r, 0.08, kit.post);
  a.cyl(0, 0.1, 0, r - 0.03, r - 0.03, 0.03, kit.tankFloor);
  for (let i = 1; i < 6; i++)
    a.ring(0, (h * i) / 6, 0, r - 0.018, 0.018, kit.enamel);
  a.ring(0, h, 0, r - 0.02, 0.035, kit.offWhite);
  // Half lid with a handle leaves the water surface visible.
  a.add(
    new T.CylinderGeometry(
      r - 0.01,
      r - 0.01,
      0.035,
      40,
      1,
      false,
      Math.PI / 2,
      Math.PI
    ),
    kit.offWhite,
    0,
    h + 0.03,
    0
  );
  a.pipe(
    [
      [-0.1, h + 0.04, -r * 0.5],
      [-0.1, h + 0.11, -r * 0.5],
      [0.1, h + 0.11, -r * 0.5],
      [0.1, h + 0.04, -r * 0.5],
    ],
    0.013,
    kit.steel
  );
  // Sight glass showing the water level.
  const gx = r * 0.72;
  const gz = Math.sqrt(r * r - gx * gx) + 0.04;
  a.rod([gx, 0.14, gz], [gx, h * 0.92, gz], 0.014, kit.offWhite);
  a.rod([gx, 0.14, gz], [gx, Math.min(level, h * 0.9), gz], 0.018, kit.blue);
  for (const y of [0.14, h * 0.92])
    a.rod([gx, y, gz], [gx * 0.93, y, gz * 0.9], 0.02, kit.steel);
  // Level switch on its stem.
  const fz = r * 0.35;
  a.rod([0.12, level - 0.2, fz], [0.12, h + 0.1, fz], 0.01, kit.steel);
  a.cyl(0.12, level, fz, 0.05, 0.05, 0.07, kit.amber, { segments: 16 });
  a.plate(0, h * 0.55, r + 0.012, ctx.code, clamp(r * 0.6, 0.24, 0.5));
  addWater(ctx, new T.CircleGeometry(r - 0.03, 48), level);
}

// ---------------------------------------------------------------- treatment

function settlingBasin(ctx: Ctx) {
  const { a, kit, h, level } = ctx;
  const r = ctx.w / 2;
  const coneTop = h * 0.46;
  const coneBottom = h * 0.12;
  const shell = { open: true, segments: 48 };
  a.cyl(
    0,
    (h + coneTop) / 2,
    0,
    r - 0.02,
    r - 0.02,
    h - coneTop,
    kit.settleShell,
    shell
  );
  a.cyl(
    0,
    (coneTop + coneBottom) / 2,
    0,
    r - 0.02,
    r * 0.16,
    coneTop - coneBottom,
    kit.settleShell,
    shell
  );
  a.ring(0, h, 0, r - 0.02, 0.038, kit.offWhite);
  a.ring(0, coneTop, 0, r - 0.015, 0.026, kit.aluminum);
  a.ring(0, (h + coneTop) / 2, 0, r - 0.015, 0.018, kit.aluminum);
  // Support frame.
  const lr = r - 0.03;
  for (let i = 0; i < 4; i++) {
    const t = Math.PI / 4 + (i * Math.PI) / 2;
    const n = t + Math.PI / 2;
    const x = Math.cos(t) * lr;
    const z = Math.sin(t) * lr;
    a.box(x, coneTop / 2, z, 0.065, coneTop + 0.06, 0.065, kit.post);
    a.box(x, 0.015, z, 0.15, 0.03, 0.15, kit.graphite);
    a.rod(
      [x, h * 0.16, z],
      [Math.cos(n) * lr, h * 0.16, Math.sin(n) * lr],
      0.02,
      kit.post
    );
  }
  // Sludge outlet with its valve.
  const oy = Math.max(0.05, coneBottom * 0.5);
  a.cyl(0, oy, 0, r * 0.16, r * 0.12, coneBottom * 0.9, kit.graphite);
  a.pipe(
    [
      [0, oy, 0],
      [0, oy, r * 0.95],
    ],
    0.04,
    kit.drainPipe
  );
  a.rod([0, oy, r * 0.7], [0, oy + 0.1, r * 0.7], 0.012, kit.steel);
  a.ring(0, oy + 0.1, r * 0.7, 0.06, 0.011, kit.amber);
  // Stilling well and V-notch launder.
  a.cyl(0, level - h * 0.06, 0, r * 0.34, r * 0.34, h * 0.34, kit.settleShell, {
    open: true,
    segments: 32,
  });
  a.ring(0, level + h * 0.11, 0, r * 0.34, 0.014, kit.aluminum);
  for (const z of [-0.05, 0.05])
    a.rod([-r + 0.03, h + 0.02, z], [r - 0.03, h + 0.02, z], 0.016, kit.steel);
  for (let i = 0; i < 36; i++) {
    const t = (i * Math.PI) / 18;
    a.box(
      Math.cos(t) * r * 0.8,
      level + 0.025,
      Math.sin(t) * r * 0.8,
      0.012,
      0.06,
      r * 0.085,
      kit.offWhite,
      new T.Euler(0, -t, 0)
    );
  }
  a.ring(0, level, 0, r * 0.8, 0.014, kit.offWhite);
  a.plate(0, h * 0.74, r + 0.012, ctx.code, clamp(r * 0.62, 0.24, 0.5));
  addWater(ctx, new T.CircleGeometry(r - 0.03, 48), level);
}

function drumFilter(ctx: Ctx) {
  const { a, kit, w, l, h, out } = ctx;
  const bodyW = w * 0.8;
  const cx = -w * 0.1;
  const wall = 0.035;
  const troughTop = h * 0.62;
  const foot = h * 0.1;
  const r = Math.min(l * 0.41, h * 0.36);
  const axisY = Math.min(h * 0.94 - r, troughTop + r * 0.12);
  const depth = l * 0.94;

  a.box(cx, foot + h * 0.05, 0, bodyW, h * 0.1, depth, kit.graphite);
  for (const x of [-1, 1])
    for (const z of [-1, 1])
      a.box(
        cx + x * bodyW * 0.43,
        foot / 2,
        z * depth * 0.4,
        0.07,
        foot,
        0.07,
        kit.post
      );
  const wallH = troughTop - foot - h * 0.1;
  const wallY = foot + h * 0.1 + wallH / 2;
  for (const s of [-1, 1]) {
    const z = (s * (depth - wall)) / 2;
    const x = cx + (s * (bodyW - wall)) / 2;
    a.box(cx, wallY, z, bodyW, wallH, wall, kit.steel);
    a.box(x, wallY, 0, wall, wallH, depth, kit.steel);
    a.box(cx, troughTop, z, bodyW + 0.02, 0.03, 0.06, kit.aluminum);
    a.box(x, troughTop, 0, 0.06, 0.03, depth, kit.aluminum);
    // Bearing blocks.
    a.box(cx + s * bodyW * 0.48, axisY, 0, 0.05, 0.14, 0.18, kit.post);
  }

  // Rotating screen.
  const drum = new Assembly(kit);
  const dl = bodyW * 0.88;
  drum.cyl(0, 0, 0, r, r, dl, kit.meshSteel, { axis: "x", segments: 48 });
  for (const k of [-0.48, -0.24, 0, 0.24, 0.48])
    drum.cyl(dl * k, 0, 0, r * 1.03, r * 1.03, 0.035, kit.aluminum, {
      axis: "x",
      segments: 48,
    });
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4;
    const y = Math.sin(t) * r * 1.01;
    const z = Math.cos(t) * r * 1.01;
    drum.rod([-dl / 2, y, z], [dl / 2, y, z], 0.009, kit.aluminum, 6);
  }
  drum.rod([-bodyW / 2, 0, 0], [bodyW / 2 + 0.05, 0, 0], 0.025, kit.steel);
  const spinner = drum.build();
  spinner.position.set(cx, axisY, 0);
  out.group.add(spinner);
  out.tick.push((t) => (spinner.rotation.x = t * 0.32));

  // Backwash header and nozzles.
  const sy = axisY + r + 0.07;
  const sz = -depth * 0.12;
  a.pipe(
    [
      [cx - bodyW * 0.46, troughTop, -depth * 0.42],
      [cx - bodyW * 0.46, sy, sz],
      [cx + bodyW * 0.46, sy, sz],
    ],
    0.019,
    kit.steel
  );
  const nozzles = Math.max(5, Math.round(bodyW / 0.14));
  const nozzleX = (i: number) =>
    cx - bodyW * 0.4 + (bodyW * 0.8 * i) / (nozzles - 1);
  for (let i = 0; i < nozzles; i++)
    a.cyl(nozzleX(i), sy - 0.035, sz, 0.017, 0.01, 0.05, kit.amber, {
      segments: 10,
    });

  // Gear motor and control box on the drive end.
  const mx = cx + bodyW / 2 + w * 0.1;
  const ms = clamp((w * 0.22) / 0.6, 0.3, 0.75);
  const shelf = axisY - 0.25 * ms;
  a.box(mx, shelf - 0.015, 0, w * 0.2, 0.03, 0.4 * ms + 0.08, kit.steel);
  a.rod([mx, shelf, 0], [cx + bodyW / 2, shelf - 0.15, 0], 0.016, kit.steel);
  a.motor(mx, axisY, 0, ms);
  const px = cx + bodyW * 0.32;
  const py = wallY + wallH * 0.08;
  a.box(px, py, depth / 2 + 0.035, 0.17, 0.2, 0.07, kit.offWhite);
  a.box(px, py + 0.04, depth / 2 + 0.072, 0.1, 0.05, 0.006, kit.screenGlow);
  a.plate(
    cx - bodyW * 0.12,
    wallY,
    depth / 2 + 0.012,
    ctx.code,
    clamp(w * 0.26, 0.22, 0.5)
  );

  const water = new T.PlaneGeometry(bodyW - wall * 2, depth - wall * 2);
  water.translate(cx, 0, 0);
  addWater(ctx, water, clamp(ctx.level, wallY, troughTop - 0.05));

  const spray = Array.from({ length: 70 }, () => [
    ctx.rand(),
    ctx.rand() - 0.5,
    ctx.rand() - 0.5,
  ]);
  addInstances(
    ctx,
    new T.SphereGeometry(1, 5, 3),
    kit.suds,
    spray.length,
    (d, i, t) => {
      const [p, x, z] = spray[i];
      const fall = (p + t * 3.2) % 1;
      d.position.set(
        nozzleX(i % nozzles) + x * 0.09 * fall,
        sy - 0.06 - 0.06 * fall,
        sz + z * 0.04 * fall
      );
      d.scale.set(0.004, 0.013, 0.004);
    }
  );
}

function biofilter(ctx: Ctx) {
  const { a, kit, h, level } = ctx;
  const r = ctx.w / 2;
  a.cyl(0, h / 2, 0, r - 0.02, r - 0.02, h, kit.bioShell, {
    open: true,
    segments: 64,
  });
  a.cyl(0, 0.04, 0, r - 0.03, r - 0.03, 0.06, kit.tankFloor);
  a.cyl(0, h * 0.84, 0, r - 0.012, r - 0.012, 0.04, kit.teal, { open: true });
  a.ring(0, h, 0, r - 0.015, 0.036, kit.aluminum);
  a.ring(0, h * 0.14, 0, r - 0.012, 0.022, kit.aluminum);
  a.ring(0, h * 0.5, 0, r - 0.014, 0.014, kit.aluminum);
  a.plate(0, h * 0.64, r + 0.012, ctx.code, clamp(r * 0.62, 0.26, 0.7));
  addWater(ctx, new T.CircleGeometry(r - 0.03, 64), level);

  // Floating K1 carriers.
  const count = Math.round(clamp(r * r * 330, 90, 420));
  const bed = Array.from({ length: count }, () => [
    ctx.rand() * Math.PI * 2,
    Math.sqrt(ctx.rand()) * (r - 0.09),
    ctx.rand() * Math.PI * 2,
  ]);
  addInstances(
    ctx,
    new T.TorusGeometry(0.027, 0.0105, 5, 9),
    kit.media,
    count,
    (d, i, t) => {
      const [t0, radius, p] = bed[i];
      const angle = t0 + t * 0.11 + 0.035 * Math.sin(t + p);
      d.position.set(
        radius * Math.cos(angle),
        level + 0.008 + 0.018 * Math.sin(p + t * 2.1),
        radius * Math.sin(angle)
      );
      d.rotation.set(t * 0.8 + p, t0, p + t * 0.15);
    },
    false
  );
  addBubbles(ctx, 40, [0, level + 0.01, 0], r * 0.86, r * 0.86);
}

function degassingTower(ctx: Ctx) {
  const { a, kit, h } = ctx;
  const r = ctx.w / 2;
  const tr = r * 0.77;
  const sump = h * 0.26;
  const top = h * 0.9;
  const smooth = { segments: 48 };
  a.cyl(0, sump / 2, 0, r - 0.01, r - 0.01, sump, kit.enamel, smooth);
  a.cyl(0, (sump + top) / 2, 0, tr, tr, top - sump, kit.enamel, smooth);
  for (const [y, radius] of [
    [0.04, r - 0.01],
    [sump, r - 0.01],
    [sump + 0.05, tr],
    [(sump + top) / 2, tr],
    [top - 0.02, tr],
  ])
    a.ring(0, y, 0, radius, 0.02, kit.steel);
  // Cowl with the extraction fan.
  const fr = tr * 0.42;
  a.cyl(0, top + h * 0.03, 0, fr * 1.05, tr, h * 0.06, kit.enamel, smooth);
  a.cyl(0, top + h * 0.08, 0, fr, fr, h * 0.07, kit.graphite);
  for (let i = -3; i <= 3; i++) {
    const x = (i * fr) / 4;
    const chord = 2 * Math.sqrt(fr * fr - x * x);
    a.box(x, top + h * 0.117, 0, 0.014, 0.01, chord, kit.steel);
  }
  // Bolted inspection hatches.
  const hr = tr * 0.3;
  const front = { axis: "z" as const, segments: 28 };
  for (const k of [0.25, 0.77]) {
    const y = sump + (top - sump) * k;
    a.cyl(0, y, tr * 0.95, hr, hr, tr * 0.16, kit.steel, front);
    a.cyl(0, y, tr * 1.035, hr * 0.7, hr * 0.7, 0.012, kit.graphite, front);
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4;
      const x = Math.cos(t) * hr * 0.85;
      const by = y + Math.sin(t) * hr * 0.85;
      a.rod(
        [x, by, tr * 1.02],
        [x, by, tr * 1.05],
        0.011,
        kit.aluminum,
        6
      );
    }
  }
  a.plate(
    0,
    sump + (top - sump) * 0.51,
    tr + 0.022,
    ctx.code,
    clamp(tr * 0.75, 0.22, 0.55)
  );
}

function uvSterilizer(ctx: Ctx) {
  const { a, kit, w, l, h } = ctx;
  const r = Math.min(l * 0.3, h * 0.26);
  const y = h - r - 0.1;
  const half = w * 0.46;
  const lying = { axis: "x" as const, segments: 36 };
  const facing = { axis: "z" as const, segments: 24 };
  a.cyl(0, y, 0, r, r, half * 2, kit.steel, lying);
  for (const k of [-0.97, -0.6, 0.6, 0.97])
    a.cyl(half * k, y, 0, r * 1.16, r * 1.16, 0.035, kit.aluminum, lying);
  for (const s of [-1, 1]) {
    // Lamp end caps glow through the sight ring.
    a.cyl(s * (half + 0.008), y, 0, r * 0.5, r * 0.5, 0.03, kit.uvGlow, lying);
    const leg = y - r * 0.8;
    a.box(s * half * 0.6, leg / 2, 0, 0.05, leg, l * 0.5, kit.post);
    a.box(s * half * 0.6, 0.015, 0, 0.13, 0.03, l * 0.8, kit.graphite);
  }
  a.cyl(0, y, r, r * 0.36, r * 0.36, 0.05, kit.graphite, facing);
  a.cyl(0, y, r + 0.025, r * 0.25, r * 0.25, 0.01, kit.uvGlow, facing);
  a.gauge(half * 0.3, y + r + 0.1, 0, 0.5);
  const box = (y - r) * 0.8;
  a.box(0, box / 2 + 0.02, l * 0.18, w * 0.34, box, 0.09, kit.offWhite);
  a.plate(
    0,
    box / 2 + 0.02,
    l * 0.18 + 0.048,
    ctx.code,
    Math.min(w * 0.28, box * 2)
  );
}

// ------------------------------------------------------------------ utility

function waterPump(ctx: Ctx) {
  const { a, kit, w, l, h } = ctx;
  const base = h * 0.14;
  a.box(0, base / 2, 0, w, base, l, kit.concrete);
  a.box(0, base + 0.012, 0, w * 0.9, 0.024, l * 0.72, kit.graphite);
  const s = clamp(
    Math.min((w * 0.56) / 0.6, (h * 0.62) / 0.5, (l * 0.8) / 0.42),
    0.3,
    1.8
  );
  const y = base + 0.024 + 0.25 * s;
  const lying = { axis: "x" as const, segments: 36 };
  a.motor(w * 0.19, y, 0, s);
  const px = -w * 0.28;
  const cr = 0.26 * s;
  a.cyl(px, y, 0, cr, cr, 0.17 * s, kit.teal, lying);
  a.ring(px, y, 0, cr, 0.022 * s, kit.teal, "x");
  a.cyl(px, (base + y) / 2, 0, cr * 0.4, cr * 0.75, y - base, kit.teal);
  a.rod([px, y, 0], [w * 0.05, y, 0], 0.05 * s, kit.steel);
  // Discharge flange and suction eye.
  const top = Math.min(h, y + cr + 0.12 * s);
  a.cyl(px, (y + top) / 2, 0, 0.1 * s, 0.1 * s, top - y, kit.teal);
  a.cyl(px, top, 0, 0.15 * s, 0.15 * s, 0.035 * s, kit.steel);
  a.cyl(px - 0.12 * s, y, 0, 0.12 * s, 0.12 * s, 0.1 * s, kit.steel, lying);
  a.plate(
    w * 0.18,
    base * 0.5,
    l / 2 + 0.006,
    ctx.code,
    Math.min(w * 0.3, base * 2.4)
  );
}

function aerator(ctx: Ctx) {
  const { a, kit, w, l, h } = ctx;
  const base = h * 0.12;
  const lying = { axis: "x" as const, segments: 32 };
  // Skid with anti-vibration feet.
  for (const z of [-1, 1])
    a.box(0, base * 0.65, z * l * 0.4, w, base * 0.7, 0.06, kit.post);
  for (const x of [-0.42, 0, 0.42])
    a.box(x * w, base * 0.65, 0, 0.06, base * 0.7, l * 0.8, kit.post);
  for (const x of [-0.42, 0.42])
    for (const z of [-0.4, 0.4])
      a.cyl(x * w, base * 0.15, z * l, 0.035, 0.04, base * 0.3, kit.graphite, {
        segments: 14,
      });
  const s = clamp(
    Math.min((w * 0.5) / 0.6, (h * 0.5) / 0.5, (l * 0.6) / 0.42),
    0.3,
    1.8
  );
  a.motor(w * 0.22, base + 0.25 * s, l * 0.14, s);
  // Two-lobe Roots blower casing with its belt guard.
  const bx = -w * 0.24;
  const bz = l * 0.12;
  const br = h * 0.15;
  const mid = base + br * 1.6;
  for (const dy of [0, br * 1.25])
    a.cyl(bx, base + br + dy, bz, br, br, w * 0.3, kit.teal, lying);
  a.box(bx, mid, bz, w * 0.3, br * 1.3, br * 1.9, kit.teal);
  for (const dx of [-0.16, 0.16])
    a.box(bx + w * dx, mid, bz, 0.025, br * 3.2, br * 2.25, kit.steel);
  a.box(-w * 0.02, base + br * 1.4, bz, w * 0.09, br * 2.8, br * 2, kit.amber);
  // Intake silencer and delivery manifold.
  const sy = h * 0.84;
  const sz = -l * 0.1;
  a.rod([bx, base + br * 2, l * 0.04], [bx, sy, sz], 0.045, kit.steel, 18);
  a.cyl(-w * 0.05, sy, sz, h * 0.13, h * 0.13, w * 0.62, kit.enamel, lying);
  for (const k of [-0.33, 0.23])
    a.ring(w * k, sy, sz, h * 0.132, 0.011, kit.steel, "x");
  a.cyl(w * 0.3, sy, sz, h * 0.1, h * 0.1, 0.09, kit.graphite, lying);
  a.pipe(
    [
      [bx, base + br, 0],
      [bx, base + br, -l * 0.36],
      [w * 0.36, base + br, -l * 0.36],
    ],
    0.038,
    kit.airPipe
  );
  a.plate(
    -w * 0.24,
    base * 0.65,
    l * 0.4 + 0.036,
    ctx.code,
    Math.min(w * 0.26, base * 2)
  );
}

function oxygenCone(ctx: Ctx) {
  const { a, kit, h } = ctx;
  const r = ctx.w / 2;
  const base = h * 0.3;
  const neck = h * 0.92;
  const smooth = { segments: 48 };
  const rr = r - 0.02;
  a.cyl(0, base / 2, 0, rr, rr, base, kit.teal, smooth);
  a.cyl(0, (base + neck) / 2, 0, r * 0.22, rr, neck - base, kit.teal, smooth);
  for (const [y, radius] of [
    [0.04, rr],
    [base, rr],
    [base + (neck - base) * 0.5, r * 0.61],
  ])
    a.ring(0, y, 0, radius, 0.018, kit.aluminum);
  a.cyl(0, neck, 0, r * 0.36, r * 0.36, 0.035, kit.steel);
  a.cyl(0, (neck + h) / 2, 0, r * 0.2, r * 0.2, h - neck, kit.steel);
  a.gauge(0, h + 0.1, 0, 0.6);
  // Oxygen feed line with a needle valve.
  const ox = -r * 0.98;
  const oz = r * 0.3;
  a.pipe(
    [
      [ox, 0.03, oz],
      [ox, h * 0.8, oz],
      [-r * 0.1, h * 0.8, oz],
      [-r * 0.1, h * 0.8, 0],
    ],
    0.014,
    kit.aluminum
  );
  a.rod([ox, h * 0.5, oz], [ox, h * 0.5, oz + 0.05], 0.009, kit.steel);
  a.ring(ox, h * 0.5, oz + 0.05, 0.04, 0.009, kit.amber, "z");
  a.plate(0, base * 0.55, r + 0.002, ctx.code, clamp(r * 0.85, 0.2, 0.5));
}

// ----------------------------------------------------------------- assembly

const BUILDERS: Record<EquipmentType, (ctx: Ctx) => void> = {
  round_tank: (ctx) => roundTank(ctx, false),
  nursery_tank: (ctx) => roundTank(ctx, true),
  rect_tank: rectTank,
  pump_sump: pumpSump,
  settling_basin: settlingBasin,
  drum_filter: drumFilter,
  biofilter,
  degassing_tower: degassingTower,
  uv_sterilizer: uvSterilizer,
  water_pump: waterPump,
  aerator,
  oxygen_cone: oxygenCone,
};

/** Everything that changes the shape; moving or turning does not rebuild. */
export const equipmentSignature = (eq: RasEquipment, code: string) =>
  [
    eq.type,
    eq.width,
    eq.length,
    eq.height,
    eq.waterLevel,
    eq.elevation,
    code,
  ].join("|");

export function buildEquipment(
  kit: RasKit,
  eq: RasEquipment,
  code: string
): EquipmentModel {
  const { round, w, l, h, elevation } = equipmentSize(eq);
  const a = new Assembly(kit);
  const out: EquipmentModel = {
    group: new T.Group(),
    water: [],
    decor: new Set(),
    tick: [],
  };
  let seed = 7;
  for (const ch of eq.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  BUILDERS[eq.type]({
    a,
    kit,
    w,
    l,
    h,
    level: clamp(eq.waterLevel, 0.1, h * 0.94),
    code,
    rand: createRandom(seed),
    out,
  });
  out.group.add(a.build());
  out.group.position.y = elevation;

  const root = new T.Group();
  root.add(out.group);

  // Concrete plinth under raised equipment.
  if (elevation > 0.01) {
    const plinth = new Assembly(kit);
    const y = elevation / 2;
    if (round)
      plinth.cyl(0, y, 0, w / 2 + 0.06, w / 2 + 0.08, elevation, kit.concrete, {
        segments: 56,
      });
    else plinth.box(0, y, 0, w + 0.12, elevation, l + 0.12, kit.concrete);
    root.add(plinth.build());
  }

  const contact = new T.Mesh(
    new T.PlaneGeometry(w * 1.34 + 0.2, l * 1.34 + 0.2),
    kit.contactShadow
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.011;
  root.add(contact);

  return { ...out, group: root };
}
