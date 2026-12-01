// Offline production scene. Axes and dimensions are in metres, with Y up.
import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const width = 1920, height = 1080;
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width, height, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.92;

const scene = new T.Scene();
scene.background = new T.Color(0xcadbe0);
scene.fog = new T.FogExp2(0xd8e5e3, 0.013);
const camera = new T.PerspectiveCamera(44, width / height, 0.05, 100);
const env = new T.PMREMGenerator(renderer);
scene.environment = env.fromScene(new RoomEnvironment(), 0.06).texture;
scene.environmentIntensity = 0.57;
scene.add(new T.HemisphereLight(0xdbeef7, 0x9d8f77, 0.88));
const sun = new T.DirectionalLight(0xffeed3, 2.65);
sun.position.set(-6, 15, 7);
sun.castShadow = true;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, far: 58 });
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.017;
scene.add(sun);

let seed = 335;
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
const V = (x, y, z) => new T.Vector3(x, y, z);
const mat = (color, metalness = 0, roughness = 0.5) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const steel = mat(0xaebbc0, 0.84, 0.29),
  aluminum = mat(0xd4dadd, 0.72, 0.33);
const pvc = mat(0x455861, 0.15, 0.36),
  graphite = mat(0x25363b, 0.26);
const teal = mat(0x0e6169, 0.12, 0.32),
  enamel = mat(0x9ab8af, 0.18, 0.39);
const amber = mat(0xe7aa38, 0.18, 0.38),
  blue = mat(0x226184, 0.34);
const offWhite = mat(0xe0e6df),
  concrete = mat(0xa8b4af, 0, 0.88);
const post = mat(0x586e70, 0.48),
  floorSeam = mat(0x8d9d99);
const glow = new T.MeshBasicMaterial({ color: 0xf4f8ef });
const staticMeshes = [],
  animated = [];
