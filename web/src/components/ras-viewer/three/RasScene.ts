/**
 * [3D Scene] Lớp điều khiển cảnh Three.js bền vững cho Viewport3D
 * Mục đích: Quản lý renderer, ánh sáng, OrbitControls, chọn/kéo thiết bị và chỉ dựng lại phần thiết bị/ống thực sự thay đổi để giữ mượt hiệu năng.
 */

import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AiFinding, RasEquipment, RasModel } from "@/types/ras";
import { Assembly, RasKit, disposeTree } from "./kit";
import {
  EquipmentModel,
  buildEquipment,
  equipmentCode,
  equipmentSignature,
  equipmentSize,
} from "./equipmentModels";
import { PipeModel, Placed, buildPipe, routePipes } from "./pipes";

export type CameraPreset = "iso" | "top" | "front";
export type Quality = "high" | "light";

export interface SceneView {
  water: boolean;
  flow: boolean;
  labels: boolean;
  quality: Quality;
}

interface Entry {
  eq: RasEquipment;
  signature: string;
  root: T.Group;
  model: EquipmentModel;
  /** Invisible simple volume used for picking. */
  proxy: T.Mesh;
  label: T.Sprite | null;
  labelKey: string;
  marker: T.Mesh | null;
  markerKey: string;
}

const BACKGROUND = 0xdfe8e5;
const FLOOR_MARGIN = 0.8;

function createLabel(title: string, selected: boolean, blocking: boolean) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const font = "700 40px Inter, Segoe UI, sans-serif";
  const height = 84;
  let width = 300;
  if (ctx) {
    ctx.font = font;
    width = Math.ceil(ctx.measureText(title).width) + 64;
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = blocking
      ? "rgba(200,40,40,.96)"
      : selected
        ? "rgba(24,74,56,.97)"
        : "rgba(255,255,255,.94)";
    ctx.strokeStyle = blocking ? "#FCA5A5" : selected ? "#2EB89A" : "#C3D0CB";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(4, 4, width - 8, height - 8, 26);
    ctx.fill();
    ctx.stroke();
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = selected || blocking ? "#FFFFFF" : "#11241D";
    ctx.fillText(title, width / 2, height / 2 + 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      transparent: true,
      depthTest: false,
      toneMapped: false,
      fog: false,
    })
  );
  const worldHeight = 0.34;
  sprite.scale.set((worldHeight * width) / height, worldHeight, 1);
  sprite.renderOrder = selected ? 1000 : 999;
  return sprite;
}

/** Flat rounded-rectangle outline around box-shaped equipment. */
function createFrame(w: number, l: number, thickness: number) {
  const outline = <P extends T.Path>(path: P, grow: number) => {
    const x = w / 2 + grow;
    const y = l / 2 + grow;
    const r = 0.12 + grow;
    path.moveTo(-x + r, -y);
    path.lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    path.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    path.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    path
      .lineTo(-x, -y + r)
      .absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return path;
  };
  const shape = outline(new T.Shape(), thickness);
  shape.holes.push(outline(new T.Path(), 0));
  return new T.ShapeGeometry(shape, 6);
}

export class RasScene {
  onSelect: (id: string) => void = () => {};
  onMove: ((id: string, x: number, y: number) => void) | null = null;
  moveMode = false;

  private readonly renderer: T.WebGLRenderer;
  private readonly scene = new T.Scene();
  private readonly camera = new T.PerspectiveCamera(38, 1, 0.1, 200);
  private readonly controls: OrbitControls;
  private readonly kit = new RasKit();
  private readonly sun = new T.DirectionalLight(0xffeed3, 2.5);
  private readonly resizeObserver: ResizeObserver;
  private readonly timer = new T.Timer();
  private readonly raycaster = new T.Raycaster();
  private readonly floorPlane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  private readonly ground = new T.MeshStandardMaterial({
    color: 0xc2cdc8,
    roughness: 0.95,
  });
  private readonly selectedInk = new T.MeshBasicMaterial({
    color: 0x2eb89a,
    side: T.DoubleSide,
  });
  private readonly blockingInk = new T.MeshBasicMaterial({
    color: 0xdc2626,
    side: T.DoubleSide,
  });
  private environment: T.WebGLRenderTarget | null = null;

