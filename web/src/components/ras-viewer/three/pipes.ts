/**
 * [3D Scene] Module định tuyến và dựng ống dẫn 3D vuông góc
 * Mục đích: Tính toán đường đi ống theo trục trực giao nối giữa các cổng thiết bị và tạo mesh ống theo từng loại (trọng lực, áp lực, khí, xả).
 */

import * as T from "three";
import { EquipmentType, PipeType, RasEquipment, RasPipe } from "@/types/ras";
import { Assembly, RasKit, Vec3 } from "./kit";
import { equipmentSize } from "./equipmentModels";

/** Equipment placed in world space (floor centred on the origin). */
export interface Placed {
  eq: RasEquipment;
  x: number;
  z: number;
}

export interface PipeRoute {
  pipe: RasPipe;
  points: Vec3[];
  radius: number;
  signature: string;
}

interface Port {
  /** Height as a fraction of the equipment height. */
  y: number;
  /** How far from the centre the pipe ends, as a fraction of the wall. */
  reach?: number;
  /** "rim": drops in over the edge. "top": leaves upwards from the anchor. */
  mode?: "rim" | "top";
  /** Fixed nozzle position, as a fraction of width and length. */
  anchor?: [number, number];
}

const TANK = { out: { y: 0.09 }, in: { y: 1, mode: "rim" } } as const;

const PORTS: Record<EquipmentType, { in: Port; out: Port }> = {
  round_tank: TANK,
  rect_tank: TANK,
  nursery_tank: TANK,
  pump_sump: { in: { y: 0.82 }, out: { y: 0.17 } },
  settling_basin: { in: { y: 0.64 }, out: { y: 0.82 } },
  drum_filter: { in: { y: 0.44, reach: 0.9 }, out: { y: 0.3, reach: 0.9 } },
  biofilter: { in: { y: 0.74 }, out: { y: 0.36 } },
  degassing_tower: { in: { y: 0.83, reach: 0.74 }, out: { y: 0.12 } },
  uv_sterilizer: { in: { y: 0.6, reach: 0.4 }, out: { y: 0.6, reach: 0.4 } },
  water_pump: {
    in: { y: 0.44, anchor: [-0.28, 0] },
    out: { y: 0.6, anchor: [-0.28, 0], mode: "top" },
  },
  aerator: {
    in: { y: 0.27, anchor: [0.34, -0.36] },
    out: { y: 0.27, anchor: [0.34, -0.36] },
  },
  oxygen_cone: { in: { y: 0.2 }, out: { y: 0.1 } },
};

/** Run height per service, so different services can cross each other. */
const LANE: Record<PipeType, number> = {
  air: 0.05,
  drain: 0.1,
  gravity: 0.15,
  pressure: 0.36,
};

type Side = readonly [number, number];
const SIDES: readonly Side[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];
type P2 = [number, number];
interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const toLocal = (eq: RasEquipment, x: number, z: number): P2 => {
  const t = (-eq.rotation * Math.PI) / 180;
  return [
    x * Math.cos(t) - z * Math.sin(t),
    x * Math.sin(t) + z * Math.cos(t),
  ];
};

const toWorld = (eq: RasEquipment, x: number, z: number): P2 => {
  const t = (-eq.rotation * Math.PI) / 180;
  return [
    x * Math.cos(t) + z * Math.sin(t),
    -x * Math.sin(t) + z * Math.cos(t),
  ];
};

/** Distance from the centre line to the wall, `offset` metres off centre. */
function wallDistance(eq: RasEquipment, side: Side, offset: number) {
  const { round, w, l } = equipmentSize(eq);
  if (round) return Math.sqrt(Math.max(0.01, (w / 2) ** 2 - offset * offset));
  const [dx, dz] = toLocal(eq, side[0], side[1]);
  const [px, pz] = toLocal(eq, -side[1] * offset, side[0] * offset);
  const exit = (d: number, p: number, half: number) =>
    Math.abs(d) < 1e-6 ? Infinity : (Math.sign(d) * half - p) / d;
  return Math.max(0.05, Math.min(exit(dx, px, w / 2), exit(dz, pz, l / 2)));
}

function footprint({ eq, x, z }: Placed): Box {
  const { round, w, l } = equipmentSize(eq);
  const t = (eq.rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(t));
  const s = Math.abs(Math.sin(t));
  const hx = round ? w / 2 : (w * c + l * s) / 2;
  const hz = round ? w / 2 : (w * s + l * c) / 2;
  return { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz };
}