const make = (geometry, material, x, y, z, parent) => {
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  (parent ?? scene).add(mesh);
  if (!parent) staticMeshes.push(mesh);
  return mesh;
};
function box(x, y, z, w, h, d, m, parent) {
  return make(new T.BoxGeometry(w, h, d), m, x, y, z, parent);
}
function cyl(x, y, z, rt, rb, h, m, open = false, parent) {
  return make(new T.CylinderGeometry(rt, rb, h, 64, 1, open), m, x, y, z, parent);
}
function rod(a, b, r, m, parent) {
  const start = V(...a),
    end = V(...b),
    delta = end.clone().sub(start);
  const mid = start.addScaledVector(delta, 0.5);
  const mesh = make(new T.CylinderGeometry(r, r, delta.length(), 16), m, mid.x, mid.y, mid.z, parent);
  mesh.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
  return mesh;
}
function ring(x, y, z, r, t, m, parent) {
  const mesh = make(new T.TorusGeometry(r, t, 8, 72), m, x, y, z, parent);
  mesh.rotation.x = Math.PI / 2;
  return mesh;
}
// Continuous rounded pipe elbows, with socket collars on the tangents.
function pipe(points, r = 0.12, material = pvc) {
  const v = points.map((p) => V(...p)),
    path = new T.CurvePath();
  let last = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const bend = Math.min(r * 1.8, v[i].distanceTo(v[i - 1]) * 0.42, v[i].distanceTo(v[i + 1]) * 0.42);
    const a = v[i].clone().addScaledVector(v[i - 1].clone().sub(v[i]).normalize(), bend);
    const b = v[i].clone().addScaledVector(v[i + 1].clone().sub(v[i]).normalize(), bend);
    path.add(new T.LineCurve3(last, a));
    path.add(new T.QuadraticBezierCurve3(a, v[i], b));
    for (const [point, dir] of [
      [a, v[i - 1]],
      [b, v[i + 1]],
    ]) {
      const end = point.clone().addScaledVector(dir.clone().sub(v[i]).normalize(), r * 0.48);
      rod(point.toArray(), end.toArray(), r * 1.12, material);
    }
    last = b;
  }
  path.add(new T.LineCurve3(last, v.at(-1)));
  make(
    new T.TubeGeometry(path, Math.max(28, Math.ceil(path.getLength() * 12)), r, 16, false),
    material,
    0,
    0,
    0,
  );
}
function texture(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const concreteMap = texture(256, 256, (c, w, h) => {
  const pixels = c.createImageData(w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const n = 202 + rand() * 24;
    pixels.data.set([n, n + 1, n, 255], i);
  }
  c.putImageData(pixels, 0, 0);
});
concreteMap.wrapS = concreteMap.wrapT = T.RepeatWrapping;
concreteMap.repeat.set(13, 10);
concrete.map = concreteMap;
function plate(x, y, z, id, w = 0.68) {
  const t = texture(256, 96, (c) => {
    c.fillStyle = "#214449";
    c.fillRect(0, 0, 256, 96);
    c.fillStyle = "#ddf1ea";
    c.font = "600 50px Arial";
    c.textAlign = "center";
    c.fillText(id, 128, 66);
    c.fillStyle = "#82c5b6";
    c.fillRect(0, 0, 9, 96);
  });
  make(new T.PlaneGeometry(w, w * 0.375), new T.MeshBasicMaterial({ map: t }), x, y, z);
}
// The camera looks into the daylit hall through its open front elevation.
box(0, -0.14, 0, 38, 0.28, 31, concrete);
for (let x = -18; x <= 18; x += 3) box(x, 0.003, 0, 0.015, 0.006, 31, floorSeam);
for (let z = -15; z <= 15; z += 3) box(0, 0.003, z, 38, 0.006, 0.015, floorSeam);
box(0, 1.05, -9.5, 36, 2.1, 0.22, offWhite);
box(0, 7.72, -9.5, 36, 6.2, 0.22, offWhite);
box(-13.8, 5.39, 0, 0.2, 10.78, 28, offWhite);
box(-13.66, 0.56, 0, 0.12, 1.12, 28, concrete);
box(0, 0.57, -9.34, 36, 1.14, 0.1, concrete);
const roof = mat(0xe5e6db);
box(0, 10.88, 1, 36, 0.2, 28, roof);
for (let z = -9; z < 14; z += 0.42) box(-13.65, 6, z, 0.055, 9.5, 0.044, aluminum);
for (let x = -17; x < 18; x += 0.42) box(x, 7.72, -9.35, 0.044, 6.1, 0.055, aluminum);
// Service door, high-level louvers and wall-mounted hose reel.
box(-8.2, 1.29, -9.16, 1.56, 2.58, 0.18, post);
box(-8.2, 1.23, -9.045, 1.43, 2.45, 0.08, enamel);
box(-8.2, 1.65, -8.99, 0.77, 0.69, 0.04, graphite);
box(-7.68, 1.06, -8.97, 0.16, 0.034, 0.07, steel);
for (const x of [-10, 2.6, 8.1]) {
  box(x, 5.75, -9.16, 1.75, 0.93, 0.09, post);
  for (let i = 0; i < 9; i++) box(x, 5.35 + i * 0.1, -9.06, 1.63, 0.034, 0.13, aluminum);
}
for (let z = -6; z <= 9; z += 5) {
  box(-13.38, 5.38, z, 0.3, 10.76, 0.2, post);
  box(-13.2, 0.1, z, 0.53, 0.2, 0.45, graphite);
}
for (let x = -17; x <= 17; x += 2) {
  box(x, 3.35, -9.53, 1.96, 2.52, 0.05, glow);
  box(x, 3.35, -9.45, 0.055, 2.6, 0.1, post);
  box(x, 3.45, -9.43, 2, 0.045, 0.1, post);
}
for (let x = -12; x <= 15; x += 5.4) {
  box(x, 5.37, -9.15, 0.21, 10.74, 0.24, post);
  box(x, 10.04, 2, 0.16, 0.16, 22.4, post);
  box(x, 10.65, 2, 0.12, 0.12, 22.4, post);
  for (let z = -9; z < 13; z += 2) {
    rod([x, 10.04, z], [x, 10.65, z + 1], 0.045, post);
    rod([x, 10.65, z + 1], [x, 10.04, z + 2], 0.045, post);
  }
}
for (let y of [0.34, 0.48])
  pipe(
    [
      [-13, y, -9.25],
      [12, y, -9.25],
    ],
    0.043,
    steel,
  );
for (let x = -10; x < 14; x += 5) box(x, 9.95, -4, 2.4, 0.07, 0.18, glow);
for (let z = -6; z <= 6; z += 0.11) box(-1.85, 0.015, z, 0.34, 0.03, 0.035, graphite);
// Soft contact shadows at the bases complement directional shadows from the glazing.
const contactMap = texture(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  g.addColorStop(0, "rgba(17,30,30,.62)");
  g.addColorStop(0.65, "rgba(17,30,30,.38)");
  g.addColorStop(1, "rgba(17,30,30,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
});
const shadowInk = new T.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false });
for (const [x, z, w, d] of [
  [-5, -3, 6.65, 6.65],
  [-5, 3.03, 6.65, 6.65],
  [0.72, 2.15, 3.65, 2.66],
  [4.08, 2.18, 3.32, 3.32],
  [4.55, -2.42, 3.07, 3.07],
  [-0.08, -4.15, 1.75, 1.75],
  [2.73, -2.38, 2.1, 1.3],
  [5.96, 0.15, 2.1, 1.3],
  [1.2, -2.38, 2.25, 0.85],
]) {
  make(new T.PlaneGeometry(w, d), shadowInk, x, 0.011, z).rotation.x = -Math.PI / 2;
}
function ladder(x, z, h) {
  for (const dx of [-0.23, 0.23]) {
    rod([x + dx, 0.12, z + 0.35], [x + dx, h + 0.38, z], 0.035, steel);
    pipe(
      [
        [x + dx, h + 0.28, z + 0.014],
        [x + dx, h + 0.5, z - 0.02],
        [x + dx, h + 0.5, z - 0.28],
        [x + dx, h + 0.04, z - 0.28],
      ],
      0.034,
      steel,
    );
  }
  for (let y = 0.27; y < h; y += 0.26)
    rod([x - 0.23, y, z + 0.35 * (1 - y / h)], [x + 0.23, y, z + 0.35 * (1 - y / h)], 0.03, steel);
}

