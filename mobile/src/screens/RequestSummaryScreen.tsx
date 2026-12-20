import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { BottomTabNavigationProp } from "@react-navigation/bottom-tabs";
import {
  Box,
  CheckCircle2,
  FlaskConical,
  Plus,
  Waves,
} from "lucide-react-native";
import { CreateRequestModal } from "../components/CreateRequestModal";
import { RasoraCard } from "../components/RasoraCard";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { useCustomerWorkspace } from "../hooks/useCustomerWorkspace";
import type { CustomerTabParamList } from "../navigation/types";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors, RasoraRadius } from "../styles/tokens";
import { formatDecimal, formatVnd } from "../utils/formatters";

export function RequestSummaryScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<CustomerTabParamList>>();
  const { session } = useAuth();
  const { requests, createRequest } = useCustomerWorkspace();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <View style={commonStyles.screenContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerCopy}>
            <Text style={commonStyles.titleLarge}>Hồ sơ yêu cầu thiết kế RAS</Text>
            <Text style={commonStyles.mutedText}>
              Hệ thống tự tính tải lượng NO₂ / NO₃ và đồng bộ PayOS
            </Text>
          </View>
          <Pressable
            onPress={() => setModalOpen(true)}
            style={[commonStyles.primaryButton, styles.newBtn]}
          >
            <Plus size={17} color={RasoraColors.textPrimary} />
            <Text style={commonStyles.primaryButtonText}>Tạo mới</Text>
          </Pressable>
        </View>

        {requests.map((req) => (
          <RasoraCard key={req.id} padding={16}>
            <View style={styles.cardTopRow}>
              <Text style={styles.reqId}>{req.id}</Text>
              <StatusBadge
                label={req.statusLabel}
                icon={<CheckCircle2 size={12} color={RasoraColors.success} />}
                tone="success"
                compact
              />
            </View>

            <Text style={styles.speciesTitle}>
              {req.fishSpecies} · {Math.round(req.scaleKg)} kg
            </Text>
            <Text style={commonStyles.mutedText}>
              Diện tích: {req.areaDimensions} · {req.waterSource}
            </Text>

            <View style={styles.badgesWrap}>
              <StatusBadge
                label={`NO₂ ~ ${formatDecimal(req.no2EstimateKgDay, 3)} kg/ngày`}
                icon={<FlaskConical size={12} color={RasoraColors.info} />}
                tone="info"
                compact
              />
              <StatusBadge
                label={`NO₃ ~ ${formatDecimal(req.no3EstimateKgDay, 3)} kg/ngày`}
                icon={<Waves size={12} color={RasoraColors.brandPrimary} />}
                tone="aqua"
                compact
              />
            </View>

            <View style={styles.briefBox}>
              <Text style={styles.briefText}>{req.aiTechnicalBrief}</Text>
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.depositText}>
                Đã cọc: {formatVnd(req.depositPaidVnd)} / {formatVnd(req.designFeeVnd)}
              </Text>
              <Pressable
                onPress={() => navigation.navigate("DrawingViewer")}
                style={styles.openDrawingBtn}
              >
                <Box size={15} color={RasoraColors.brandPrimary} />
                <Text style={styles.openDrawingText}>Mở bản vẽ</Text>
              </Pressable>
            </View>
          </RasoraCard>
        ))}
      </ScrollView>

      <CreateRequestModal
        visible={modalOpen}
        customerName={session?.name ?? "Trần Minh Quân"}
        onClose={() => setModalOpen(false)}
        onSubmit={createRequest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  newBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  reqId: {
    ...monoTextStyle(13, "800", RasoraColors.brandPrimary),
  },
  speciesTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    marginBottom: 4,
    letterSpacing: 0,
  },
  badgesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 10,
  },
  briefBox: {
    marginTop: 10,
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
  },
  briefText: {
    fontSize: 12,
    color: RasoraColors.textSecondary,
    lineHeight: 17.5,
  },
  footerRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  depositText: {
    ...monoTextStyle(11.5, "700", RasoraColors.brandPrimary),
    flexShrink: 1,
  },
  openDrawingBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  openDrawingText: {
    fontSize: 13,
    fontWeight: "700",
    color: RasoraColors.brandPrimary,
  },
});
