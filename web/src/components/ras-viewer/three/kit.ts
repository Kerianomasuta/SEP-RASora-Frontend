/**
 * [3D Scene] Thư viện vật liệu, texture và hàm dựng hình 3D dùng chung
 * Mục đích: Cung cấp vật liệu PBR (đồng bộ phong cách từ tools/ras-film/scene.mjs), bộ sinh số ngẫu nhiên cố định, tiện ích gộp geometry và giải phóng tài nguyên WebGL (đơn vị mét, trục Y hướng lên).
 */

import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Vec3 = [number, number, number];

/** Small deterministic generator, so a model looks the same on every rebuild. */
export function createRandom(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function paintTexture(
  w: number,
  h: number,
  paint: (ctx: CanvasRenderingContext2D) => void
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) paint(ctx);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const WATER_VERTEX = `varying vec3 pos;
void main(){
  vec4 p = modelMatrix * vec4(position, 1.);
  pos = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`;

const WATER_FRAGMENT = `varying vec3 pos;
uniform float time;
void main(){
  vec2 p = pos.xz * 1.6; float t = time;
  float a = sin(p.x*12.+p.y*7.+t*2.+1.1*sin(p.y*4.-t))*.065+sin(p.y*28.+p.x*5.-t*2.5)*.026;
  float b = sin(p.y*14.-p.x*4.-t*2.+sin(p.x*4.+t*.7))*.061+sin(p.x*31.+t*2.)*.024;
  vec3 n = normalize(vec3(a,1.,b));
  vec3 v = normalize(cameraPosition-pos);
  vec3 ref = reflect(-v,n);
  float fres = pow(1.-max(0.,dot(n,v)),2.);
  float windows = smoothstep(.65,.94,sin(ref.x*18.+ref.z*3.))*smoothstep(.05,.6,ref.y);
  vec3 base = mix(vec3(.012,.125,.13),vec3(.075,.30,.29),.35+.16*sin(p.x*3.+p.y*2.+t*.6));
  vec3 col = base+vec3(.54,.63,.61)*windows*(.13+.65*fres)+vec3(.28)*fres;
  gl_FragColor = vec4(col,.5+.4*fres);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Owns every GPU resource that is shared between equipment models. */
export class RasKit {
  private readonly owned = new Set<{ dispose(): void }>();
  private readonly plates = new Map<string, T.MeshBasicMaterial>();

  readonly steel = this.mat(0xaebbc0, 0.84, 0.29);
  readonly aluminum = this.mat(0xd4dadd, 0.72, 0.33);
  readonly pvc = this.mat(0x455861, 0.15, 0.36);
  readonly pressurePipe = this.mat(0x1f6688, 0.15, 0.34);
  readonly airPipe = this.mat(0xc3cdd0, 0.6, 0.35);
  readonly drainPipe = this.mat(0x7a6448, 0.1, 0.5);
  readonly graphite = this.mat(0x25363b, 0.26);
  readonly teal = this.mat(0x0e6169, 0.12, 0.32);
  readonly enamel = this.mat(0x9ab8af, 0.18, 0.39);
  readonly amber = this.mat(0xe7aa38, 0.18, 0.38);
  readonly closed = this.mat(0xc2412f, 0.18, 0.38);
  readonly blue = this.mat(0x226184, 0.34);
  readonly offWhite = this.mat(0xe0e6df);
  readonly post = this.mat(0x586e70, 0.48);
  readonly seam = this.mat(0x93a39f, 0, 0.9);
  readonly media = this.mat(0xd4d5bb);
  readonly fishSkin = this.mat(0x425d5c, 0.18, 0.43);
  readonly tankShell = this.mat(0x639797, 0.2, 0.4, true);
  readonly nurseryShell = this.mat(0x7fb3b8, 0.16, 0.42, true);
  readonly bioShell = this.mat(0x347981, 0.18, 0.39, true);
  readonly settleShell = this.mat(0x4f8a86, 0.18, 0.4, true);
  readonly sumpShell = this.mat(0x9ab8af, 0.1, 0.46, true);
  readonly tankFloor = this.mat(0x2d6a6c, 0.1, 0.5);
  readonly concrete: T.MeshStandardMaterial;
  readonly meshSteel: T.MeshStandardMaterial;
  readonly dial: T.MeshBasicMaterial;
  readonly contactShadow: T.MeshBasicMaterial;
  readonly uvGlow = this.own(new T.MeshBasicMaterial({ color: 0x9b7bff }));
  readonly screenGlow = this.own(new T.MeshBasicMaterial({ color: 0x4fd1b8 }));
  readonly flow = this.own(new T.MeshBasicMaterial({ color: 0x8ff0dc }));
  readonly suds = this.own(
    new T.MeshBasicMaterial({
      color: 0xd8f1ea,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    })
  );
  readonly clock = { value: 0 };
  readonly water = this.own(
    new T.ShaderMaterial({
      uniforms: { time: this.clock },
      transparent: true,
      depthWrite: false,
      vertexShader: WATER_VERTEX,
      fragmentShader: WATER_FRAGMENT,
    })
  );

  constructor() {
    const rand = createRandom(335);

    const concreteMap = this.own(
      paintTexture(256, 256, (c) => {
        const pixels = c.createImageData(256, 256);
        for (let i = 0; i < pixels.data.length; i += 4) {
          const n = 214 + rand() * 22;
          pixels.data.set([n, n + 1, n, 255], i);
        }
        c.putImageData(pixels, 0, 0);
      })
    );
    concreteMap.wrapS = concreteMap.wrapT = T.RepeatWrapping;
    concreteMap.repeat.set(6, 4);
    this.concrete = this.mat(0xc3cdc8, 0, 0.88);
    this.concrete.map = concreteMap;

    const meshMap = this.own(
      paintTexture(64, 64, (c) => {
        c.fillStyle = "#637477";
        c.fillRect(0, 0, 64, 64);
        c.fillStyle = "#d6dfda";
        for (let i = 0; i < 64; i += 4) {
          c.fillRect(i, 0, 1, 64);
          c.fillRect(0, i, 64, 1);
        }
      })
    );
    meshMap.wrapS = meshMap.wrapT = T.RepeatWrapping;
    meshMap.repeat.set(8, 2.4);
    this.meshSteel = this.mat(0xc5cdce, 0.59, 0.37);
    this.meshSteel.map = meshMap;

    const dialMap = this.own(
      paintTexture(128, 128, (c) => {
        c.fillStyle = "#f4f0dc";
        c.fillRect(0, 0, 128, 128);
        c.translate(64, 64);
        for (let i = 0; i <= 16; i++) {
          const a = ((135 + i * 16.8) * Math.PI) / 180;
          c.strokeStyle = i > 13 ? "#b55a45" : "#26353a";
          c.lineWidth = i % 4 === 0 ? 4 : 2;
          c.beginPath();
          c.moveTo(Math.cos(a) * 52, Math.sin(a) * 52);
          c.lineTo(Math.cos(a) * 41, Math.sin(a) * 41);
          c.stroke();
        }
        c.strokeStyle = "#192e32";
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(4, 6);
        c.lineTo(-24, -29);
        c.stroke();
      })
    );
    this.dial = this.own(new T.MeshBasicMaterial({ map: dialMap }));

    const contactMap = this.own(
      paintTexture(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 10, 64, 64, 64);
        g.addColorStop(0, "rgba(17,30,30,.6)");
        g.addColorStop(0.65, "rgba(17,30,30,.36)");
        g.addColorStop(1, "rgba(17,30,30,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      })
    );
    this.contactShadow = this.own(
      new T.MeshBasicMaterial({
        map: contactMap,
        transparent: true,
        depthWrite: false,
      })
    );
  }

  private own<R extends { dispose(): void }>(resource: R): R {
    this.owned.add(resource);
    return resource;
  }

  private mat(
    color: number,
    metalness = 0,
    roughness = 0.5,
    doubleSided = false
  ) {
    return this.own(
      new T.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        side: doubleSided ? T.DoubleSide : T.FrontSide,
      })
    );
  }

  /** Engraved equipment tag such as "BF-01". */
  plate(code: string) {
    const cached = this.plates.get(code);
    if (cached) return cached;
    const map = this.own(
      paintTexture(256, 96, (c) => {
        c.fillStyle = "#214449";
        c.fillRect(0, 0, 256, 96);
        c.fillStyle = "#ddf1ea";
        c.font = "600 50px Arial";
        c.textAlign = "center";
        c.fillText(code, 130, 66);
        c.fillStyle = "#82c5b6";
        c.fillRect(0, 0, 9, 96);
      })
    );
    const material = this.own(new T.MeshBasicMaterial({ map }));
    this.plates.set(code, material);
    return material;
  }

  dispose() {
    this.owned.forEach((resource) => resource.dispose());
    this.owned.clear();
    this.plates.clear();
  }
}

/**
 * Collects primitives and bakes them into one mesh per material, which keeps
 * a detailed machine down to a handful of draw calls.
 */
export class Assembly {
  private readonly parts = new Map<T.Material, T.BufferGeometry[]>();
  private transform = new T.Matrix4();

  constructor(readonly kit: RasKit) {}

  /** Runs `draw` with its origin moved and scaled. */
  at([x, y, z]: Vec3, scale: number, draw: () => void) {
    const previous = this.transform;
    this.transform = previous
      .clone()
      .multiply(
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          new T.Quaternion(),
          new T.Vector3(scale, scale, scale)
        )
      );
    draw();
    this.transform = previous;
  }

  add(
    geometry: T.BufferGeometry,
    material: T.Material,
    x = 0,
    y = 0,
    z = 0,
    rotation?: T.Euler | T.Quaternion
  ) {
    const q =
      rotation instanceof T.Quaternion
        ? rotation
        : new T.Quaternion().setFromEuler(rotation ?? new T.Euler());
    geometry.applyMatrix4(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        q,
        new T.Vector3(1, 1, 1)
      )
    );
    geometry.applyMatrix4(this.transform);
    const list = this.parts.get(material);
    if (list) list.push(geometry);
    else this.parts.set(material, [geometry]);
  }

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
    rotation?: T.Euler
  ) {
    this.add(new T.BoxGeometry(w, h, d), m, x, y, z, rotation);
  }

  cyl(
    x: number,
    y: number,
    z: number,
    rTop: number,
    rBottom: number,
    h: number,
    m: T.Material,
    {
      open = false,
      axis = "y",
      segments = 40,
    }: { open?: boolean; axis?: "x" | "y" | "z"; segments?: number } = {}
  ) {
    const rotation =
      axis === "x"
        ? new T.Euler(0, 0, Math.PI / 2)
        : axis === "z"
          ? new T.Euler(Math.PI / 2, 0, 0)
          : undefined;
    this.add(
      new T.CylinderGeometry(rTop, rBottom, h, segments, 1, open),
      m,
      x,
      y,
      z,
      rotation
    );
  }

  rod(a: Vec3, b: Vec3, r: number, m: T.Material, segments = 10) {
    const start = new T.Vector3(...a);
    const delta = new T.Vector3(...b).sub(start);
    const length = delta.length();
    if (length < 1e-4) return;
    const mid = start.addScaledVector(delta, 0.5);
    this.add(
      new T.CylinderGeometry(r, r, length, segments),
      m,
      mid.x,
      mid.y,
      mid.z,
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        delta.normalize()
      )
    );
  }

  ring(
    x: number,
    y: number,
    z: number,
    r: number,
    thickness: number,
    m: T.Material,
    axis: "x" | "y" | "z" = "y"
  ) {
    const rotation =
      axis === "y"
        ? new T.Euler(Math.PI / 2, 0, 0)
        : axis === "x"
          ? new T.Euler(0, Math.PI / 2, 0)
          : undefined;
    this.add(new T.TorusGeometry(r, thickness, 8, 56), m, x, y, z, rotation);
  }

  /** Pipe run with rounded elbows and socket collars. Returns its centreline. */
  pipe(points: Vec3[], r: number, m: T.Material) {
    const v = simplify(points.map((p) => new T.Vector3(...p)));
    const path = new T.CurvePath<T.Vector3>();
    if (v.length < 2) return path;
    const straight = (a: T.Vector3, b: T.Vector3) => {
      if (a.distanceTo(b) < 1e-4) return;
      this.rod(a.toArray(), b.toArray(), r, m, 14);
      path.add(new T.LineCurve3(a, b));
    };
    let last = v[0];
    for (let i = 1; i < v.length - 1; i++) {
      const toPrev = v[i - 1].clone().sub(v[i]);
      const toNext = v[i + 1].clone().sub(v[i]);
      const bend = Math.min(
        r * 1.8,
        toPrev.length() * 0.42,
        toNext.length() * 0.42
      );
      toPrev.normalize();
      toNext.normalize();
      const a = v[i].clone().addScaledVector(toPrev, bend);
      const b = v[i].clone().addScaledVector(toNext, bend);
      straight(last, a);
      const elbow = new T.QuadraticBezierCurve3(a, v[i], b);
      path.add(elbow);
      this.add(new T.TubeGeometry(elbow, 8, r, 14, false), m);
      for (const [point, dir] of [
        [a, toPrev],
        [b, toNext],
      ] as const) {
        this.rod(
          point.toArray(),
          point.clone().addScaledVector(dir, r * 0.5).toArray(),
          r * 1.14,
          m,
          14
        );
      }
      last = b;
    }
    straight(last, v[v.length - 1]);
    return path;
  }

  plate(x: number, y: number, z: number, code: string, w: number) {
    this.add(new T.PlaneGeometry(w, w * 0.375), this.kit.plate(code), x, y, z);
  }

  /** Electric motor lying along X, about 0.6 m long at scale 1. */
  motor(x: number, y: number, z: number, scale: number) {
    const { blue, graphite } = this.kit;
    this.at([x, y, z], scale, () => {
      this.cyl(0, 0, 0, 0.19, 0.19, 0.6, blue, { axis: "x", segments: 28 });
      for (let i = 0; i < 15; i++) {
        const a = (i * Math.PI * 2) / 15;
        this.box(
          0,
          Math.cos(a) * 0.19,
          Math.sin(a) * 0.19,
          0.46,
          0.047,
          0.025,
          blue,
          new T.Euler(a, 0, 0)
        );
      }
      this.box(0.03, 0.22, 0, 0.24, 0.12, 0.19, blue);
      this.box(0, -0.21, 0, 0.46, 0.08, 0.42, graphite);
      for (const dx of [-0.29, 0.3])
        this.cyl(dx, 0, 0, 0.207, 0.207, 0.065, blue, {
          axis: "x",
          segments: 28,
        });
    });
  }

  gauge(x: number, y: number, z: number, scale = 1) {
    this.at([x, y, z], scale, () => {
      this.rod([0, -0.22, 0], [0, 0, 0], 0.028, this.kit.steel);
      this.cyl(0, 0, 0, 0.114, 0.114, 0.069, this.kit.steel, {
        axis: "z",
        segments: 24,
      });
      this.add(new T.CircleGeometry(0.099, 24), this.kit.dial, 0, 0, 0.037);
    });
  }

  build() {
    const group = new T.Group();
    for (const [material, geometries] of this.parts) {
      const merged = mergeGeometries(geometries);
      geometries.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new T.Mesh(merged, material);
      mesh.castShadow = mesh.receiveShadow = !material.transparent;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

/** Drops repeated and collinear points so every remaining corner is an elbow. */
function simplify(points: T.Vector3[]) {
  const unique = points.filter(
    (p, i) => i === 0 || p.distanceTo(points[i - 1]) > 1e-3
  );
  return unique.filter((p, i) => {
    if (i === 0 || i === unique.length - 1) return true;
    const a = p.clone().sub(unique[i - 1]).normalize();
    const b = unique[i + 1].clone().sub(p).normalize();
    return a.dot(b) < 0.9999;
  });
}

/** Frees the geometries and label textures below `root`. */
export function disposeTree(root: T.Object3D) {
  root.traverse((object) => {
    if (object instanceof T.Sprite) {
      // Sprite geometry is shared by three.js itself; only the label is ours.
      object.material.map?.dispose();
      object.material.dispose();
    } else if (object instanceof T.Mesh) {
      object.geometry.dispose();
      if (object instanceof T.InstancedMesh) object.dispose();
    }
  });
}