const waterClock = { value: 0 };
const water = new T.ShaderMaterial({
  uniforms: { time: waterClock },
  transparent: true,
  depthWrite: false,
  vertexShader: `varying vec3 pos; void main(){ vec4 p=modelMatrix*vec4(position,1.); pos=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
  fragmentShader: `varying vec3 pos; uniform float time;
  void main(){
    vec2 p=pos.xz; float t=time;
    float a=sin(p.x*12.+p.y*7.+t*2.+1.1*sin(p.y*4.-t))*.065+sin(p.y*28.+p.x*5.-t*2.5)*.026;
    float b=sin(p.y*14.-p.x*4.-t*2.+sin(p.x*4.+t*.7))*.061+sin(p.x*31.+t*2.)*.024;
    vec3 n=normalize(vec3(a,1.,b)); vec3 v=normalize(cameraPosition-pos);
    vec3 ref=reflect(-v,n); float fres=pow(1.-max(0.,dot(n,v)),2.);
    float windows=smoothstep(.65,.94,sin(ref.x*18.+ref.z*3.))*smoothstep(.05,.6,ref.y);
    vec3 base=mix(vec3(.012,.095,.095),vec3(.075,.24,.22),.3+.16*sin(p.x*3.+p.y*2.+t*.6));
    vec3 col=base+vec3(.54,.63,.61)*windows*(.13+.65*fres)+vec3(.28)*fres;
    gl_FragColor=vec4(col,.47+.42*fres);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
function waterDisc(x, y, z, r) {
  const disk = make(new T.CircleGeometry(r, 96), water, x, y, z);
  disk.rotation.x = -Math.PI / 2;
}
const fishSkin = mat(0x425d5c, 0.18, 0.43),
  fishFin = mat(0x394f4d);
function fishBody() {
  const group = new T.Group();
  const mesh = make(new T.SphereGeometry(1, 16, 10), fishSkin, 0, 0, 0, group);
  mesh.scale.set(0.08, 0.104, 0.31);
  const tail = make(new T.ConeGeometry(0.14, 0.21, 3), fishFin, 0, 0, -0.31, group);
  tail.rotation.x = Math.PI / 2;
  tail.scale.x = 0.23;
  const fin = make(new T.ConeGeometry(0.105, 0.11, 3), fishFin, 0, 0.1, -0.035, group);
  fin.scale.x = 0.2;
  scene.add(group);
  return group;
}
function tank(z, id) {
  const x = -5,
    r = 2.55,
    h = 1.95;
  const shell = mat(0x639797, 0.2, 0.4);
  shell.side = T.DoubleSide;
  cyl(x, h / 2, z, r, r - 0.05, h, shell, true);
  cyl(x, 0.26, z, r - 0.05, r - 0.08, 0.36, teal);
  cyl(x, 1.11, z, r - 0.034, r - 0.08, 0.08, mat(0x286261));
  for (const y of [0.16, 0.69, 1.26, 1.89]) ring(x, y, z, r - 0.025 + (0.025 * y) / h, 0.028, aluminum);
  ring(x, h, z, r, 0.073, offWhite);
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8;
    rod(
      [x + (r - 0.05) * Math.sin(angle), 0.14, z + (r - 0.05) * Math.cos(angle)],
      [x + r * Math.sin(angle), 1.89, z + r * Math.cos(angle)],
      0.018,
      aluminum,
    );
  }
  waterDisc(x, 1.76, z, r - 0.035);
  for (let i = 0; i < 18; i++) {
    const group = fishBody(),
      radius = 0.7 + rand() * 1.46,
      phase = rand() * Math.PI * 2,
      speed = 0.14 + rand() * 0.12;
    const depth = 1.27 + rand() * 0.28;
    group.scale.setScalar(0.7 + rand() * 0.45);
    animated.push((t) => {
      const a = phase + t * speed;
      group.position.set(
        x + Math.cos(a) * radius,
        depth + 0.027 * Math.sin(t * 2 + phase),
        z + Math.sin(a) * radius,
      );
      group.rotation.y = -a + 0.045 * Math.sin(t * 5 + phase);
      group.rotation.z = 0.08 * Math.sin(a * 3 + t);
    });
  }
  plate(x, 0.99, z + r + 0.012, id, 0.88);
  ladder(x - 1.02, z + 2.4, h);
  pipe(
    [
      [x + 1.85, 1.66, z + 0.75],
      [x + 1.85, 1.66, z + 0.06],
      [x + 1.85, 2.13, z + 0.06],
      [x + 2.92, 2.13, z + 0.06],
      [x + 2.92, 0.5, z + 0.06],
    ],
    0.105,
  );
}
tank(-3.0, "T-01");
tank(3.03, "T-02");

// Gravity drains run under the slab from the tanks to the dirty side of the drum.
for (const z of [-3, 3.03])
  pipe(
    [
      [-5, 0.16, z],
      [-5, -0.38, z],
      [-2.52, -0.38, z],
    ],
    0.16,
  );
pipe(
  [
    [-2.52, -0.38, -3],
    [-2.52, -0.38, 3.03],
  ],
  0.16,
);
pipe(
  [
    [-2.52, -0.38, 2.15],
    [-0.74, -0.38, 2.15],
    [-0.74, 0.7, 2.15],
    [0.12, 0.7, 2.15],
  ],
  0.16,
);
function motor(x, y, z, scale = 1) {
  const g = new T.Group();
  scene.add(g);
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const body = cyl(0, 0, 0, 0.19, 0.19, 0.6, blue, false, g);
  body.rotation.z = Math.PI / 2;
  for (let i = 0; i < 15; i++) {
    const a = (i * Math.PI * 2) / 15;
    const rib = box(0, Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0.46, 0.047, 0.025, blue, g);
    rib.rotation.x = a;
  }
  box(0.03, 0.22, 0, 0.24, 0.12, 0.19, blue, g);
  box(0, -0.21, 0, 0.46, 0.08, 0.45, graphite, g);
  for (const dx of [-0.29, 0.3]) {
    const cap = cyl(dx, 0, 0, 0.207, 0.207, 0.065, blue, false, g);
    cap.rotation.z = Math.PI / 2;
  }
}
// Mesh screen in a stainless open-top trough with a spray bar and sludge outlet.
const meshMap = texture(64, 64, (c) => {
  c.fillStyle = "#637477";
  c.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 64; i += 4) {
    c.fillStyle = "#d6dfda";
    c.fillRect(i, 0, 1, 64);
    c.fillRect(0, i, 64, 1);
  }
});
meshMap.wrapS = meshMap.wrapT = T.RepeatWrapping;
meshMap.repeat.set(10, 3);
const meshSteel = mat(0xc5cdce, 0.59, 0.37);
meshSteel.map = meshMap;
const drumX = 0.72,
  drumZ = 2.15;
box(drumX, 0.29, drumZ, 2.5, 0.27, 1.63, graphite);
for (const x of [-0.36, 1.81]) for (const z of [1.47, 2.83]) box(x, 0.1, z, 0.13, 0.2, 0.13, post);
for (const dz of [-0.79, 0.79]) box(drumX, 0.99, drumZ + dz, 2.5, 1.34, 0.07, steel);
for (const dx of [-1.22, 1.22]) box(drumX + dx, 0.99, drumZ, 0.07, 1.34, 1.63, steel);
const drum = new T.Group();
scene.add(drum);
drum.position.set(drumX, 1.41, drumZ);
const screen = cyl(0, 0, 0, 0.7, 0.7, 2.23, meshSteel, false, drum);
screen.rotation.z = Math.PI / 2;
for (const dx of [-1.07, -0.55, 0, 0.55, 1.07]) {
  const band = cyl(dx, 0, 0, 0.72, 0.72, 0.064, aluminum, false, drum);
  band.rotation.z = Math.PI / 2;
}
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  rod(
    [-1.07, Math.sin(a) * 0.7, Math.cos(a) * 0.7],
    [1.07, Math.sin(a) * 0.7, Math.cos(a) * 0.7],
    0.013,
    aluminum,
    drum,
  );
}
animated.push((t) => (drum.rotation.x = t * 0.32));
pipe(
  [
    [-0.5, 0.68, drumZ - 0.7],
    [-0.5, 2.23, drumZ - 0.32],
    [1.88, 2.23, drumZ - 0.32],
  ],
  0.038,
  steel,
);
for (let x = -0.28; x < 1.88; x += 0.22) cyl(x, 2.175, drumZ - 0.32, 0.03, 0.018, 0.09, amber);
const mist = new T.InstancedMesh(
  new T.SphereGeometry(1, 5, 3),
  new T.MeshBasicMaterial({ color: 0xc6e8e6, transparent: true, opacity: 0.6, depthWrite: false }),
  150,
);
scene.add(mist);
const droplets = Array.from({ length: mist.count }, () => [rand(), rand() - 0.5, rand() - 0.5]);
const dropletMatrix = new T.Object3D();
animated.push((t) => {
  droplets.forEach(([phase, x, z], i) => {
    const fall = (phase + t * 3.7) % 1;
    dropletMatrix.position.set(
      -0.28 + (i % 10) * 0.22 + x * 0.13 * fall,
      2.13 - 0.128 * fall,
      drumZ - 0.32 + z * 0.04 * fall,
    );
    dropletMatrix.scale.set(0.003, 0.011, 0.003);
    dropletMatrix.updateMatrix();
    mist.setMatrixAt(i, dropletMatrix.matrix);
  });
  mist.instanceMatrix.needsUpdate = true;
});
box(2.19, 1.17, drumZ, 0.53, 0.08, 0.47, steel);
motor(2.23, 1.41, drumZ, 0.88);
plate(0.72, 0.86, drumZ + 0.834, "DF-01");
pipe(
  [
    [-0.49, 1.41, drumZ],
    [-0.84, 1.41, drumZ],
    [-0.84, 0.23, drumZ],
    [-0.84, 0.23, 4.4],
    [-0.84, -0.05, 4.4],
  ],
  0.083,
);
pipe(
  [
    [1.9, 0.75, 2.65],
    [2.56, 0.75, 2.65],
    [2.56, 0.75, 2.18],
    [3.0, 0.75, 2.18],
  ],
  0.16,
);