/** Points from inside the equipment out to the lane beside it. */
function connection(
  placed: Placed,
  port: Port,
  side: Side,
  slot: number,
  radius: number,
  lane: number
): { points: Vec3[]; stub: P2 } {
  const { eq, x, z } = placed;
  const { w, l, h, elevation } = equipmentSize(eq);
  const lateral: P2 = [-side[1], side[0]];
  const anchor = port.anchor
    ? toWorld(eq, port.anchor[0] * w, port.anchor[1] * l)
    : null;
  const offset = anchor
    ? anchor[0] * lateral[0] + anchor[1] * lateral[1]
    : slot;
  const wall = wallDistance(eq, side, offset);
  const box = footprint(placed);
  const edge = side[0] ? (box.x1 - box.x0) / 2 : (box.z1 - box.z0) / 2;
  const at = (distance: number, y: number): Vec3 => [
    x + side[0] * distance + lateral[0] * offset,
    y,
    z + side[1] * distance + lateral[1] * offset,
  ];
  const out = Math.max(wall, edge) + 0.17 + radius;
  const points: Vec3[] = [];
  if (port.mode === "rim") {
    const over = elevation + h + 0.1 + radius;
    const inside = Math.max(0.05, wall - 0.22 - radius);
    const level = Math.min(eq.waterLevel, h * 0.94);
    points.push(
      at(inside, elevation + Math.max(0.15, level - 0.06)),
      at(inside, over),
      at(out, over)
    );
  } else {
    const start = anchor
      ? anchor[0] * side[0] + anchor[1] * side[1]
      : wall * (port.reach ?? 1) - 0.05;
    points.push(at(start, elevation + h * port.y));
    if (port.mode === "top")
      points.push(
        at(start, elevation + h + radius),
        at(out, elevation + h + radius)
      );
    else points.push(at(out, elevation + h * port.y));
  }
  const last = at(out, lane);
  points.push(last);
  return { points, stub: [last[0], last[2]] };
}

/** Every simple L, Z and detour shape between two points on the floor. */
function* connectors(a: P2, b: P2): Generator<P2[]> {
  yield [a, [b[0], a[1]], b];
  yield [a, [a[0], b[1]], b];
  for (const axis of [0, 1] as const) {
    const lo = Math.min(a[axis], b[axis]);
    const hi = Math.max(a[axis], b[axis]);
    const mid = (lo + hi) / 2;
    for (const m of [
      mid,
      mid - 0.35,
      mid + 0.35,
      mid - 1,
      mid + 1,
      lo - 0.5,
      hi + 0.5,
      lo - 1.4,
      hi + 1.4,
    ])
      yield axis === 0
        ? [a, [m, a[1]], [m, b[1]], b]
        : [a, [a[0], m], [b[0], m], b];
  }
}

interface Run {
  a: P2;
  b: P2;
  lane: number;
  radius: number;
}

const overlap = (a0: number, a1: number, b0: number, b1: number) =>
  Math.min(Math.max(a0, a1), Math.max(b0, b1)) -
  Math.max(Math.min(a0, a1), Math.min(b0, b1));

function cost(
  path: P2[],
  radius: number,
  lane: number,
  obstacles: Box[],
  runs: Run[],
  halfFloor: P2
) {
  let total = 0;
  const pad = radius + 0.06;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const length = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    if (length < 1e-3) continue;
    total += length + 0.3;
    for (const o of obstacles) {
      const ox = overlap(a[0], b[0], o.x0 - pad, o.x1 + pad);
      const oz = overlap(a[1], b[1], o.z0 - pad, o.z1 + pad);
      if (ox >= 0 && oz >= 0) total += 5 + 3 * Math.max(0, Math.min(ox + oz, length));
    }
    for (const run of runs) {
      const gap = radius + run.radius + 0.05;
      if (Math.abs(lane - run.lane) > gap) continue;
      const ox = overlap(a[0], b[0], run.a[0], run.b[0]);
      const oz = overlap(a[1], b[1], run.a[1], run.b[1]);
      if (ox < -gap || oz < -gap) continue;
      total += 1.2 + 3 * Math.max(0, ox, oz);
    }
    if (Math.abs(b[0]) > halfFloor[0] || Math.abs(b[1]) > halfFloor[1])
      total += 2;
  }
  return total;
}

interface Plan {
  pipe: RasPipe;
  from: Placed;
  to: Placed;
  radius: number;
  lane: number;
  sides: [Side, Side];
  slots: [number, number];
}

