import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import {
  CheckCircle2,
  Clock,
  FileEdit,
  ShoppingBag,
} from "lucide-react-native";
import { DesignerChatPanel } from "../components/DesignerChatPanel";
import { FeedbackBottomSheet } from "../components/FeedbackBottomSheet";
import { PolicyApprovalModal } from "../components/PolicyApprovalModal";
import { RasoraCard, RasoraGlassSurface } from "../components/RasoraCard";
import { RasoraDrawingViewport } from "../components/RasoraDrawingViewport";
import { SimulationPanel } from "../components/SimulationPanel";
import { BadgeTone, StatusBadge } from "../components/StatusBadge";
import { VerificationCostPanel } from "../components/VerificationCostPanel";
import { ZonePipelineCard } from "../components/ZonePipelineCard";
import { useCustomerWorkspace } from "../hooks/useCustomerWorkspace";
import type { CustomerTabParamList } from "../navigation/types";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { calcEquipmentWaterVolume, formatDecimal } from "../utils/formatters";

type DrawingSubTab = "drawing" | "simulate" | "verify" | "chat";

const SUB_TABS: Array<{ key: DrawingSubTab; label: string }> = [
  { key: "drawing", label: "01 · Bản vẽ" },
  { key: "simulate", label: "02 · Mô phỏng" },
  { key: "verify", label: "03 · Kiểm định" },
  { key: "chat", label: "04 · Trao đổi" },
];