// Aerated moving bed with hollow carriers and a separate air header.
const bx = 4.08,
  bz = 2.18,
  br = 1.16;
const bioShell = mat(0x347981, 0.18, 0.39);
bioShell.side = T.DoubleSide;
cyl(bx, 0.81, bz, br, br, 1.62, bioShell, true);
cyl(bx, 1.35, bz, br - 0.02, br - 0.02, 0.05, teal);
ring(bx, 1.62, bz, br, 0.046, aluminum);
ring(bx, 0.22, bz, br, 0.032, aluminum);
waterDisc(bx, 1.48, bz, br - 0.012);
plate(bx, 0.92, bz + br + 0.008, "BF-01");
const carrier = new T.TorusGeometry(0.031, 0.012, 5, 9),
  media = mat(0xc7c8ad);
const carriers = new T.InstancedMesh(carrier, media, 330);
scene.add(carriers);
const dummy = new T.Object3D();
const seeds = Array.from({ length: carriers.count }, () => [
  rand() * 6.283,
  Math.sqrt(rand()) * (br - 0.1),
  rand() * 6.283,
]);
animated.push((t) => {
  seeds.forEach(([a, r, p], i) => {
    const angle = a + t * 0.11 + 0.035 * Math.sin(t + p);
    dummy.position.set(
      bx + r * Math.cos(angle),
      1.485 + 0.027 * Math.sin(p + t * 2.1),
      bz + r * Math.sin(angle),
    );
    dummy.rotation.set(t * 0.8 + p, a, p + t * 0.15);
    dummy.updateMatrix();
    carriers.setMatrixAt(i, dummy.matrix);
  });
  carriers.instanceMatrix.needsUpdate = true;
});
box(5.86, 0.055, 2.28, 0.66, 0.11, 0.49, concrete);
motor(5.86, 0.3, 2.28, 0.9);
pipe(
  [
    [5.57, 0.36, 2.28],
    [5.38, 0.36, 2.28],
    [5.38, 1.78, 2.28],
    [5.04, 1.78, 2.28],
    [5.04, 0.32, 2.28],
  ],
  0.055,
  steel,
);

