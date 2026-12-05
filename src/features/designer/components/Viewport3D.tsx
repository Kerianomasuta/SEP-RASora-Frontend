"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { AiFinding, EquipmentType, RasModel } from "@/types/ras";
import { EQUIPMENT_CATALOG } from "@/data/mockData";
import { Move, Download, Home, Orbit } from "lucide-react";

interface Viewport3DProps {
  model: RasModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  findings: AiFinding[];
  onDropNewEquipment?: (type: EquipmentType, x: number, y: number) => void;
  onMoveEquipment?: (id: string, x: number, y: number) => void;
  fullBleed?: boolean;
}

interface FlowParticle {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  progress: number;
  speed: number;
}

function createLabelSprite(
  title: string,
  isSelected: boolean,
  hasBlocking: boolean,
  palette: { accent: string; ink: string }
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 420;
  canvas.height = 100;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pill background
    const bgFill = hasBlocking
      ? "rgba(220, 38, 38, 0.95)"
      : isSelected
        ? palette.accent
        : "rgba(255, 255, 255, 0.95)";
    const borderStroke = hasBlocking
      ? "#FCA5A5"
      : isSelected
        ? palette.ink
        : "#CBD5E1";

    ctx.fillStyle = bgFill;
    ctx.strokeStyle = borderStroke;
    ctx.lineWidth = 4;

    const r = 28;
    const x = 12;
    const y = 10;
    const w = canvas.width - 24;
    const h = canvas.height - 20;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Equipment Name Only (No elevation)
    ctx.font = "800 34px Inter, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hasBlocking ? "#FFFFFF" : palette.ink;
    ctx.fillText(title, canvas.width / 2, canvas.height / 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const spriteMat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(1.9, 0.45, 1);
  sprite.renderOrder = 999;
  return sprite;
}

export default function Viewport3D({
  model,
  selectedId,
  onSelect,
  findings,
  onDropNewEquipment,
  onMoveEquipment,
  fullBleed = false,
}: Viewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const savedCameraPosRef = useRef<THREE.Vector3>(
    new THREE.Vector3(8.5, 11.5, 12.5)
  );
  const savedTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.4, 0));

  const [activeCam, setActiveCam] = useState<"iso" | "top" | "front">("iso");
  const [showWater, setShowWater] = useState(true);
  const [showFlow, setShowFlow] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [interactionMode, setInteractionMode] = useState<"orbit" | "move">(
    "orbit"
  );
  const [isDragOver, setIsDragOver] = useState(false);

  const interactionModeRef = useRef(interactionMode);
  interactionModeRef.current = interactionMode;
  const onMoveEquipmentRef = useRef(onMoveEquipment);
  onMoveEquipmentRef.current = onMoveEquipment;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const theme = getComputedStyle(container);
    const palette = {
      accent: theme.getPropertyValue("--color-aqua-300").trim(),
      ink: theme.getPropertyValue("--color-aqua-950").trim(),
    };
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    // 1. Crisp Pure White Whiteboard / Studio Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(fullBleed ? "#FFFFFF" : theme.getPropertyValue("--color-aqua-50").trim());

    // 2. Camera (preserve user angle across equipment edits)
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 200);
    camera.position.copy(savedCameraPosRef.current);
    cameraRef.current = camera;

    // 3. Renderer (preserveDrawingBuffer for PNG export)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    rendererRef.current = renderer;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // 4. Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(savedTargetRef.current);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 4;
    controls.maxDistance = 36;
    controls.update();
    controlsRef.current = controls;

    // 5. Clean Studio Lighting
    scene.add(new THREE.AmbientLight("#FFFFFF", 1.45));
    const dirLight = new THREE.DirectionalLight("#FFFFFF", 1.35);
    dirLight.position.set(10, 18, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    scene.add(dirLight);

    // 6. White Isometric Floor Tile Slab (1 cell = 1m)
    const floorW = model.floorWidthM;
    const floorL = model.floorLengthM;

    const slabGeo = new THREE.BoxGeometry(floorW, 0.18, floorL);
    const slabMat = new THREE.MeshStandardMaterial({
      color: "#F1F5F4",
      roughness: 0.7,
      metalness: 0.02,
    });
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(0, -0.09, 0);
    slab.receiveShadow = true;
    scene.add(slab);

    const gridHelper = new THREE.GridHelper(
      Math.max(floorW, floorL),
      Math.max(floorW, floorL),
      "#CBD5E1",
      "#DCE4E2"
    );
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    const toWorldX = (x: number) => x - floorW / 2;
    const toWorldZ = (y: number) => y - floorL / 2;

    const pickableMeshes: THREE.Object3D[] = [];
    const equipmentGroups = new Map<string, THREE.Group>();
    const waterMeshes: THREE.Mesh[] = [];
    const flowParticles: FlowParticle[] = [];

    // 7. Build 3D Equipment + Floating Name Labels
    model.equipments.forEach((eq, index) => {
      const group = new THREE.Group();
      group.position.set(toWorldX(eq.x), 0, toWorldZ(eq.y));
      group.rotation.y = (-eq.rotation * Math.PI) / 180;
      group.userData = { equipmentId: eq.id };
      equipmentGroups.set(eq.id, group);

      const isSelected = selectedId === eq.id;
      const hasBlocking = findings.some(
        (f) => f.targetId === eq.id && f.severity === "blocking"
      );

      // Elevation Base Pad
      if (
        eq.elevation > 0.01 ||
        eq.type === "water_pump" ||
        eq.type === "aerator"
      ) {
        const padH = Math.max(0.08, eq.elevation);
        const pedGeo = new THREE.BoxGeometry(
          eq.width * 1.05,
          padH,
          eq.length * 1.05
        );
        const pedMat = new THREE.MeshStandardMaterial({
          color:
            eq.type === "water_pump" || eq.type === "aerator"
              ? "#1E293B"
              : "#CBD5E1",
          roughness: 0.7,
        });
        const pedMesh = new THREE.Mesh(pedGeo, pedMat);
        pedMesh.position.y = padH / 2;
        pedMesh.castShadow = true;
        pedMesh.receiveShadow = true;
        group.add(pedMesh);
      }

      const baseY = eq.elevation;

      if (
        eq.type === "round_tank" ||
        eq.type === "nursery_tank" ||
        eq.type === "pump_sump" ||
        eq.type === "settling_basin" ||
        eq.type === "oxygen_cone"
      ) {
        const radius = eq.width / 2;
        const topRadius =
          eq.type === "oxygen_cone" ? radius * 0.45 : radius;
        const bottomRadius =
          eq.type === "settling_basin" ? radius * 0.6 : radius;

        const shellGeo = new THREE.CylinderGeometry(
          topRadius,
          bottomRadius,
          eq.height,
          40
        );
        const shellMat = new THREE.MeshPhysicalMaterial({
          color: hasBlocking
            ? "#EF4444"
            : eq.type === "settling_basin"
              ? "#2D6A4F"
              : eq.type === "oxygen_cone"
                ? "#0284C7"
                : "#94A3B8",
          roughness: 0.25,
          transparent: true,
          opacity: eq.type === "settling_basin" ? 0.88 : 0.38,
          side: THREE.DoubleSide,
        });
        const shellMesh = new THREE.Mesh(shellGeo, shellMat);
        shellMesh.position.y = baseY + eq.height / 2;
        shellMesh.castShadow = true;
        shellMesh.userData = { equipmentId: eq.id };
        group.add(shellMesh);
        pickableMeshes.push(shellMesh);

        // Aqua Water inside Tank
        if (showWater && eq.waterLevel > 0.05) {
          const wLevel = Math.min(eq.height * 0.92, eq.waterLevel);
          const waterGeo = new THREE.CylinderGeometry(
            topRadius * 0.94,
            bottomRadius * 0.94,
            wLevel,
            36
          );
          const waterMat = new THREE.MeshPhysicalMaterial({
            color: "#5BB5D5",
            transparent: true,
            opacity: 0.72,
            roughness: 0.12,
          });
          const waterMesh = new THREE.Mesh(waterGeo, waterMat);
          waterMesh.position.y = baseY + wLevel / 2;
          group.add(waterMesh);
          waterMeshes.push(waterMesh);
        }

        // Center Drain Dot
        const drainGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16);
        const drainMat = new THREE.MeshBasicMaterial({ color: "#184A38" });
        const drain = new THREE.Mesh(drainGeo, drainMat);
        drain.position.y = baseY + 0.04;
        group.add(drain);
      } else if (eq.type === "biofilter" || eq.type === "degassing_tower") {
        const radius = eq.width / 2;
        const cylGeo = new THREE.CylinderGeometry(
          radius,
          radius,
          eq.height,
          32
        );
        const cylMat = new THREE.MeshStandardMaterial({
          color: "#2D6A4F",
          roughness: 0.35,
        });
        const cyl = new THREE.Mesh(cylGeo, cylMat);
        cyl.position.y = baseY + eq.height / 2;
        cyl.castShadow = true;
        cyl.userData = { equipmentId: eq.id };
        group.add(cyl);
        pickableMeshes.push(cyl);
      } else if (eq.type === "water_pump") {
        const bodyGeo = new THREE.BoxGeometry(eq.width, eq.height, eq.length);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: "#EAB308",
          roughness: 0.3,
          metalness: 0.2,
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = baseY + 0.08 + eq.height / 2;
        body.castShadow = true;
        body.userData = { equipmentId: eq.id };
        group.add(body);
        pickableMeshes.push(body);
      } else if (eq.type === "aerator") {
        const bodyGeo = new THREE.BoxGeometry(eq.width, eq.height, eq.length);
        const bodyMat = new THREE.MeshStandardMaterial({
          color: "#3898EC",
          roughness: 0.3,
        });
        const body = new THREE.Mesh(bodyGeo, bodyMat);
        body.position.y = baseY + 0.08 + eq.height / 2;
        body.castShadow = true;
        body.userData = { equipmentId: eq.id };
        group.add(body);
        pickableMeshes.push(body);
      } else {
        const cat = EQUIPMENT_CATALOG.find((c) => c.type === eq.type);
        const boxGeo = new THREE.BoxGeometry(eq.width, eq.height, eq.length);
        const boxMat = new THREE.MeshStandardMaterial({
          color: cat?.accentColor ?? "#2E9E8F",
          roughness: 0.35,
          transparent: true,
          opacity: 0.85,
        });
        const box = new THREE.Mesh(boxGeo, boxMat);
        box.position.y = baseY + eq.height / 2;
        box.castShadow = true;
        box.userData = { equipmentId: eq.id };
        group.add(box);
        pickableMeshes.push(box);
      }

      // Floating 3D Name Tag above every equipment (When showLabels is enabled)
      if (showLabels) {
        const tagSprite = createLabelSprite(
          `${index + 1}. ${eq.name}`,
          isSelected,
          hasBlocking,
          palette
        );
        tagSprite.position.set(0, baseY + eq.height + 0.45, 0);
        tagSprite.userData = { equipmentId: eq.id };
        group.add(tagSprite);
        pickableMeshes.push(tagSprite);
      }

      // Selection Ring around Selected Tank
      if (isSelected || hasBlocking) {
        const ringRadius = Math.max(eq.width, eq.length) * 0.58;
        const ringGeo = new THREE.RingGeometry(
          ringRadius,
          ringRadius + 0.07,
          40
        );
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: hasBlocking ? "#DC2626" : palette.ink,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.02;
        group.add(ring);
      }

      scene.add(group);
    });

    // 8. Orthogonal/Clean 3D Pipes & Flow Dots
    model.pipes.forEach((pipe) => {
      const from = model.equipments.find((e) => e.id === pipe.fromId);
      const to = model.equipments.find((e) => e.id === pipe.toId);
      if (!from || !to) return;

      const yPipe = 0.22;
      const p1 = new THREE.Vector3(toWorldX(from.x), yPipe, toWorldZ(from.y));
      const pMid = new THREE.Vector3(toWorldX(to.x), yPipe, toWorldZ(from.y));
      const p3 = new THREE.Vector3(toWorldX(to.x), yPipe, toWorldZ(to.y));

      const curve = new THREE.CatmullRomCurve3([p1, pMid, p3]);
      const radius = 0.045;
      const tubeGeo = new THREE.TubeGeometry(curve, 20, radius, 12, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: "#3898EC",
        roughness: 0.3,
      });
      scene.add(new THREE.Mesh(tubeGeo, tubeMat));

      if (showFlow) {
        const sphereGeo = new THREE.SphereGeometry(0.07, 10, 10);
        const sphereMat = new THREE.MeshBasicMaterial({ color: "#E0F2FE" });
        const droplet = new THREE.Mesh(sphereGeo, sphereMat);
        scene.add(droplet);
        flowParticles.push({
          mesh: droplet,
          curve,
          progress: Math.random(),
          speed: 0.006,
        });
      }
    });

    // 9. Raycasting Click-to-Select & Direct 3D Floor Drag-to-Move
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragIntersect = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    let draggingEqId: string | null = null;
    let draggingGroup: THREE.Group | null = null;
    let dragOffsetX = 0;
    let dragOffsetZ = 0;

    const getFloorPoint = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.ray.intersectPlane(floorPlane, dragIntersect);
      return hit ? dragIntersect.clone() : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;

      if (interactionModeRef.current === "move" && onMoveEquipmentRef.current) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickableMeshes, false);
        if (hits.length > 0) {
          const eqId = hits[0].object.userData?.equipmentId as
            | string
            | undefined;
          if (eqId) {
            const grp = equipmentGroups.get(eqId);
            const floorHit = getFloorPoint(e.clientX, e.clientY);
            if (grp && floorHit) {
              draggingEqId = eqId;
              draggingGroup = grp;
              dragOffsetX = grp.position.x - floorHit.x;
              dragOffsetZ = grp.position.z - floorHit.z;
              controls.enabled = false;
              onSelect(eqId);
            }
          }
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingEqId || !draggingGroup) return;
      const floorHit = getFloorPoint(e.clientX, e.clientY);
      if (!floorHit) return;
      const rawX = floorHit.x + dragOffsetX + floorW / 2;
      const rawY = floorHit.z + dragOffsetZ + floorL / 2;
      const clampedX = Math.max(0.8, Math.min(floorW - 0.8, rawX));
      const clampedY = Math.max(0.8, Math.min(floorL - 0.8, rawY));
      draggingGroup.position.set(toWorldX(clampedX), 0, toWorldZ(clampedY));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (draggingEqId && draggingGroup) {
        const finalX =
          Math.round((draggingGroup.position.x + floorW / 2) * 10) / 10;
        const finalY =
          Math.round((draggingGroup.position.z + floorL / 2) * 10) / 10;
        const movedId = draggingEqId;
        draggingEqId = null;
        draggingGroup = null;
        controls.enabled = true;
        savedCameraPosRef.current.copy(camera.position);
        savedTargetRef.current.copy(controls.target);
        onMoveEquipmentRef.current?.(movedId, finalX, finalY);
        return;
      }

      savedCameraPosRef.current.copy(camera.position);
      savedTargetRef.current.copy(controls.target);

      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickableMeshes, false);
      if (hits.length > 0) {
        const eqId = hits[0].object.userData?.equipmentId;
        if (eqId) onSelect(eqId);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      // Keep the floor in frame when the editor narrows or enters split view.
      if (onMoveEquipmentRef.current) camera.zoom = Math.min(1, camera.aspect / 1.4);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let frameId = 0;
    let clock = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      clock += 0.025;
      waterMeshes.forEach((wm, idx) => {
        wm.scale.y = 1 + Math.sin(clock + idx) * 0.01;
      });
      flowParticles.forEach((fp) => {
        fp.progress = (fp.progress + fp.speed) % 1;
        fp.mesh.position.copy(fp.curve.getPointAt(fp.progress));
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      savedCameraPosRef.current.copy(camera.position);
      savedTargetRef.current.copy(controls.target);
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
    };
  }, [
    model,
    selectedId,
    findings,
    showWater,
    showFlow,
    showLabels,
    fullBleed,
    onSelect,
  ]);

  const setCameraPreset = (preset: "iso" | "top" | "front") => {
    setActiveCam(preset);
    if (!cameraRef.current || !controlsRef.current) return;
    if (preset === "iso") cameraRef.current.position.set(8.5, 11.5, 12.5);
    if (preset === "top") cameraRef.current.position.set(0, 17, 0.01);
    if (preset === "front") cameraRef.current.position.set(0, 2.5, 15.5);
    controlsRef.current.target.set(0, 0.4, 0);
    controlsRef.current.update();
    savedCameraPosRef.current.copy(cameraRef.current.position);
    savedTargetRef.current.copy(controlsRef.current.target);
  };

  const handleDropOn3D = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!onDropNewEquipment) return;
    const eqType = e.dataTransfer.getData(
      "application/ras-equipment"
    ) as EquipmentType;
    if (!eqType) return;

    let dropX = Number((model.floorWidthM / 2).toFixed(1));
    let dropY = Number((model.floorLengthM / 2).toFixed(1));

    if (cameraRef.current && rendererRef.current) {
      const rect = rendererRef.current.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const rc = new THREE.Raycaster();
      rc.setFromCamera(ndc, cameraRef.current);
      const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const hit = new THREE.Vector3();
      if (rc.ray.intersectPlane(floorPlane, hit)) {
        dropX =
          Math.round(
            Math.max(
              0.8,
              Math.min(model.floorWidthM - 0.8, hit.x + model.floorWidthM / 2)
            ) * 10
          ) / 10;
        dropY =
          Math.round(
            Math.max(
              0.8,
              Math.min(model.floorLengthM - 0.8, hit.z + model.floorLengthM / 2)
            ) * 10
          ) / 10;
      }
    }

    onDropNewEquipment(eqType, dropX, dropY);
  };

  const handleExportPng = () => {
    if (!rendererRef.current) return;
    const url = rendererRef.current.domElement.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `${model.id}-3d.png`;
    a.click();
  };

  return (
    <div
      className={`designer-viewport relative w-full h-full overflow-hidden select-none transition-all ${
        fullBleed ? "bg-white" : "bg-aqua-50"
      } ${isDragOver ? "ring-4 ring-inset ring-aqua-600/50" : ""}`}
      onDragOver={(e) => {
        if (!onDropNewEquipment) return;
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDragOver(false);
      }}
      onDrop={handleDropOn3D}
    >
      {/* Drag-over Drop Banner */}
      {isDragOver && onDropNewEquipment && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-1.5 rounded-full bg-aqua-300 text-aqua-950 text-xs font-bold shadow-lg border border-aqua-600 ras-animate-in">
          Thả thiết bị để đặt xuống mặt sàn 3D
        </div>
      )}

      {/* Top Sub-Header inside Viewport */}
      <div className="viewport-camera absolute top-3.5 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="ras-glass border border-aqua-line rounded-2xl px-3.5 py-2 shadow-xs leading-tight">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-aqua-950">
            <span className="w-2 h-2 rounded-full bg-aqua-600" />
            {onMoveEquipment ? "Mặt bằng nước ngọt" : "LIVE 3D (Nước Ngọt)"}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
            {onMoveEquipment ? "" : "WebGL · "}1 ô = 1 m ·{" "}
            {interactionMode === "move"
              ? "Đang bật kéo thả thiết bị trên sàn"
              : showLabels
                ? "Đang bật nhãn tên"
                : "Đang ẩn nhãn tên"}
          </div>
        </div>

        {/* Camera Segmented Pill: Phối cảnh | Từ trên | Mặt đứng | Home */}
        <div className="flex items-center gap-1 ras-glass border border-aqua-line rounded-2xl p-1 shadow-sm pointer-events-auto">
          <button
            type="button"
            onClick={() => setCameraPreset("iso")}
            aria-pressed={activeCam === "iso"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "iso"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Phối cảnh
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("top")}
            aria-pressed={activeCam === "top"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "top"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Từ trên
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("front")}
            aria-pressed={activeCam === "front"}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeCam === "front"
                ? "bg-aqua-100 text-aqua-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
            }`}
          >
            Mặt đứng
          </button>
          <button
            type="button"
            onClick={() => setCameraPreset("iso")}
            title="Về góc chuẩn"
            className="p-1.5 rounded-xl text-slate-500 hover:text-aqua-700 hover:bg-aqua-100/70 transition cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Three.js Canvas */}
      <div
        ref={containerRef}
        className={`w-full h-full ${
          interactionMode === "move"
            ? "cursor-move"
            : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* Bottom Floating Control Pill */}
      <div className="viewport-actions absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 ras-glass border border-aqua-line rounded-2xl p-1.5 shadow-md">
        {onMoveEquipment ? (
          <>
            <button
              type="button"
              onClick={() => setInteractionMode("orbit")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                interactionMode === "orbit"
                  ? "bg-aqua-100 text-aqua-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Orbit className="w-3.5 h-3.5" />
              Xoay 3D
            </button>
            <button
              type="button"
              onClick={() => setInteractionMode("move")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                interactionMode === "move"
                  ? "bg-aqua-300 text-aqua-950 shadow-xs"
                  : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              Kéo thiết bị
            </button>
          </>
        ) : (
          <span className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-slate-600">
            <Move className="w-3.5 h-3.5 text-aqua-700" />
            Xoay / Di chuyển
          </span>
        )}
        <div className="w-px h-4 bg-aqua-line" />
        <button
          type="button"
          onClick={() => setShowLabels((v) => !v)}
          aria-pressed={showLabels}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showLabels
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Nhãn tên
        </button>
        <button
          type="button"
          onClick={() => setShowWater((v) => !v)}
          aria-pressed={showWater}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showWater
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Nước
        </button>
        <button
          type="button"
          onClick={() => setShowFlow((v) => !v)}
          aria-pressed={showFlow}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
            showFlow
              ? "bg-aqua-300 text-aqua-950 shadow-xs"
              : "text-slate-600 hover:bg-aqua-100/70 hover:text-aqua-700"
          }`}
        >
          Dòng chảy
        </button>
        <div className="w-px h-4 bg-aqua-line" />
        <button
          type="button"
          onClick={handleExportPng}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-aqua-700 hover:bg-aqua-100 transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Ảnh
        </button>
      </div>
    </div>
  );
}