export function DrawingViewerScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<CustomerTabParamList>>();
  const {
    releases,
    activeRelease,
    chatMessages,
    selectRelease,
    submitFeedback,
    acceptRelease,
    sendChatMessage,
  } = useCustomerWorkspace();

  const [subTab, setSubTab] = useState<DrawingSubTab>("drawing");
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(
    activeRelease.snapshotModel.equipments[0]?.id ?? ""
  );
  const [biomassKg, setBiomassKg] = useState<number>(
    activeRelease.snapshotModel.fishLoad.targetBiomassKg
  );
  const [feedPercent, setFeedPercent] = useState<number>(
    activeRelease.snapshotModel.fishLoad.feedRatePct
  );

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);

  useEffect(() => {
    setSelectedEquipmentId(activeRelease.snapshotModel.equipments[0]?.id ?? "");
    setBiomassKg(activeRelease.snapshotModel.fishLoad.targetBiomassKg);
    setFeedPercent(activeRelease.snapshotModel.fishLoad.feedRatePct);
  }, [activeRelease.id]);

  const tankVol = useMemo(() => {
    let total = 0;
    for (const eq of activeRelease.snapshotModel.equipments) {
      if (eq.category === "tank" && eq.type !== "pump_sump") {
        total += calcEquipmentWaterVolume(eq);
      }
    }
    return total > 0 ? total : 14.2;
  }, [activeRelease.snapshotModel.equipments]);

  const density = biomassKg / tankVol;
  const dailyFeed = (biomassKg * feedPercent) / 100;
  const dailyTanGrams = dailyFeed * 30;
  const isAccepted = activeRelease.status === "accepted";

  const statusMeta: { label: string; tone: BadgeTone; icon: React.ReactNode } =
    activeRelease.status === "accepted"
      ? {
          label: "Đã nghiệm thu",
          tone: "success",
          icon: <CheckCircle2 size={12} color={RasoraColors.success} />,
        }
      : activeRelease.status === "revision_requested"
        ? {
            label: "Yêu cầu chỉnh sửa",
            tone: "warning",
            icon: <FileEdit size={12} color={RasoraColors.warning} />,
          }
        : {
            label: "Chờ khách hàng duyệt",
            tone: "aqua",
            icon: <Clock size={12} color={RasoraColors.brandPrimary} />,
          };

  const navigateToOrders = () => {
    navigation.navigate("OrdersBom");
  };

  return (
    <View style={commonStyles.screenContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Release Header */}
        <RasoraCard padding={14}>
          <View style={styles.releaseHeaderRow}>
            <View style={styles.releaseHeaderCopy}>
              <Text style={styles.modelTitle}>{activeRelease.snapshotModel.name}</Text>
              <Text style={commonStyles.mutedText}>
                Designer: {activeRelease.designerName}
              </Text>
            </View>
            <StatusBadge
              label={statusMeta.label}
              icon={statusMeta.icon}
              tone={statusMeta.tone}
              compact
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.versionPillsRow}
          >
            {releases.map((rel) => {
              const active = rel.id === activeRelease.id;
              return (
                <Pressable
                  key={rel.id}
                  onPress={() => selectRelease(rel.id)}
                  style={[styles.versionPill, active && styles.versionPillActive]}
                >
                  <Text
                    style={[
                      styles.versionPillText,
                      active && styles.versionPillTextActive,
                    ]}
                  >
                    Bản {rel.versionTag} ({rel.snapshotModel.equipments.length} thiết bị)
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </RasoraCard>

        {/* 2x2 KPI Grid */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiRow}>
            <KpiTile
              value={`${formatDecimal(tankVol)} m³`}
              label="Tổng thể tích bể nuôi"
            />
            <KpiTile
              value={`${Math.round(biomassKg)} kg`}
              label={`Mật độ ${formatDecimal(density)} kg/m³`}
            />
          </View>
          <View style={styles.kpiRow}>
            <KpiTile
              value="20 m³/h"
              label={`AI đạt ${formatDecimal(activeRelease.aiScore)}/100`}
              isSuccess
            />
            <KpiTile
              value={`${formatDecimal(dailyTanGrams)} g/ngày`}
              label={`${formatDecimal(dailyFeed)} kg thức ăn/ngày`}
            />
          </View>
        </View>

        {/* Sub-tab bar */}
        <View style={styles.subTabBarWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {SUB_TABS.map((tab) => {
              const active = subTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setSubTab(tab.key)}
                  style={[styles.subTabBtn, active && styles.subTabBtnActive]}
                >
                  <Text
                    style={[styles.subTabText, active && styles.subTabTextActive]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Sub-tab content */}
        {subTab === "drawing" && (
          <View style={styles.drawingStack}>
            <RasoraDrawingViewport
              model={activeRelease.snapshotModel}
              selectedEquipmentId={selectedEquipmentId}
              onSelectEquipment={setSelectedEquipmentId}
            />
            <ZonePipelineCard zones={activeRelease.zones} />
          </View>
        )}

        {subTab === "simulate" && (
          <SimulationPanel
            biomassKg={biomassKg}
            feedPercent={feedPercent}
            onBiomassChanged={setBiomassKg}
            onFeedPercentChanged={setFeedPercent}
            simulations={activeRelease.simulations}
          />
        )}

        {subTab === "verify" && (
          <VerificationCostPanel
            release={activeRelease}
            onViewBomOrders={navigateToOrders}
          />
        )}

        {subTab === "chat" && (
          <DesignerChatPanel
            releases={releases}
            activeReleaseId={activeRelease.id}
            onSelectRelease={selectRelease}
            messages={chatMessages}
            onSendMessage={sendChatMessage}
          />
        )}
      </ScrollView>

      {/* Sticky Thumb-Zone Action Bar */}
      <RasoraGlassSurface
        borderRadius={0}
        fillAlpha={0.95}
        style={styles.stickyActionBar}
      >
        <Pressable
          onPress={() => setFeedbackOpen(true)}
          style={[commonStyles.outlinedButton, styles.actionBtn]}
        >
          <FileEdit size={17} color={RasoraColors.brandPrimary} />
          <Text style={commonStyles.outlinedButtonText}>Yêu cầu sửa</Text>
        </Pressable>

        <Pressable
          onPress={isAccepted ? navigateToOrders : () => setPolicyOpen(true)}
          style={[commonStyles.primaryButton, styles.actionBtn]}
        >
          {isAccepted ? (
            <ShoppingBag size={17} color={RasoraColors.textPrimary} />
          ) : (
            <CheckCircle2 size={17} color={RasoraColors.textPrimary} />
          )}
          <Text style={commonStyles.primaryButtonText}>
            {isAccepted ? "Xem đơn BOM" : "Đồng ý bản vẽ"}
          </Text>
        </Pressable>
      </RasoraGlassSurface>

      {/* Modals */}
      <FeedbackBottomSheet
        visible={feedbackOpen}
        versionTag={activeRelease.versionTag}
        onClose={() => setFeedbackOpen(false)}
        onSubmit={(category, message) =>
          submitFeedback(activeRelease.id, category, message)
        }
      />

      <PolicyApprovalModal
        visible={policyOpen}
        release={activeRelease}
        biomassKg={biomassKg}
        onClose={() => setPolicyOpen(false)}
        onConfirmApprove={() => {
          acceptRelease(activeRelease.id);
          navigateToOrders();
        }}
      />
    </View>
  );
}

function KpiTile({
  value,
  label,
  isSuccess = false,
}: {
  value: string;
  label: string;
  isSuccess?: boolean;
}) {
  return (
    <RasoraCard padding={11} borderRadius={RasoraRadius.md} style={styles.kpiTile}>
      <Text style={styles.kpiValue}>{value}</Text>
      <Text
        numberOfLines={1}
        style={[
          styles.kpiLabel,
          isSuccess && { color: RasoraColors.success },
        ]}
      >
        {label}
      </Text>
    </RasoraCard>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 20,
    gap: 12,
  },
  releaseHeaderRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  releaseHeaderCopy: {
    flex: 1,
    gap: 3,
  },
  modelTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  versionPillsRow: {
    marginTop: 10,
    gap: 8,
  },
  versionPill: {
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.pill,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  versionPillActive: {
    backgroundColor: RasoraColors.aqua300,
    borderColor: RasoraColors.brandPrimary,
    borderWidth: 1.4,
  },
  versionPillText: {
    fontSize: 12,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
  },
  versionPillTextActive: {
    fontWeight: "800",
  },
  kpiGrid: {
    gap: 8,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 8,
  },
  kpiTile: {
    flex: 1,
  },
  kpiValue: {
    ...monoTextStyle(15, "800", RasoraColors.textPrimary),
  },
  kpiLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "600",
    color: RasoraColors.textMuted,
  },
  subTabBarWrap: {
    borderBottomWidth: 1,
    borderBottomColor: RasoraColors.borderSubtle,
  },
  subTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 2.5,
    borderBottomColor: "transparent",
  },
  subTabBtnActive: {
    borderBottomColor: RasoraColors.brandPrimary,
  },
  subTabText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: RasoraColors.textMuted,
    letterSpacing: 0,
  },
  subTabTextActive: {
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
  },
  drawingStack: {
    gap: 12,
  },
  stickyActionBar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderLeftWidth: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  actionBtn: {
    flex: 1,
    minHeight: 44,
    paddingVertical: 10,
  },
});