/** A fixed nozzle should not be reached through the machine behind it. */
function anchorPenalty(eq: RasEquipment, port: Port, side: Side) {
  if (!port.anchor) return 0;
  const { w, l } = equipmentSize(eq);
  const [x, z] = toWorld(eq, port.anchor[0] * w, port.anchor[1] * l);
  return x * side[0] + z * side[1] < -0.01 ? 4 : 0;
}

export function routePipes(
  pipes: RasPipe[],
  placed: Map<string, Placed>,
  floor: { w: number; l: number }
): PipeRoute[] {
  const obstacles = [...placed.values()].map(footprint);
  const halfFloor: P2 = [floor.w / 2, floor.l / 2];
  const plans: Plan[] = [];
  const drafts: Run[] = [];
  const busy = new Map<string, number>();
  const faceKey = (eq: RasEquipment, side: Side) =>
    `${eq.id}|${side[0]}|${side[1]}`;

  // Pass 1: pick which face of each machine every pipe uses.
  for (const pipe of pipes) {
    const from = placed.get(pipe.fromId);
    const to = placed.get(pipe.toId);
    if (!from || !to || from === to) continue;
    const radius = Math.max(0.018, pipe.diameterMm / 2000);
    const lane = Math.max(LANE[pipe.type], radius + 0.02);
    const outPort = PORTS[from.eq.type].out;
    const inPort = PORTS[to.eq.type].in;
    let best = Infinity;
    let sides: [Side, Side] = [SIDES[0], SIDES[0]];
    let draft: P2[] = [];
    const starts = SIDES.map(
      (s) => connection(from, outPort, s, 0, radius, lane).stub
    );
    const ends = SIDES.map(
      (s) => connection(to, inPort, s, 0, radius, lane).stub
    );
    SIDES.forEach((sa, i) =>
      SIDES.forEach((sb, j) => {
        const base =
          anchorPenalty(from.eq, outPort, sa) +
          anchorPenalty(to.eq, inPort, sb) +
          // Prefer a free face over sharing one.
          0.9 * (busy.get(faceKey(from.eq, sa)) ?? 0) +
          0.9 * (busy.get(faceKey(to.eq, sb)) ?? 0);
        for (const path of connectors(starts[i], ends[j])) {
          const c =
            base + cost(path, radius, lane, obstacles, drafts, halfFloor);
          if (c < best - 1e-6) {
            best = c;
            sides = [sa, sb];
            draft = path;
          }
        }
      })
    );
    for (const key of [faceKey(from.eq, sides[0]), faceKey(to.eq, sides[1])])
      busy.set(key, (busy.get(key) ?? 0) + 1);
    for (let i = 1; i < draft.length; i++)
      drafts.push({ a: draft[i - 1], b: draft[i], lane, radius });
    plans.push({ pipe, from, to, radius, lane, sides, slots: [0, 0] });
  }

  // Pass 2: spread pipes that share a face, ordered to avoid crossings.
  const faces = new Map<
    string,
    Array<{ plan: Plan; end: 0 | 1; order: number; size: number }>
  >();
  for (const plan of plans) {
    for (const end of [0, 1] as const) {
      const here = end === 0 ? plan.from : plan.to;
      const other = end === 0 ? plan.to : plan.from;
      const side = plan.sides[end];
      const key = faceKey(here.eq, side);
      const { w, l } = equipmentSize(here.eq);
      const list = faces.get(key) ?? [];
      list.push({
        plan,
        end,
        order: (other.x - here.x) * -side[1] + (other.z - here.z) * side[0],
        size: Math.min(w, l),
      });
      faces.set(key, list);
    }
  }
  for (const list of faces.values()) {
    list.sort((a, b) => a.order - b.order);
    const step = Math.min(0.34, (list[0].size * 0.6) / Math.max(1, list.length - 1));
    list.forEach((item, i) => {
      item.plan.slots[item.end] = (i - (list.length - 1) / 2) * step;
    });
  }

  // Pass 3: final runs, avoiding equipment and pipes already laid.
  const runs: Run[] = [];
  return plans.map((plan) => {
    const { pipe, from, to, radius, lane, sides, slots } = plan;
    const a = connection(from, PORTS[from.eq.type].out, sides[0], slots[0], radius, lane);
    const b = connection(to, PORTS[to.eq.type].in, sides[1], slots[1], radius, lane);
    let best = Infinity;
    let middle: P2[] = [a.stub, b.stub];
    for (const path of connectors(a.stub, b.stub)) {
      const c = cost(path, radius, lane, obstacles, runs, halfFloor);
      if (c < best - 1e-6) {
        best = c;
        middle = path;
      }
    }
    for (let i = 1; i < middle.length; i++)
      runs.push({ a: middle[i - 1], b: middle[i], lane, radius });
    const points: Vec3[] = [
      ...a.points,
      ...middle.slice(1, -1).map(([x, z]): Vec3 => [x, lane, z]),
      ...b.points.slice().reverse(),
    ];
    return {
      pipe,
      points,
      radius,
      signature: [
        pipe.type,
        pipe.diameterMm,
        pipe.hasValve,
        pipe.valveOpen,
        ...points.map((p) => p.map((v) => v.toFixed(2)).join(",")),
      ].join("|"),
    };
  });
}

