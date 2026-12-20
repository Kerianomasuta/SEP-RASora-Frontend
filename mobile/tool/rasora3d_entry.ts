import { CameraPreset, RasScene, SceneView } from "../../web/src/components/ras-viewer/three/RasScene";
import type { AiFinding, RasModel } from "../../web/src/types/ras";

interface BridgeMessage {
  type: "ready" | "select" | "error";
  id?: string;
  message?: string;
}

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
    RasoraChannel?: {
      postMessage: (message: string) => void;
    };
    RasoraBridge: {
      setModel: (model: RasModel) => void;
      setSelected: (id: string | null) => void;
      setFindings: (findings: AiFinding[]) => void;
      setView: (view: SceneView) => void;
      setCamera: (preset: CameraPreset) => void;
      isReady: () => boolean;
    };
  }
}

function postToHost(payload: BridgeMessage): void {
  const serialized = JSON.stringify(payload);
  try {
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(serialized);
      return;
    }
    window.RasoraChannel?.postMessage(serialized);
  } catch {
    // Ignore when opened standalone outside WebView
  }
}

function hasWebgl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

let scene: RasScene | null = null;
let ready = false;
let pendingModel: RasModel | null = null;
let pendingSelectedId: string | null | undefined;
let pendingFindings: AiFinding[] | null = null;
let pendingView: SceneView | null = null;
let pendingCamera: CameraPreset | null = null;

function flushPending(): void {
  if (!scene) return;
  if (pendingModel) {
    scene.setModel(pendingModel);
    pendingModel = null;
  }
  if (pendingView) {
    scene.setView(pendingView);
    pendingView = null;
  }
  if (pendingFindings) {
    scene.setFindings(pendingFindings);
    pendingFindings = null;
  }
  if (pendingSelectedId !== undefined) {
    scene.setSelected(pendingSelectedId);
    pendingSelectedId = undefined;
  }
  if (pendingCamera) {
    scene.setCamera(pendingCamera);
    pendingCamera = null;
  }
}

window.RasoraBridge = {
  setModel(model: RasModel) {
    if (!scene) {
      pendingModel = model;
      return;
    }
    scene.setModel(model);
  },
  setSelected(id: string | null) {
    if (!scene) {
      pendingSelectedId = id;
      return;
    }
    scene.setSelected(id);
  },
  setFindings(findings: AiFinding[]) {
    if (!scene) {
      pendingFindings = findings;
      return;
    }
    scene.setFindings(findings);
  },
  setView(view: SceneView) {
    if (!scene) {
      pendingView = view;
      return;
    }
    scene.setView(view);
  },
  setCamera(preset: CameraPreset) {
    if (!scene) {
      pendingCamera = preset;
      return;
    }
    scene.setCamera(preset);
  },
  isReady() {
    return ready;
  },
};

function mount(): void {
  const container = document.getElementById("scene-root");
  if (!container) {
    postToHost({ type: "error", message: "Missing #scene-root container" });
    return;
  }
  if (!hasWebgl()) {
    postToHost({ type: "error", message: "WebGL is unavailable in this WebView" });
    return;
  }
  try {
    scene = new RasScene(container);
    scene.onSelect = (id: string) => {
      postToHost({ type: "select", id });
    };
    ready = true;
    flushPending();
    postToHost({ type: "ready" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    postToHost({ type: "error", message: msg });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", mount, { once: true });
} else {
  mount();
}
