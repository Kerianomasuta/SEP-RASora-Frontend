// Renders one thumbnail per catalog item from the designer's own 3D models, so
// the library pictures always match what lands in the 3D view.
// Run `node tools/equipment-thumbs/render.mjs` after changing equipmentModels.ts.
// Set CHROME_PATH if Chrome is not in its default location.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const WEB = path.join(ROOT, "web");
const requireFromWeb = createRequire(path.join(WEB, "package.json"));
const ts = requireFromWeb("typescript");
const OUTPUT = path.join(WEB, "public/images/equipment");

const PAGE = `<!doctype html><meta charset="utf-8"><script type="importmap">
{"imports":{"three":"/web/node_modules/three/build/three.module.js",
"three/examples/jsm/":"/web/node_modules/three/examples/jsm/","@/":"/web/src/"}}
</script><script type="module">
import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import { RasKit } from "@/features/designer/three/kit";
import { buildEquipment, equipmentCode } from "@/features/designer/three/equipmentModels";

const WIDTH = 256, HEIGHT = 224, SUPERSAMPLE = 4, PADDING = 1.04;
// The nursery tank is a small round tank; drawn smaller, the two tell apart.
const SHRINK = { nursery_tank: 1.35 };

try {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(WIDTH * SUPERSAMPLE, HEIGHT * SUPERSAMPLE);
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.7;
  scene.add(new T.HemisphereLight(0xdbeef7, 0x9d8f77, 1));
  const sun = new T.DirectionalLight(0xffeed3, 2.5);
  sun.position.set(-4, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.017;
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
  scene.add(sun);

  const camera = new T.OrthographicCamera();
  camera.near = 0.1;
  camera.far = 60;
  camera.position.set(9, 11, 15);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();

  const kit = new RasKit();
  for (const item of EQUIPMENT_CATALOG) {
    const { group, tick } = buildEquipment(kit, {
      id: item.type, type: item.type, name: item.label, sku: item.sku,
      x: 0, y: 0, rotation: 0, elevation: 0,
      width: item.defaultWidth, length: item.defaultLength, height: item.defaultHeight,
      waterLevel: item.defaultWaterLevel, powerW: item.defaultPowerW, unitPrice: item.unitPrice,
    }, equipmentCode(item.type, 1));
    kit.clock.value = 2;
    tick.forEach((run) => run(2));
    scene.add(group);
    group.updateMatrixWorld(true);

    // Frame the solid parts exactly, so every item fills its picture.
    const bounds = new T.Box3();
    const point = new T.Vector3();
    group.traverse((mesh) => {
      if (!mesh.isMesh || mesh.isInstancedMesh) return;
      if (mesh.material === kit.contactShadow) {
        mesh.visible = false; // Its soft edge would be cut off by the frame.
        return;
      }
      const position = mesh.geometry.attributes.position;
      for (let i = 0; i < position.count; i++)
        bounds.expandByPoint(point.fromBufferAttribute(position, i)
          .applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse));
    });
    const center = bounds.getCenter(new T.Vector3());
    const size = bounds.getSize(new T.Vector3());
    const halfH = Math.max(size.y, size.x * HEIGHT / WIDTH) / 2 * PADDING * (SHRINK[item.type] ?? 1);
    const halfW = halfH * WIDTH / HEIGHT;
    Object.assign(camera, { left: center.x - halfW, right: center.x + halfW,
      top: center.y + halfH, bottom: center.y - halfH });
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(renderer.domElement, 0, 0, WIDTH, HEIGHT);
    const blob = await new Promise((done) => canvas.toBlob(done, "image/webp", 0.9));
    await fetch("/save/" + item.type, { method: "POST", body: blob });
    scene.remove(group);
  }
  await fetch("/done", { method: "POST" });
} catch (error) {
  await fetch("/done", { method: "POST", body: String(error?.stack ?? error) });
}
</script>`;

async function body(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks);
}

/** Serves the repository, compiling TypeScript modules on the way out. */
async function serveFile(pathname, response) {
  let file = path.join(ROOT, pathname);
  if (!file.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
  if (!path.extname(file)) file += ".ts";
  if (!existsSync(file)) return response.writeHead(404).end();
  let source = await readFile(file, "utf8");
  if (file.endsWith(".ts"))
    source = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText;
  response.writeHead(200, { "content-type": "text/javascript" }).end(source);
}

const chrome = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((candidate) => candidate && existsSync(candidate));
if (!chrome) throw new Error("Chrome not found; set CHROME_PATH.");

await mkdir(OUTPUT, { recursive: true });
let finish;
const finished = new Promise((resolve) => (finish = resolve));
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, "http://localhost");
    if (request.method === "POST") {
      const data = await body(request);
      const type = pathname.match(/^\/save\/([a-z_]+)$/)?.[1];
      if (type) {
        await writeFile(path.join(OUTPUT, `${type}.webp`), data);
        console.log(`${type}.webp  ${(data.length / 1024).toFixed(1)} KB`);
      }
      response.end();
      if (pathname === "/done") finish(data.toString());
    } else if (pathname === "/") {
      response.writeHead(200, { "content-type": "text/html" }).end(PAGE);
    } else {
      await serveFile(decodeURIComponent(pathname), response);
    }
  } catch (error) {
    finish(String(error));
    response.writeHead(500).end();
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const profile = await mkdtemp(path.join(tmpdir(), "equipment-thumbs-"));
const browser = spawn(chrome, [
  "--headless=new",
  "--enable-unsafe-swiftshader",
  "--no-first-run",
  `--user-data-dir=${profile}`,
  `http://127.0.0.1:${server.address().port}/`,
]);
const timeout = setTimeout(() => finish("Timed out after 90 s"), 90_000);
const failure = await finished;
clearTimeout(timeout);
const closed = new Promise((resolve) => browser.once("exit", resolve));
browser.kill();
await closed;
server.closeAllConnections();
server.close();
await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }).catch(() => {});
if (failure) {
  console.error(failure);
  process.exitCode = 1;
}