function pump(x, z) {
  box(x, 0.1, z, 1.24, 0.2, 0.74, concrete);
  motor(x + 0.16, 0.47, z);
  const casing = cyl(x - 0.27, 0.48, z, 0.29, 0.29, 0.23, teal);
  casing.rotation.z = Math.PI / 2;
  cyl(x - 0.27, 0.74, z, 0.115, 0.115, 0.24, teal);
}
pump(5.96, 0.15);
pipe(
  [
    [4.68, 0.67, 1.22],
    [4.68, 0.67, 0.15],
    [4.68, 0.48, 0.15],
    [5.64, 0.48, 0.15],
  ],
  0.13,
);
// Packed tower, forced-air fan, collection sump below.
const dx = 4.55,
  dz = -2.42;
cyl(dx, 0.47, dz, 1.05, 1.05, 0.94, enamel);
cyl(dx, 2.14, dz, 0.81, 0.81, 2.4, enamel);
for (const y of [0.16, 0.93, 1.1, 2.07, 3.29]) ring(dx, y, dz, y < 1 ? 1.05 : 0.81, 0.039, steel);
cyl(dx, 3.42, dz, 0.35, 0.83, 0.23, enamel);
cyl(dx, 3.66, dz, 0.34, 0.34, 0.3, graphite);
for (let i = 0; i < 9; i++)
  box(dx + (i - 4) * 0.06, 3.819, dz, 0.028, 0.018, Math.sqrt(0.34 ** 2 - ((i - 4) * 0.06) ** 2) * 2, steel);
