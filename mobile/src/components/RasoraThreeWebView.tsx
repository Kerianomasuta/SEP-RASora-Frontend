import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, View } from "react-native";
import { WebView as RawWebView, type WebViewMessageEvent } from "react-native-webview";
import { RASORA_3D_VIEWER_HTML } from "../assets/rasora3d/viewerHtml";
import type { CameraPreset, RasModel, ViewerQuality } from "../models";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { RasoraGlassSurface } from "./RasoraCard";

interface WebViewHandle {
  injectJavaScript: (script: string) => void;
}

const WebView = RawWebView as unknown as React.ComponentType<{
  ref?: React.Ref<WebViewHandle>;
  originWhitelist?: string[];
  source: { html: string };
  javaScriptEnabled?: boolean;
  domStorageEnabled?: boolean;
  allowsInlineMediaPlayback?: boolean;
  scrollEnabled?: boolean;
  bounces?: boolean;
  overScrollMode?: "always" | "content" | "never";
  nestedScrollEnabled?: boolean;
  style?: object;
  onLoadEnd?: () => void;
  onMessage?: (event: WebViewMessageEvent) => void;
  onError?: () => void;
}>;

interface RasoraThreeWebViewProps {
  model: RasModel;
  selectedEquipmentId: string | null;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
  showWater: boolean;
  showFlow: boolean;
  showLabels: boolean;
  quality: ViewerQuality;
  onSelectEquipment: (id: string) => void;
  onUnavailable: () => void;
}

/**
 * Embeds the exact Web Three.js `RasScene` engine offline via `react-native-webview`,
 * synchronized two-way with React Native state (`RasModel`, selection, camera preset, view flags).
 */
export function RasoraThreeWebView({
  model,
  selectedEquipmentId,
  cameraPreset,
  cameraResetNonce,
  showWater,
  showFlow,
  showLabels,
  quality,
  onSelectEquipment,
  onUnavailable,
}: RasoraThreeWebViewProps) {
  const webViewRef = useRef<WebViewHandle>(null);
  const [bridgeReady, setBridgeReady] = useState(false);
  const unavailableNotifiedRef = useRef(false);

  const notifyUnavailable = useCallback(() => {
    if (unavailableNotifiedRef.current) return;
    unavailableNotifiedRef.current = true;
    onUnavailable();
  }, [onUnavailable]);

  const runJs = useCallback((script: string) => {
    webViewRef.current?.injectJavaScript(`${script}; true;`);
  }, []);

  const pushModel = useCallback(() => {
    const jsonStr = JSON.stringify(model);
    runJs(`window.RasoraBridge && window.RasoraBridge.setModel(${jsonStr})`);
  }, [model, runJs]);

  const pushView = useCallback(() => {
    const jsonStr = JSON.stringify({
      water: showWater,
      flow: showFlow,
      labels: showLabels,
      quality,
    });
    runJs(`window.RasoraBridge && window.RasoraBridge.setView(${jsonStr})`);
  }, [showWater, showFlow, showLabels, quality, runJs]);

  const pushSelected = useCallback(() => {
    const arg = selectedEquipmentId ? JSON.stringify(selectedEquipmentId) : "null";
    runJs(`window.RasoraBridge && window.RasoraBridge.setSelected(${arg})`);
  }, [selectedEquipmentId, runJs]);

  const pushCamera = useCallback(() => {
    const arg = JSON.stringify(cameraPreset);
    runJs(`window.RasoraBridge && window.RasoraBridge.setCamera(${arg})`);
  }, [cameraPreset, runJs]);

  const pushAllState = useCallback(() => {
    pushModel();
    pushView();
    pushSelected();
    pushCamera();
  }, [pushModel, pushView, pushSelected, pushCamera]);

  useEffect(() => {
    if (!bridgeReady) return;
    pushModel();
  }, [bridgeReady, pushModel]);

  useEffect(() => {
    if (!bridgeReady) return;
    pushView();
  }, [bridgeReady, pushView]);

  useEffect(() => {
    if (!bridgeReady) return;
    pushSelected();
  }, [bridgeReady, pushSelected]);

  useEffect(() => {
    if (!bridgeReady) return;
    pushCamera();
  }, [bridgeReady, pushCamera, cameraResetNonce]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      try {
        const parsed = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          id?: string;
        };
        if (parsed.type === "ready") {
          setBridgeReady(true);
          pushAllState();
        } else if (parsed.type === "select" && parsed.id) {
          onSelectEquipment(parsed.id);
        } else if (parsed.type === "error") {
          notifyUnavailable();
        }
      } catch {
        // Ignore malformed bridge payloads
      }
    },
    [notifyUnavailable, onSelectEquipment, pushAllState]
  );

  // On web target, react-native-webview may not support inline WebGL cleanly
  useEffect(() => {
    if (Platform.OS === "web") {
      notifyUnavailable();
    }
  }, [notifyUnavailable]);

  if (Platform.OS === "web") {
    return null;
  }

  return (
    <View style={styles.container}>
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html: RASORA_3D_VIEWER_HTML }}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        style={styles.webview}
        onLoadEnd={pushAllState}
        onMessage={handleMessage}
        onError={notifyUnavailable}
      />

      {!bridgeReady && (
        <View style={styles.loadingOverlay} pointerEvents="none">
          <RasoraGlassSurface borderRadius={RasoraRadius.pill} style={styles.loadingPill}>
            <ActivityIndicator size="small" color={RasoraColors.brandPrimary} />
            <Text style={styles.loadingText}>Đang tải mô hình 3D WebGL...</Text>
          </RasoraGlassSurface>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: RasoraColors.webBg,
  },
  webview: {
    flex: 1,
    backgroundColor: RasoraColors.webBg,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: RasoraColors.webBg,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
});