  private readonly entries = new Map<string, Entry>();
  private readonly pipes = new Map<string, PipeModel>();
  private floor: T.Object3D | null = null;
  private floorSize = { w: 0, l: 0 };
  private model: RasModel | null = null;
  private selectedId: string | null = null;
  private blocking = new Set<string>();
  private view: SceneView = {
    water: true,
    flow: true,
    labels: true,
    quality: "high",
  };
  private frameId = 0;
  private down = { x: 0, y: 0 };
  private drag: {
    id: string;
    dx: number;
    dz: number;
    x: number;
    y: number;
    moved: boolean;
  } | null = null;
  private pipesDirty = false;

  constructor(private readonly container: HTMLElement) {
    this.renderer = new T.WebGLRenderer({ antialias: true });
    const { renderer, scene } = this;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    // Daylit hall lighting, matching the landing film.
    scene.background = new T.Color(BACKGROUND);
    scene.fog = new T.Fog(BACKGROUND, 28, 70);
    const pmrem = new T.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    this.environment = pmrem.fromScene(room, 0.04);
    room.dispose();
    pmrem.dispose();
    scene.environment = this.environment.texture;
    scene.environmentIntensity = 0.6;
    scene.add(new T.HemisphereLight(0xdbeef7, 0x9d8f77, 0.9));
    this.sun.position.set(-6, 15, 7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.normalBias = 0.017;
    scene.add(this.sun, this.sun.target);

    // Registered before OrbitControls so that a drag can disable orbiting
    // before the controls see the same pointerdown.
    const dom = renderer.domElement;
    dom.addEventListener("pointerdown", this.handleDown);
    dom.addEventListener("pointermove", this.handleMove);
    dom.addEventListener("pointerup", this.handleUp);
    dom.addEventListener("pointercancel", this.handleCancel);

    this.controls = new OrbitControls(this.camera, dom);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.minDistance = 2;
    this.controls.maxDistance = 40;

    this.resize();
    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
      this.renderer.render(this.scene, this.camera);
    });
    this.resizeObserver.observe(container);
    this.timer.connect(document);
    this.frameId = requestAnimationFrame(this.animate);
  }

  // ------------------------------------------------------------ state setters

  setModel(model: RasModel) {
    const floorChanged =
      model.floorWidthM !== this.floorSize.w ||
      model.floorLengthM !== this.floorSize.l;
    const switched = this.model?.id !== model.id;
    this.model = model;
    if (floorChanged) this.buildFloor(model.floorWidthM, model.floorLengthM);
    if (floorChanged || switched) this.setCamera("iso");

    const seen = new Set<string>();
    const ordinals = new Map<string, number>();
    model.equipments.forEach((eq, index) => {
      seen.add(eq.id);
      const ordinal = (ordinals.get(eq.type) ?? 0) + 1;
      ordinals.set(eq.type, ordinal);
      this.syncEquipment(eq, index, equipmentCode(eq.type, ordinal));
    });
    for (const [id, entry] of this.entries) {
      if (seen.has(id)) continue;
      if (this.drag?.id === id) this.endDrag();
      this.scene.remove(entry.root);
      disposeTree(entry.root);
      this.entries.delete(id);
    }
    this.syncPipes();
    this.renderer.shadowMap.needsUpdate = true;
  }

  setSelected(id: string | null) {
    this.selectedId = id;
    this.syncHighlights();
  }

  setFindings(findings: AiFinding[]) {
    this.blocking = new Set(
      findings.flatMap((f) =>
        f.severity === "blocking" && f.targetId ? [f.targetId] : []
      )
    );
    this.syncHighlights();
  }

  setView(view: SceneView) {
    const qualityChanged = view.quality !== this.view.quality;
    this.view = view;
    if (qualityChanged) {
      this.sun.castShadow = view.quality === "high";
      this.renderer.shadowMap.needsUpdate = true;
      this.resize();
    }
    this.entries.forEach((entry) => this.applyView(entry));
    this.pipes.forEach((pipe) => {
      if (pipe.flow) pipe.flow.visible = view.flow;
    });
    this.syncHighlights();
  }

  setCamera(preset: CameraPreset) {
    const { w, l } = this.floorSize;
    // Step back on narrow panes and large floors so the whole farm stays framed.
    const k =
      Math.max(w / 14, l / 9, 0.5) * Math.max(1, 1.45 / this.camera.aspect);
    if (preset === "iso") this.camera.position.set(6.6 * k, 9.6 * k, 14 * k);
    if (preset === "top") this.camera.position.set(0, 17 * k, 0.01);
    if (preset === "front") this.camera.position.set(0, 2.6 * k, 15.5 * k);
    this.controls.target.set(
      0,
      preset === "front" ? 1.1 : 0.2,
      preset === "iso" ? 0.6 * k : 0
    );
    this.controls.update();
  }

  /** Floor position (model coordinates) under a screen point. */
  floorPointAt(clientX: number, clientY: number) {
    const hit = this.castToFloor(clientX, clientY);
    return hit
      ? this.clampToFloor(
          hit.x + this.floorSize.w / 2,
          hit.z + this.floorSize.l / 2
        )
      : null;
  }

  toPng() {
    // Read back in the same task as the draw, so no preserved buffer is needed.
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  dispose() {
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.timer.dispose();
    const dom = this.renderer.domElement;
    dom.removeEventListener("pointerdown", this.handleDown);
    dom.removeEventListener("pointermove", this.handleMove);
    dom.removeEventListener("pointerup", this.handleUp);
    dom.removeEventListener("pointercancel", this.handleCancel);
    this.controls.dispose();
    disposeTree(this.scene);
    this.kit.dispose();
    this.ground.dispose();
    this.selectedInk.dispose();
    this.blockingInk.dispose();
    this.environment?.dispose();
    this.sun.dispose();
    this.renderer.dispose();
    // Browsers cap live WebGL contexts, so release this one immediately.
    this.renderer.forceContextLoss();
    dom.remove();
  }

  // -------------------------------------------------------------------- sync

  private buildFloor(w: number, l: number) {
    if (this.floor) {
      this.scene.remove(this.floor);
      disposeTree(this.floor);
    }
    this.floorSize = { w, l };
    const a = new Assembly(this.kit);
    a.box(0, -0.06, 0, w, 0.12, l, this.kit.concrete);
    // Control joints every metre double as the design grid.
    for (let x = 0; x <= w + 1e-6; x += 1)
      a.box(x - w / 2, 0.002, 0, 0.018, 0.004, l, this.kit.seam);
    for (let z = 0; z <= l + 1e-6; z += 1)
      a.box(0, 0.002, z - l / 2, w, 0.004, 0.018, this.kit.seam);
    for (const s of [-1, 1]) {
      a.box(0, 0.004, s * (l / 2 - 0.05), w, 0.008, 0.06, this.kit.amber);
      a.box(s * (w / 2 - 0.05), 0.004, 0, 0.06, 0.008, l, this.kit.amber);
    }
    const floor = a.build();
    floor.children.forEach((child) => (child.castShadow = false));
    const ground = new T.Mesh(new T.PlaneGeometry(240, 240), this.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    floor.add(ground);
    this.scene.add(floor);
    this.floor = floor;

    const reach = Math.hypot(w, l) / 2 + 2;
    Object.assign(this.sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: 0.5,
      far: 60,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
  }

  private syncEquipment(eq: RasEquipment, index: number, code: string) {
    const signature = equipmentSignature(eq, code);
    let entry = this.entries.get(eq.id);
    if (entry && entry.signature !== signature) {
      this.scene.remove(entry.root);
      disposeTree(entry.root);
      this.entries.delete(eq.id);
      entry = undefined;
    }
    if (!entry) {
      const root = new T.Group();
      const model = buildEquipment(this.kit, eq, code);
      const { w, l, h, round, elevation } = equipmentSize(eq);
      const proxy = new T.Mesh(
        round
          ? new T.CylinderGeometry(w / 2, w / 2, h + elevation, 20)
          : new T.BoxGeometry(w, h + elevation, l)
      );
      proxy.position.y = (h + elevation) / 2;
      proxy.visible = false; // Raycaster ignores visibility, the renderer not.
      proxy.userData.equipmentId = eq.id;
      root.add(model.group, proxy);
      this.scene.add(root);
      entry = {
        eq,
        signature,
        root,
        model,
        proxy,
        label: null,
        labelKey: "",
        marker: null,
        markerKey: "",
      };
      this.entries.set(eq.id, entry);
      this.applyView(entry);
    }
    entry.eq = eq;
    entry.root.userData.title = `${index + 1}. ${eq.name}`;
    entry.root.rotation.y = (-eq.rotation * Math.PI) / 180;
    if (this.drag?.id !== eq.id) this.place(entry, eq.x, eq.y);
    this.syncHighlight(entry);
  }

  private place(entry: Entry, x: number, y: number) {
    entry.root.position.set(
      x - this.floorSize.w / 2,
      0,
      y - this.floorSize.l / 2
    );
  }

  private applyView(entry: Entry) {
    const { water, quality } = this.view;
    for (const object of entry.model.water)
      object.visible =
        water && (quality === "high" || !entry.model.decor.has(object));
  }

  private syncHighlights() {
    this.entries.forEach((entry) => this.syncHighlight(entry));
  }

  private syncHighlight(entry: Entry) {
    const { eq, root } = entry;
    const selected = this.selectedId === eq.id;
    const blocking = this.blocking.has(eq.id);
    const { w, l, h, round, elevation } = equipmentSize(eq);

    const title = root.userData.title as string;
    const labelKey = this.view.labels
      ? `${title}|${selected}|${blocking}`
      : "";
    if (labelKey !== entry.labelKey) {
      if (entry.label) {
        root.remove(entry.label);
        disposeTree(entry.label);
      }
      entry.label = labelKey ? createLabel(title, selected, blocking) : null;
      if (entry.label) {
        entry.label.position.y = elevation + h + 0.5;
        entry.label.userData.equipmentId = eq.id;
        root.add(entry.label);
      }
      entry.labelKey = labelKey;
    }

    const markerKey = selected || blocking ? `${selected}|${blocking}` : "";
    if (markerKey !== entry.markerKey) {
      if (entry.marker) {
        root.remove(entry.marker);
        disposeTree(entry.marker);
      }
      entry.marker = null;
      if (markerKey) {
        const ring = (gap: number, ink: T.Material) => {
          const geometry = round
            ? new T.RingGeometry(w / 2 + gap, w / 2 + gap + 0.06, 72)
            : createFrame(w + gap * 2, l + gap * 2, 0.06);
          const mesh = new T.Mesh(geometry.rotateX(-Math.PI / 2), ink);
          mesh.position.y = 0.02;
          return mesh;
        };
        entry.marker = ring(0.16, blocking ? this.blockingInk : this.selectedInk);
        if (blocking && selected) {
          const outer = ring(0.26, this.selectedInk);
          outer.position.y = 0;
          entry.marker.add(outer);
        }
        root.add(entry.marker);
      }
      entry.markerKey = markerKey;
    }
  }

  private syncPipes() {
    if (!this.model) return;
    const placed = new Map<string, Placed>();
    this.entries.forEach(({ eq, root }, id) =>
      placed.set(id, { eq, x: root.position.x, z: root.position.z })
    );
    const seen = new Set<string>();
    for (const route of routePipes(this.model.pipes, placed, this.floorSize)) {
      const id = route.pipe.id;
      seen.add(id);
      const current = this.pipes.get(id);
      if (current?.signature === route.signature) continue;
      if (current) this.removePipe(id, current);
      const next = buildPipe(this.kit, route);
      if (next.flow) next.flow.visible = this.view.flow;
      this.scene.add(next.group);
      this.pipes.set(id, next);
    }
    for (const [id, pipe] of this.pipes)
      if (!seen.has(id)) this.removePipe(id, pipe);
  }

  private removePipe(id: string, pipe: PipeModel) {
    this.scene.remove(pipe.group);
    disposeTree(pipe.group);
    this.pipes.delete(id);
  }

  // ------------------------------------------------------------------ pointer

  private aim(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(
      new T.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      ),
      this.camera
    );
  }

  private castToFloor(clientX: number, clientY: number) {
    this.aim(clientX, clientY);
    return this.raycaster.ray.intersectPlane(this.floorPlane, new T.Vector3());
  }

  private pick(clientX: number, clientY: number) {
    this.aim(clientX, clientY);
    const targets: T.Object3D[] = [];
    this.entries.forEach(({ proxy, label }) => {
      targets.push(proxy);
      if (label) targets.push(label);
    });
    const hit = this.raycaster.intersectObjects(targets, false)[0];
    return (hit?.object.userData.equipmentId as string | undefined) ?? null;
  }

  private clampToFloor(x: number, y: number) {
    const fit = (v: number, size: number) =>
      Math.round(
        Math.max(FLOOR_MARGIN, Math.min(size - FLOOR_MARGIN, v)) * 10
      ) / 10;
    return { x: fit(x, this.floorSize.w), y: fit(y, this.floorSize.l) };
  }

  private readonly handleDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY };
    if (!this.moveMode || !this.onMove || e.button !== 0 || this.drag) return;
    const id = this.pick(e.clientX, e.clientY);
    const entry = id ? this.entries.get(id) : undefined;
    const hit = this.castToFloor(e.clientX, e.clientY);
    if (!id || !entry || !hit) return;
    this.drag = {
      id,
      dx: entry.root.position.x - hit.x,
      dz: entry.root.position.z - hit.z,
      x: entry.eq.x,
      y: entry.eq.y,
      moved: false,
    };
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(e.pointerId);
    this.onSelect(id);
  };

  private readonly handleMove = (e: PointerEvent) => {
    const { drag } = this;
    const entry = drag && this.entries.get(drag.id);
    if (!drag || !entry) return;
    const hit = this.castToFloor(e.clientX, e.clientY);
    if (!hit) return;
    const { x, y } = this.clampToFloor(
      hit.x + drag.dx + this.floorSize.w / 2,
      hit.z + drag.dz + this.floorSize.l / 2
    );
    if (x === drag.x && y === drag.y) return;
    drag.x = x;
    drag.y = y;
    drag.moved = true;
    this.place(entry, x, y);
    this.pipesDirty = true;
  };

  private readonly handleUp = (e: PointerEvent) => {
    const { drag } = this;
    if (drag) {
      this.endDrag();
      if (drag.moved) this.onMove?.(drag.id, drag.x, drag.y);
      return;
    }
    if (Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6)
      return;
    const id = this.pick(e.clientX, e.clientY);
    if (id) this.onSelect(id);
  };

  private readonly handleCancel = () => {
    const entry = this.drag && this.entries.get(this.drag.id);
    this.endDrag();
    if (entry) {
      this.place(entry, entry.eq.x, entry.eq.y);
      this.pipesDirty = true;
    }
  };

  private endDrag() {
    this.drag = null;
    this.controls.enabled = true;
  }

  // --------------------------------------------------------------------- loop

  private resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      this.view.quality === "high" ? Math.min(window.devicePixelRatio, 2) : 1
    );
    this.renderer.setSize(w, h);
  }

  private readonly animate = (now: number) => {
    this.frameId = requestAnimationFrame(this.animate);
    this.timer.update(now);
    const time = this.timer.getElapsed();
    if (this.pipesDirty) {
      this.pipesDirty = false;
      this.syncPipes();
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.kit.clock.value = time;
    this.entries.forEach(({ model }) => model.tick.forEach((t) => t(time)));
    this.pipes.forEach((pipe) => pipe.tick(time));
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  };
}