pipe(
  [
    [5.69, 0.8, 0.15],
    [5.69, 1.01, 0.15],
    [5.69, 1.01, -2.42],
    [5.69, 3.14, -2.42],
    [5.29, 3.14, -2.42],
  ],
  0.13,
);
plate(dx, 2.27, dz + 0.816, "DG-01");
pipe(
  [
    [dx, 1.25, dz - 0.65],
    [dx, 1.25, dz - 1.12],
    [5.56, 1.25, dz - 1.12],
    [5.56, 0.52, dz - 1.12],
  ],
  0.24,
  aluminum,
);
motor(5.86, 0.41, dz - 1.12, 1.15);
box(5.85, 0.082, dz - 1.12, 0.89, 0.164, 0.61, concrete);
pump(2.73, -2.38);
pipe(
  [
    [3.58, 0.47, -2.42],
    [3.32, 0.47, -2.42],
    [3.32, 0.47, -1.74],
    [2.1, 0.47, -1.74],
    [2.1, 0.47, -2.38],
    [2.45, 0.47, -2.38],
  ],
  0.135,
);

// Pressurised full-flow UV vessel and oxygen contact cone in series.
const ux = 1.2,
  uz = -2.38;
const uv = cyl(ux, 1.03, uz, 0.24, 0.24, 1.55, steel);
uv.rotation.z = Math.PI / 2;
for (const x of [0.44, 0.74, 1.67, 1.97]) {
  const flange = cyl(x, 1.03, uz, 0.275, 0.275, 0.065, aluminum);
  flange.rotation.z = Math.PI / 2;
}
for (const x of [0.75, 1.69]) box(x, 0.51, uz, 0.11, 1.03, 0.34, post);
pipe(
  [
    [2.46, 0.81, uz],
    [2.46, 1.03, uz],
    [1.96, 1.03, uz],
  ],
  0.12,
);
const ox = -0.08,
  oz = -4.15;
