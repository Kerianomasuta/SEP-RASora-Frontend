import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowDownToLine,
  Box,
  CheckCircle2,
  Droplets,
  Gauge,
  Home,
  Layers,
  Maximize2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react-native";
import type { CameraPreset, RasEquipment, RasModel, ViewerQuality } from "../models";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { calcEquipmentWaterVolume, formatDecimal } from "../utils/formatters";
import { Plan2DCanvas } from "./Plan2DCanvas";
import { RasoraCard, RasoraGlassSurface } from "./RasoraCard";
import { RasoraThreeWebView } from "./RasoraThreeWebView";

type DrawingViewMode = "3d" | "2d";

interface RasoraDrawingViewportProps {
  model: RasModel;
  selectedEquipmentId: string | null;
  onSelectEquipment: (id: string) => void;
  isFullscreenView?: boolean;
}

export function RasoraDrawingViewport({
  model,
  selectedEquipmentId,
  onSelectEquipment,
  isFullscreenView = false,
}: RasoraDrawingViewportProps) {
  const [viewMode, setViewMode] = useState<DrawingViewMode>("3d");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("iso");
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [zoom2D, setZoom2D] = useState(1.0);

  const [showLabels, setShowLabels] = useState(true);
  const [showWater, setShowWater] = useState(true);
  const [showFlow, setShowFlow] = useState(true);
  const [showPipes, setShowPipes] = useState(true);
  const [quality, setQuality] = useState<ViewerQuality>("high");
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const isPlan2D = viewMode === "2d";
  const useThreeWebView = !isPlan2D && !webglUnavailable;

  const selectedEq: RasEquipment = useMemo(() => {
    return (
      model.equipments.find((e) => e.id === selectedEquipmentId) ??
      model.equipments[0]
    );
  }, [model.equipments, selectedEquipmentId]);

  const waterVol = calcEquipmentWaterVolume(selectedEq);

  const handleSwitchMode = (mode: DrawingViewMode) => {
    setViewMode(mode);
    if (mode === "2d") {
      setZoom2D(1.0);
    } else {
      setCameraPreset("iso");
    }
  };

  const handleSelectCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraResetNonce((n) => n + 1);
  };

  const handleResetView = () => {
    if (isPlan2D || !useThreeWebView) {
      setZoom2D(1.0);
    } else {
      handleSelectCamera("iso");
    }
  };

  return (
    <>
      <RasoraCard padding={0} borderRadius={RasoraRadius.lg} shadowLevel="md">
        {/* Top Toolbar */}
        <View style={styles.toolbar}>
          <View style={styles.toolbarHeaderRow}>
            <View style={styles.titleWrap}>
              <View style={styles.liveDot} />
              <Text numberOfLines={1} style={styles.toolbarTitle}>
                {isPlan2D
                  ? `Mặt bằng 2D · ${model.equipments.length} thiết bị`
                  : `Mô hình 3D · ${model.equipments.length} thiết bị`}
              </Text>
            </View>

            <View style={styles.modeSwitchWrap}>
              <Pressable
                onPress={() => handleSwitchMode("3d")}
                style={[styles.modeChip, !isPlan2D && styles.modeChipActive]}
              >
                <Box
                  size={13}
                  color={!isPlan2D ? RasoraColors.textPrimary : RasoraColors.textMuted}
                />
                <Text style={[styles.modeChipText, !isPlan2D && styles.modeChipTextActive]}>
                  3D
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleSwitchMode("2d")}
                style={[styles.modeChip, isPlan2D && styles.modeChipActive]}
              >
                <Layers
                  size={13}
                  color={isPlan2D ? RasoraColors.textPrimary : RasoraColors.textMuted}
                />
                <Text style={[styles.modeChipText, isPlan2D && styles.modeChipTextActive]}>
                  2D
                </Text>
              </Pressable>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.toolsRow}
          >
            {(!useThreeWebView || isPlan2D) && (
              <>
                <Pressable
                  onPress={() => setZoom2D((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  style={styles.toolBtn}
                  accessibilityLabel="Phóng to"
                >
                  <ZoomIn size={15} color={RasoraColors.brandPrimary} />
                </Pressable>
                <Pressable
                  onPress={() => setZoom2D((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                  style={styles.toolBtn}
                  accessibilityLabel="Thu nhỏ"
                >
                  <ZoomOut size={15} color={RasoraColors.brandPrimary} />
                </Pressable>
              </>
            )}

            <Pressable
              onPress={handleResetView}
              style={styles.toolBtn}
              accessibilityLabel="Về góc chuẩn"
            >
              <Home size={15} color={RasoraColors.brandPrimary} />
            </Pressable>

            {!isFullscreenView && (
              <Pressable
                onPress={() => setFullscreenOpen(true)}
                style={styles.toolBtn}
                accessibilityLabel="Mở toàn màn hình"
              >
                <Maximize2 size={15} color={RasoraColors.brandPrimary} />
              </Pressable>
            )}
          </ScrollView>
        </View>

        {/* Canvas Area */}
        <View style={[styles.canvasArea, { height: isFullscreenView ? 460 : 340 }]}>
          {useThreeWebView ? (
            <RasoraThreeWebView
              model={model}
              selectedEquipmentId={selectedEquipmentId}
              cameraPreset={cameraPreset}
              cameraResetNonce={cameraResetNonce}
              showWater={showWater}
              showFlow={showFlow}
              showLabels={showLabels}
              quality={quality}
              onSelectEquipment={onSelectEquipment}
              onUnavailable={() => setWebglUnavailable(true)}
            />
          ) : (
            <Plan2DCanvas
              model={model}
              selectedEquipmentId={selectedEquipmentId}
              showLabels={showLabels}
              showWater={showWater}
              showFlow={showFlow}
              showPipes={showPipes}
              zoom={zoom2D}
              onSelectEquipment={onSelectEquipment}
            />
          )}

          {/* Top-left live indicator */}
          <View pointerEvents="none" style={styles.topLeftOverlay}>
            <RasoraGlassSurface style={styles.liveCard}>
              <View style={styles.liveRow}>
                <View style={styles.liveIndicatorDot} />
                <Text style={styles.liveLabel}>
                  {isPlan2D || webglUnavailable ? "Mặt bằng 2D" : "LIVE 3D (Nước Ngọt)"}
                </Text>
              </View>
              <Text style={styles.liveMeta}>
                {isPlan2D || webglUnavailable
                  ? "CAD · 1 ô = 1 m"
                  : `WebGL · 1 ô = 1 m · ${showLabels ? "Đang bật nhãn tên" : "Đang ẩn nhãn"}`}
              </Text>
            </RasoraGlassSurface>
          </View>

          {/* Top-right camera presets (3D mode) */}
          {useThreeWebView && (
            <View style={styles.topRightOverlay}>
              <RasoraGlassSurface style={styles.cameraBar}>
                {(
                  [
                    ["Phối cảnh", "iso"],
                    ["Từ trên", "top"],
                    ["Mặt đứng", "front"],
                  ] as const
                ).map(([label, preset]) => {
                  const active = cameraPreset === preset;
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => handleSelectCamera(preset)}
                      style={[styles.cameraBtn, active && styles.cameraBtnActive]}
                    >
                      <Text style={[styles.cameraBtnText, active && styles.cameraBtnTextActive]}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </RasoraGlassSurface>
            </View>
          )}

          {/* Bottom layer toggle pills */}
          <View style={styles.bottomOverlay} pointerEvents="box-none">
            <RasoraGlassSurface fillAlpha={0.94} style={styles.layerBar}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.layerRow}
              >
                <LayerPill
                  label="Nhãn tên"
                  active={showLabels}
                  onPress={() => setShowLabels((v) => !v)}
                />
                <LayerPill
                  label="Nước"
                  active={showWater}
                  onPress={() => setShowWater((v) => !v)}
                />
                <LayerPill
                  label="Dòng chảy"
                  active={showFlow}
                  onPress={() => setShowFlow((v) => !v)}
                />
                {!useThreeWebView && (
                  <LayerPill
                    label="Đường ống"
                    active={showPipes}
                    onPress={() => setShowPipes((v) => !v)}
                  />
                )}
                {!isPlan2D && (
                  <LayerPill
                    label={quality === "high" ? "Đẹp" : "Nhẹ"}
                    active={quality === "high"}
                    icon={
                      <Gauge
                        size={12}
                        color={
                          quality === "high"
                            ? RasoraColors.textPrimary
                            : RasoraColors.textMuted
                        }
                      />
                    }
                    onPress={() => setQuality((q) => (q === "high" ? "light" : "high"))}
                  />
                )}
              </ScrollView>
            </RasoraGlassSurface>
          </View>
        </View>

        {/* Equipment Chip Strip */}
        <View style={styles.chipStrip}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipStripContent}
          >
            {model.equipments.map((eq) => {
              const isSelected = eq.id === selectedEq.id;
              return (
                <Pressable
                  key={eq.id}
                  onPress={() => onSelectEquipment(eq.id)}
                  style={[styles.eqChip, isSelected && styles.eqChipActive]}
                >
                  <View style={[styles.eqDot, { backgroundColor: eq.accentColor }]} />
                  <Text style={[styles.eqChipText, isSelected && styles.eqChipTextActive]}>
                    {eq.code} · {eq.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Technical Inspector */}
        <View style={styles.inspector}>
          <View style={styles.inspectorHeader}>
            <View style={styles.codePill}>
              <Text style={styles.codePillText}>{selectedEq.code}</Text>
            </View>
            <Text style={styles.inspectorName} numberOfLines={1}>
              {selectedEq.name}
            </Text>
            <Text style={styles.inspectorSku}>{selectedEq.sku}</Text>
          </View>

          <Text style={styles.inspectorSpecs}>{selectedEq.specs}</Text>

          <View style={styles.metricsWrap}>
            <InspectorMetric
              icon={<Droplets size={12.5} color={RasoraColors.brandPrimary} />}
              label={
                waterVol > 0
                  ? `Thể tích nước: ${formatDecimal(waterVol, 2)} m³`
                  : "Thiết bị khô"
              }
            />
            <InspectorMetric
              icon={<ArrowDownToLine size={12.5} color={RasoraColors.brandPrimary} />}
              label={`Cao độ đáy: +${selectedEq.elevation.toFixed(2)}m`}
            />
            {selectedEq.powerW > 0 && (
              <InspectorMetric
                icon={<Zap size={12.5} color={RasoraColors.brandPrimary} />}
                label={`Công suất: ${selectedEq.powerW} W`}
              />
            )}
          </View>

          <View style={styles.flowInfoRow}>
            <CheckCircle2 size={14} color={RasoraColors.success} />
            <Text style={styles.flowInfoText}>{selectedEq.flowInfo}</Text>
          </View>
        </View>
      </RasoraCard>

      {/* Fullscreen Modal */}
      {!isFullscreenView && (
        <Modal
          visible={fullscreenOpen}
          animationType="slide"
          onRequestClose={() => setFullscreenOpen(false)}
        >
          <SafeAreaView style={styles.fullscreenSafe}>
            <View style={styles.fullscreenHeader}>
              <Pressable
                onPress={() => setFullscreenOpen(false)}
                style={styles.fullscreenCloseBtn}
                hitSlop={8}
              >
                <X size={20} color={RasoraColors.textPrimary} />
              </Pressable>
              <Text numberOfLines={1} style={styles.fullscreenTitle}>
                {model.name}
              </Text>
            </View>
            <ScrollView contentContainerStyle={styles.fullscreenBody}>
              <RasoraDrawingViewport
                model={model}
                selectedEquipmentId={selectedEquipmentId}
                onSelectEquipment={onSelectEquipment}
                isFullscreenView
              />
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

function LayerPill({
  label,
  active,
  icon,
  onPress,
}: {
  label: string;
  active: boolean;
  icon?: React.ReactNode;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.layerPill, active && styles.layerPillActive]}>
      {icon}
      <Text style={[styles.layerPillText, active && styles.layerPillTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function InspectorMetric({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <View style={styles.metricChip}>
      {icon}
      <Text style={styles.metricChipText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    backgroundColor: RasoraColors.surfaceCard,
    borderTopLeftRadius: RasoraRadius.lg,
    borderTopRightRadius: RasoraRadius.lg,
    borderBottomWidth: 1,
    borderBottomColor: RasoraColors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  toolbarHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  titleWrap: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 6,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: RasoraColors.aqua300,
    borderWidth: 2,
    borderColor: RasoraColors.brandPrimary,
  },
  toolbarTitle: {
    fontSize: 12.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    flexShrink: 1,
  },
  modeSwitchWrap: {
    flexDirection: "row",
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 3,
    gap: 2,
  },
  modeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  modeChipActive: {
    backgroundColor: RasoraColors.aqua300,
  },
  modeChipText: {
    fontSize: 11,
    fontWeight: "800",
    color: RasoraColors.textMuted,
  },
  modeChipTextActive: {
    color: RasoraColors.textPrimary,
  },
  toolsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  toolBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: RasoraColors.aqua50,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  canvasArea: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: RasoraColors.webBg,
  },
  topLeftOverlay: {
    position: "absolute",
    top: 10,
    left: 10,
  },
  liveCard: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  liveRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  liveIndicatorDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: RasoraColors.aqua600,
  },
  liveLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  liveMeta: {
    ...monoTextStyle(9.5, "600", RasoraColors.textMuted),
    marginTop: 1,
  },
  topRightOverlay: {
    position: "absolute",
    top: 8,
    right: 10,
  },
  cameraBar: {
    flexDirection: "row",
    padding: 3,
    gap: 2,
  },
  cameraBtn: {
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 8,
  },
  cameraBtnActive: {
    backgroundColor: RasoraColors.aqua100,
  },
  cameraBtnText: {
    fontSize: 10.5,
    fontWeight: "600",
    color: RasoraColors.textMuted,
  },
  cameraBtnTextActive: {
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
  },
  bottomOverlay: {
    position: "absolute",
    bottom: 10,
    left: 10,
    right: 10,
    alignItems: "center",
  },
  layerBar: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    maxWidth: "100%",
  },
  layerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  layerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  layerPillActive: {
    backgroundColor: RasoraColors.aqua300,
  },
  layerPillText: {
    fontSize: 10.5,
    fontWeight: "700",
    color: RasoraColors.textMuted,
  },
  layerPillTextActive: {
    color: RasoraColors.textPrimary,
  },
  chipStrip: {
    backgroundColor: RasoraColors.aqua50,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingVertical: 8,
  },
  chipStripContent: {
    paddingHorizontal: 10,
    gap: 6,
  },
  eqChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: RasoraColors.surfaceCard,
    borderRadius: RasoraRadius.sm,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  eqChipActive: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.brandPrimary,
    borderWidth: 1.4,
  },
  eqDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  eqChipText: {
    fontSize: 11,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
  },
  eqChipTextActive: {
    fontWeight: "800",
  },
  inspector: {
    padding: 12,
    backgroundColor: RasoraColors.surfaceCard,
    borderBottomLeftRadius: RasoraRadius.lg,
    borderBottomRightRadius: RasoraRadius.lg,
    gap: 6,
  },
  inspectorHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  codePill: {
    backgroundColor: RasoraColors.aqua300,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  codePillText: {
    ...monoTextStyle(11, "800", RasoraColors.textPrimary),
  },
  inspectorName: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  inspectorSku: {
    ...monoTextStyle(10.5, "600", RasoraColors.brandPrimary),
  },
  inspectorSpecs: {
    fontSize: 12,
    color: RasoraColors.textSecondary,
    fontWeight: "500",
  },
  metricsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  metricChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  metricChipText: {
    ...monoTextStyle(10.5, "600", RasoraColors.textSecondary),
  },
  flowInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  flowInfoText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "600",
    color: RasoraColors.brandPrimary,
  },
  fullscreenSafe: {
    flex: 1,
    backgroundColor: RasoraColors.surfaceCanvas,
  },
  fullscreenHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: RasoraColors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: RasoraColors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  fullscreenCloseBtn: {
    padding: 4,
  },
  fullscreenTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  fullscreenBody: {
    padding: 12,
  },
});
