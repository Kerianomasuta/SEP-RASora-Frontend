import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  Truck,
} from "lucide-react-native";
import { RasoraCard } from "../components/RasoraCard";
import { StatusBadge } from "../components/StatusBadge";
import { useCustomerWorkspace } from "../hooks/useCustomerWorkspace";
import { commonStyles } from "../styles/commonStyles";
import { monoTextStyle } from "../styles/theme";
import { RasoraColors } from "../styles/tokens";
import { formatVnd } from "../utils/formatters";

export function OrdersBomScreen() {
  const { activeRelease, orders, placeBomOrder } = useCustomerWorkspace();

  const equipments = activeRelease.snapshotModel.equipments;
  const componentsTotal = equipments.reduce((sum, e) => sum + e.unitPrice, 0);
  const designFee = 4_500_000;
  const depositPaid = 1_500_000;
  const balanceDue = designFee - depositPaid;
  const grandTotal = componentsTotal + balanceDue;
  const canOrder = activeRelease.status === "accepted";

  return (
    <View style={commonStyles.screenContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.titleBlock}>
          <Text style={commonStyles.titleLarge}>
            Báo giá linh kiện (BOM) · Bản {activeRelease.versionTag}
          </Text>
          <Text style={commonStyles.mutedText}>
            Đồng bộ trực tiếp từ bản vẽ kỹ thuật đã xuất và trừ cọc thiết kế PayOS.
          </Text>
        </View>

        <RasoraCard padding={14}>
          <View style={styles.statusRow}>
            <StatusBadge
              label="Kho Củ Chi (4,2 km)"
              icon={<MapPin size={12} color={RasoraColors.brandPrimary} />}
              tone="aqua"
              compact
            />
            <StatusBadge
              label={canOrder ? "Bản vẽ đã duyệt" : "Chờ duyệt bản vẽ"}
              icon={
                canOrder ? (
                  <CheckCircle2 size={12} color={RasoraColors.success} />
                ) : (
                  <Lock size={12} color={RasoraColors.warning} />
                )
              }
              tone={canOrder ? "success" : "warning"}
              compact
            />
          </View>

          <View style={styles.eqList}>
            {equipments.map((eq) => (
              <View key={eq.id} style={styles.eqRow}>
                <View
                  style={[
                    styles.eqCodeBox,
                    { backgroundColor: `${eq.accentColor}22` },
                  ]}
                >
                  <Text style={[styles.eqCodeText, { color: eq.accentColor }]}>
                    {eq.code}
                  </Text>
                </View>

                <View style={styles.eqInfo}>
                  <Text style={styles.eqName}>{eq.name}</Text>
                  <Text style={styles.eqSku}>{eq.sku}</Text>
                </View>

                <Text style={styles.eqPrice}>{formatVnd(eq.unitPrice)}</Text>
              </View>
            ))}
          </View>

          <View style={[commonStyles.divider, styles.dividerGap]} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Tổng thiết bị ({equipments.length} món)
            </Text>
            <Text style={styles.summaryValue}>{formatVnd(componentsTotal)}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>
              Phí thiết kế còn lại (đã trừ cọc 1,5 Tr)
            </Text>
            <Text style={styles.summaryValue}>{formatVnd(balanceDue)}</Text>
          </View>

          <View style={styles.grandRow}>
            <Text style={styles.grandLabel}>Tổng thanh toán PayOS</Text>
            <Text style={styles.grandValue}>{formatVnd(grandTotal)}</Text>
          </View>

          <Pressable
            disabled={!canOrder}
            onPress={placeBomOrder}
            style={[
              commonStyles.primaryButton,
              !canOrder && commonStyles.primaryButtonDisabled,
              styles.orderBtn,
            ]}
          >
            <CreditCard
              size={18}
              color={canOrder ? RasoraColors.textPrimary : RasoraColors.textMuted}
            />
            <Text
              style={[
                commonStyles.primaryButtonText,
                !canOrder && commonStyles.primaryButtonTextDisabled,
              ]}
              numberOfLines={1}
            >
              {canOrder
                ? "Đặt hàng & Thanh toán PayOS"
                : `Hãy nghiệm thu Bản ${activeRelease.versionTag} trước khi đặt`}
            </Text>
          </Pressable>
        </RasoraCard>

        <Text style={styles.ordersHeading}>
          Đơn hàng đang theo dõi ({orders.length})
        </Text>

        {orders.map((order) => (
          <RasoraCard key={order.id} padding={14}>
            <View style={styles.orderTopRow}>
              <Text style={styles.orderId}>
                {order.id} · Bản {order.versionTag}
              </Text>
              <StatusBadge
                label={order.shippingStatusLabel}
                icon={<Truck size={12} color={RasoraColors.info} />}
                tone="info"
                compact
              />
            </View>

            <Text style={commonStyles.mutedText}>
              {order.nearestWarehouse} · Mã vận đơn {order.trackingCode}
            </Text>
            <Text style={styles.orderAddress}>Giao tới: {order.address}</Text>

            <View style={styles.orderFooter}>
              <Text style={styles.paymentPaid}>{order.paymentStatusLabel}</Text>
              <Text style={styles.orderAmount}>{formatVnd(order.totalAmount)}</Text>
            </View>
          </RasoraCard>
        ))}
      </ScrollView>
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
  titleBlock: {
    gap: 4,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 12,
  },
  eqList: {
    gap: 8,
  },
  eqRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  eqCodeBox: {
    width: 36,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  eqCodeText: {
    ...monoTextStyle(10.5, "800"),
  },
  eqInfo: {
    flex: 1,
  },
  eqName: {
    fontSize: 12.5,
    fontWeight: "700",
    color: RasoraColors.textPrimary,
  },
  eqSku: {
    ...monoTextStyle(10.5, "600", RasoraColors.textMuted),
  },
  eqPrice: {
    ...monoTextStyle(12, "700", RasoraColors.textPrimary),
  },
  dividerGap: {
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 4,
  },
  summaryLabel: {
    flex: 1,
    fontSize: 12,
    color: RasoraColors.textMuted,
  },
  summaryValue: {
    ...monoTextStyle(12, "700", RasoraColors.textSecondary),
  },
  grandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 6,
  },
  grandLabel: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  grandValue: {
    ...monoTextStyle(15, "800", RasoraColors.brandPrimary),
  },
  orderBtn: {
    marginTop: 14,
  },
  ordersHeading: {
    marginTop: 6,
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  orderTopRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 6,
  },
  orderId: {
    ...monoTextStyle(12.5, "800", RasoraColors.brandPrimary),
  },
  orderAddress: {
    marginTop: 4,
    fontSize: 12,
    color: RasoraColors.textSecondary,
  },
  orderFooter: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  paymentPaid: {
    fontSize: 11.5,
    fontWeight: "700",
    color: RasoraColors.success,
  },
  orderAmount: {
    ...monoTextStyle(13, "800", RasoraColors.textPrimary),
  },
});