cyl(ox, 0.38, oz, 0.58, 0.58, 0.74, teal);
cyl(ox, 1.52, oz, 0.13, 0.58, 1.57, teal);
for (const y of [0.13, 0.71]) ring(ox, y, oz, 0.58, 0.027, aluminum);
pipe(
  [
    [0.44, 1.03, uz],
    [ox, 1.03, uz],
    [ox, 2.63, uz],
    [ox, 2.63, oz],
    [ox, 2.27, oz],
  ],
  0.1,
);
pipe(
  [
    [ox - 0.12, 0.38, oz],
    [-2.08, 0.38, oz],
    [-2.08, 0.5, oz],
    [-2.08, 0.5, 3.09],
  ],
  0.13,
);
pipe(
  [
    [-1.0, 0.22, -5.25],
    [-1.0, 2.43, -5.25],
    [ox, 2.43, -5.25],
    [ox, 2.43, oz],
  ],
  0.025,
  aluminum,
);
for (const z of [-2.94, 3.09]) {
  const x = -2.08;
  cyl(x, 1.11, z, 0.16, 0.16, 0.16, graphite);
  rod([x, 1.11, z], [x + 0.25, 1.11, z], 0.035, steel);
  const handle = ring(x + 0.27, 1.11, z, 0.145, 0.023, amber);
  handle.rotation.set(0, Math.PI / 2, 0);
}
plate(ox, 0.47, oz + 0.59, "O₂-01", 0.53);
box(6.55, 0.92, -4.2, 0.87, 1.52, 0.47, offWhite);
box(6.55, 1.24, -3.951, 0.5, 0.3, 0.035, graphite);
box(6.55, 1.24, -3.928, 0.38, 0.2, 0.012, teal);
for (let i = 0; i < 3; i++) box(6.32 + i * 0.19, 0.92, -3.946, 0.08, 0.08, 0.03, [teal, amber, blue][i]);
for (const x of [6.25, 6.85]) box(x, 0.1, -4.2, 0.095, 0.2, 0.29, post);
box(-1.0, 0.63, -5.47, 0.55, 1.18, 0.44, offWhite);
plate(-1.0, 0.83, -5.24, "O₂", 0.28);
// Pressure gauges, bolted inspection hatches and isolation valves.
const gaugeFace = texture(256, 256, (c) => {
  c.fillStyle = "#f4f0dc";
  c.fillRect(0, 0, 256, 256);
  c.translate(128, 128);
  for (let i = 0; i <= 32; i++) {
    const a = ((135 + i * 8.4) * Math.PI) / 180;
    c.strokeStyle = i > 26 ? "#b55a45" : "#26353a";
    c.lineWidth = i % 4 === 0 ? 5 : 2;
    c.beginPath();
    c.moveTo(Math.cos(a) * 100, Math.sin(a) * 100);
    c.lineTo(Math.cos(a) * 84, Math.sin(a) * 84);
    c.stroke();
  }
  c.strokeStyle = "#192e32";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(8, 12);
  c.lineTo(-48, -58);
  c.stroke();
  c.fillStyle = "#253238";
  c.font = "21px Arial";
  c.textAlign = "center";
  c.fillText("bar", 0, 62);
});
const dial = new T.MeshBasicMaterial({ map: gaugeFace });
function gauge(x, y, z) {
  rod([x, y - 0.29, z], [x, y, z], 0.032, steel);
  const housing = cyl(x, y, z, 0.114, 0.114, 0.069, steel);
  housing.rotation.x = Math.PI / 2;
  make(new T.CircleGeometry(0.099, 36), dial, x, y, z + 0.037);
}
gauge(1.38, 1.49, uz);
gauge(-0.08, 2.8, -3.32);
for (const y of [1.38, 2.52]) {
  const hatch = cyl(dx, y, dz + 0.77, 0.22, 0.22, 0.11, steel);
  hatch.rotation.x = Math.PI / 2;
  const window = cyl(dx, y, dz + 0.832, 0.155, 0.155, 0.018, graphite);
  window.rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    rod(
      [dx + 0.186 * Math.cos(a), y + 0.186 * Math.sin(a), dz + 0.829],
      [dx + 0.186 * Math.cos(a), y + 0.186 * Math.sin(a), dz + 0.85],
      0.021,
      aluminum,
    );
  }
}
const suds = new T.MeshBasicMaterial({
  color: 0xc8e9e1,
  transparent: true,
  opacity: 0.57,
  depthWrite: false,
});
const bubbles = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), suds, 154);
scene.add(bubbles);
const foam = Array.from({ length: bubbles.count }, () => [rand(), rand(), rand()]);
animated.push((t) => {
  foam.forEach(([a, b, c], i) => {
    const u = (a + t * (0.28 + c * 0.19)) % 1,
      phi = b * Math.PI * 2;
    if (i < 100) {
      const tankZ = i % 2 ? -3 : 3.03;
      dummy.position.set(
        -3.15 + 0.24 * Math.cos(phi) * u,
        1.764 + 0.008 * Math.sin(t + phi),
        tankZ + 0.71 + 0.63 * u + 0.16 * Math.sin(phi) * u,
      );
    } else {
      dummy.position.set(
        bx + Math.cos(phi) * u * 0.96,
        1.51 + 0.017 * Math.sin(phi + t),
        bz + Math.sin(phi) * u * 0.96,
      );
    }
    const r = (0.012 + c * 0.014) * Math.sin(Math.PI * u);
    dummy.scale.set(r, r * 0.44, r);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    bubbles.setMatrixAt(i, dummy.matrix);
  });
  dummy.scale.set(1, 1, 1);
  bubbles.instanceMatrix.needsUpdate = true;
});

