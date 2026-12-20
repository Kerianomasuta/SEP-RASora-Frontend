import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Polyline,
  Rect,
  Text as SvgText,
} from "react-native-svg";
import type { PipeType, RasEquipment, RasModel } from "../models";
import { RasoraColors } from "../styles/tokens";

interface Plan2DCanvasProps {
  model: RasModel;
  selectedEquipmentId: string | null;
  showLabels: boolean;
  showWater: boolean;
  showFlow: boolean;
  showPipes: boolean;
  zoom: number;
  onSelectEquipment: (id: string) => void;
}

function getShellColor(eq: RasEquipment): string {
  switch (eq.type) {
    case "round_tank":
    case "rect_tank":
      return "#639797";
    case "nursery_tank":
      return "#7FB3B8";
    case "settling_basin":
      return "#4F8A86";
    case "biofilter":
      return "#347981";
    case "pump_sump":
    case "degassing_tower":
      return "#9AB8AF";
    case "drum_filter":
      return "#AEBBC0";
    case "water_pump":
    case "aerator":
      return "#0E6169";
    default:
      return eq.accentColor;
  }
}

function getPipeColor(type: PipeType): string {
  switch (type) {
    case "gravity":
      return RasoraColors.pipeGravity;
    case "pressure":
      return RasoraColors.pipePressure;
    case "air":
      return RasoraColors.pipeAir;
    case "drain":
      return RasoraColors.pipeDrain;
  }
}

/**
 * Crisp CAD 2D orthographic blueprint (`1 ô = 1 m`) rendered in vector SVG
 * with direct touch-to-select on every equipment node.
 */
export function Plan2DCanvas({
  model,
  selectedEquipmentId,
  showLabels,
  showWater,
  showFlow,
  showPipes,
  zoom,
  onSelectEquipment,
}: Plan2DCanvasProps) {
  const pad = 1.1;
  const vbWidth = (model.floorWidthM + pad * 2) / zoom;
  const vbHeight = (model.floorLengthM + pad * 2) / zoom;
  const centerX = model.floorWidthM / 2;
  const centerY = model.floorLengthM / 2;
  const vbMinX = centerX - vbWidth / 2;
  const vbMinY = centerY - vbHeight / 2;

  const eqMap = useMemo(() => {
    const map = new Map<string, RasEquipment>();
    for (const eq of model.equipments) {
      map.set(eq.id, eq);
    }
    return map;
  }, [model.equipments]);

  const verticalGridLines = useMemo(() => {
    const lines: number[] = [];
    for (let x = 1; x < model.floorWidthM; x += 1) lines.push(x);
    return lines;
  }, [model.floorWidthM]);

  const horizontalGridLines = useMemo(() => {
    const lines: number[] = [];
    for (let y = 1; y < model.floorLengthM; y += 1) lines.push(y);
    return lines;
  }, [model.floorLengthM]);

  return (
    <View style={styles.container}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`${vbMinX} ${vbMinY} ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Floor slab */}
        <Rect
          x={0}
          y={0}
          width={model.floorWidthM}
          height={model.floorLengthM}
          rx={0.28}
          fill="#FFFFFF"
          stroke={RasoraColors.aqua200}
          strokeWidth={0.08}
        />

        {/* 1m CAD Grid */}
        {verticalGridLines.map((x) => (
          <Line
            key={`gx-${x}`}
            x1={x}
            y1={0}
            x2={x}
            y2={model.floorLengthM}
            stroke={RasoraColors.aqua100}
            strokeWidth={0.04}
          />
        ))}
        {horizontalGridLines.map((y) => (
          <Line
            key={`gy-${y}`}
            x1={0}
            y1={y}
            x2={model.floorWidthM}
            y2={y}
            stroke={RasoraColors.aqua100}
            strokeWidth={0.04}
          />
        ))}

        {/* Pipes */}
        {showPipes &&
          model.pipes.map((pipe) => {
            const from = eqMap.get(pipe.fromId);
            const to = eqMap.get(pipe.toId);
            if (!from || !to) return null;
            const points = `${from.x},${from.y} ${to.x},${from.y} ${to.x},${to.y}`;
            return (
              <G key={pipe.id}>
                <Polyline
                  points={points}
                  fill="none"
                  stroke={getPipeColor(pipe.type)}
                  strokeWidth={0.14}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {showFlow && (
                  <Polyline
                    points={points}
                    fill="none"
                    stroke="#8FF0DC"
                    strokeWidth={0.06}
                    strokeDasharray="0.24, 0.34"
                    strokeLinecap="round"
                  />
                )}
              </G>
            );
          })}

        {/* Equipments */}
        {model.equipments.map((eq) => {
          const isSelected = eq.id === selectedEquipmentId;
          const shell = getShellColor(eq);
          const strokeColor = isSelected ? RasoraColors.brandPrimary : shell;
          const isRound =
            eq.shape === "cylinder" ||
            eq.shape === "cone_cylinder" ||
            eq.shape === "tower";

          return (
            <G key={eq.id} onPress={() => onSelectEquipment(eq.id)}>
              {isRound ? (
                <>
                  {isSelected && (
                    <Circle
                      cx={eq.x}
                      cy={eq.y}
                      r={eq.width / 2 + 0.18}
                      fill="none"
                      stroke={RasoraColors.aqua300}
                      strokeWidth={0.09}
                    />
                  )}
                  <Circle
                    cx={eq.x}
                    cy={eq.y}
                    r={eq.width / 2}
                    fill={shell}
                    fillOpacity={showWater && eq.waterLevel > 0 ? 0.28 : 0.14}
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 0.1 : 0.065}
                  />
                </>
              ) : (
                <>
                  {isSelected && (
                    <Rect
                      x={eq.x - eq.width / 2 - 0.16}
                      y={eq.y - eq.length / 2 - 0.16}
                      width={eq.width + 0.32}
                      height={eq.length + 0.32}
                      rx={0.22}
                      fill="none"
                      stroke={RasoraColors.aqua300}
                      strokeWidth={0.09}
                    />
                  )}
                  <Rect
                    x={eq.x - eq.width / 2}
                    y={eq.y - eq.length / 2}
                    width={eq.width}
                    height={eq.length}
                    rx={0.16}
                    fill={shell}
                    fillOpacity={showWater && eq.waterLevel > 0 ? 0.28 : 0.14}
                    stroke={strokeColor}
                    strokeWidth={isSelected ? 0.1 : 0.065}
                  />
                </>
              )}

              {/* Callout badge */}
              {showLabels && (
                <G>
                  <Rect
                    x={eq.x - 1.15}
                    y={eq.y - 0.45}
                    width={2.3}
                    height={0.9}
                    rx={0.18}
                    fill={isSelected ? RasoraColors.aqua300 : "rgba(255,255,255,0.96)"}
                    stroke={isSelected ? RasoraColors.brandPrimary : RasoraColors.borderSubtle}
                    strokeWidth={isSelected ? 0.06 : 0.04}
                  />
                  <SvgText
                    x={eq.x}
                    y={eq.y - 0.05}
                    textAnchor="middle"
                    fontSize={0.34}
                    fontWeight="800"
                    fill={isSelected ? RasoraColors.textPrimary : strokeColor}
                  >
                    {eq.code}
                  </SvgText>
                  <SvgText
                    x={eq.x}
                    y={eq.y + 0.29}
                    textAnchor="middle"
                    fontSize={0.23}
                    fontWeight="700"
                    fill={RasoraColors.textMuted}
                  >
                    {eq.shortLabel}
                  </SvgText>
                </G>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: RasoraColors.aqua50,
  },
});