export interface PipeModel {
  signature: string;
  group: T.Group;
  flow: T.InstancedMesh | null;
  tick: (time: number) => void;
}

export function buildPipe(kit: RasKit, route: PipeRoute): PipeModel {
  const { pipe, points, radius, signature } = route;
  const a = new Assembly(kit);
  const material = {
    gravity: kit.pvc,
    pressure: kit.pressurePipe,
    air: kit.airPipe,
    drain: kit.drainPipe,
  }[pipe.type];
  const path = a.pipe(points, radius, material);

  // Longest level stretch carries the valve and the pipe saddles.
  let longest = 0;
  let spot: { mid: T.Vector3; dir: T.Vector3 } | null = null;
  for (let i = 1; i < points.length; i++) {
    const p = new T.Vector3(...points[i - 1]);
    const d = new T.Vector3(...points[i]).sub(p);
    const length = d.length();
    if (length < 1e-3 || Math.abs(d.y) > 1e-3) continue;
    const dir = d.clone().normalize();
    if (length > longest) {
      longest = length;
      spot = { mid: p.clone().addScaledVector(d, 0.5), dir };
    }
    if (pipe.type === "pressure" && p.y < 0.6 && length > 0.5) {
      const n = Math.max(1, Math.floor(length / 1.4));
      for (let k = 0; k < n; k++) {
        const c = p.clone().addScaledVector(d, (k + 0.28) / n);
        const top = p.y - radius;
        a.box(c.x, top / 2, c.z, 0.05, top, 0.05, kit.post);
        a.box(c.x, 0.012, c.z, 0.13, 0.024, 0.13, kit.graphite);
        a.box(c.x, top, c.z, radius * 2.4, 0.03, radius * 2.4, kit.post);
      }
    }
  }
  if (pipe.hasValve && spot && longest > radius * 5) {
    const { mid, dir } = spot;
    const r = Math.max(radius, 0.026);
    const end = (k: number) =>
      mid.clone().addScaledVector(dir, r * k).toArray();
    a.rod(end(-1.7), end(1.7), r * 1.45, kit.graphite, 20);
    for (const s of [-1, 1])
      a.rod(end(s * 1.7), end(s * 2.2), r * 1.75, kit.steel, 20);
    const top = mid.y + r * 3.4;
    a.rod([mid.x, mid.y, mid.z], [mid.x, top, mid.z], r * 0.3, kit.steel);
    const wheel = pipe.valveOpen ? kit.amber : kit.closed;
    a.ring(mid.x, top, mid.z, r * 1.7, r * 0.26, wheel);
    a.box(mid.x, top, mid.z, r * 3.3, r * 0.2, r * 0.3, wheel);
    a.box(mid.x, top, mid.z, r * 0.3, r * 0.2, r * 3.3, wheel);
  }
  const group = a.build();

  // Chevron collars travelling along the pipe show the flow direction.
  let flow: T.InstancedMesh | null = null;
  let tick: PipeModel["tick"] = () => {};
  const length = path.getLength();
  if (length > 0.2 && (!pipe.hasValve || pipe.valveOpen)) {
    const count = Math.max(2, Math.round(length / 0.75));
    const mesh = new T.InstancedMesh(
      new T.CylinderGeometry(radius * 1.02, radius * 1.5, radius * 1.5, 16),
      kit.flow,
      count
    );
    mesh.frustumCulled = false;
    const dummy = new T.Object3D();
    const up = new T.Vector3(0, 1, 0);
    tick = (time) => {
      if (!mesh.visible) return;
      for (let i = 0; i < count; i++) {
        const u = (i / count + (time * 0.45) / length) % 1;
        path.getPoint(u, dummy.position);
        dummy.quaternion.setFromUnitVectors(up, path.getTangent(u));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    tick(0);
    group.add(mesh);
    flow = mesh;
  }
  return { signature, group, flow, tick };
}