// Batch fixed geometry for deterministic offline rendering even on integrated GPUs.
const batches = new Map();
for (const mesh of staticMeshes) {
  mesh.updateMatrixWorld();
  const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
  if (!batches.has(mesh.material)) batches.set(mesh.material, []);
  batches.get(mesh.material).push(geo);
  scene.remove(mesh);
}
for (const [material, geos] of batches) {
  const mesh = new T.Mesh(mergeGeometries(geos), material);
  mesh.castShadow = !material.transparent && material !== glow && material !== roof;
  mesh.receiveShadow = !material.transparent;
  scene.add(mesh);
}

export const shots = [
  {
    length: 5,
    title: "Một vòng nước trong trại RAS",
    body: "Hai bể nuôi dùng chung một cụm xử lý nước tuần hoàn.",
    start: [11.8, 9.4, 13.0],
    end: [10.5, 8.8, 13.8],
    target: [-0.7, 0.9, -0.25],
    fov: 44,
  },
  {
    length: 5,
    title: "Từ đáy bể đến trống lọc",
    body: "Dòng nước mang phân cá và thức ăn thừa về bộ lọc cơ học.",
    start: [-1.0, 4.15, 8.3],
    end: [-0.5, 4.4, 7.92],
    target: [-4.63, 1.12, 2.83],
    fov: 49,
  },
  {
    length: 5,
    title: "Tách cặn bằng lưới trống",
    body: "Lưới giữ lại cặn rắn. Dàn phun rửa lưới và đưa cặn ra đường xả.",
    start: [3.18, 2.69, 4.85],
    end: [2.46, 2.53, 5.3],
    target: [0.76, 1.1, 2.15],
    fov: 45,
  },
  {
    length: 6,
    title: "Xử lý amoni bằng vi sinh",
    body: "Sục khí đảo trộn giá thể. Vi khuẩn trên giá thể chuyển amoni thành nitrit rồi nitrat.",
    start: [6.25, 3.98, 4.75],
    end: [5.65, 4.2, 4.67],
    target: [4.06, 1.21, 2.16],
    fov: 44,
  },
  {
    length: 5,
    title: "Tách CO₂ khỏi nước",
    body: "Bơm đưa nước lên đỉnh tháp. Không khí đi qua lớp đệm mang CO₂ ra ngoài.",
    start: [8.64, 3.23, 0.46],
    end: [8.47, 3.13, 1.25],
    target: [4.55, 1.84, -2.42],
    fov: 50,
  },
  {
    length: 6,
    title: "Khử trùng và bổ sung oxy",
    body: "Nước qua buồng UV kín rồi vào côn hòa tan oxy trước khi trở về bể.",
    start: [-1.53, 2.9, 0.91],
    end: [-2.32, 2.84, 0.48],
    target: [1.0, 1.24, -3.24],
    fov: 48,
  },
  {
    length: 4,
    title: "Nước trở về bể nuôi",
    body: "Đường ống chia nước đã xử lý về từng bể, bắt đầu vòng tuần hoàn tiếp theo.",
    start: [8.25, 10.6, 11.9],
    end: [9, 10.25, 11.9],
    target: [-0.8, 0.64, -0.2],
    fov: 48,
  },
];
export function frame(index, progress, time) {
  const shot = shots[index];
  camera.position.fromArray(shot.start).lerp(V(...shot.end), progress);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(V(...shot.target));
  waterClock.value = time;
  for (const move of animated) move(time);
  renderer.render(scene, camera);
  return renderer.domElement;
}
