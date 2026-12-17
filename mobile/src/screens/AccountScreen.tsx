import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react-native";
import { RasoraCard } from "../components/RasoraCard";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { useCustomerWorkspace } from "../hooks/useCustomerWorkspace";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

export function AccountScreen() {
  const { session, logout } = useAuth();
  const { notifications } = useCustomerWorkspace();

  if (!session) return null;
  const initialLetter = session.name.trim().charAt(0).toUpperCase() || "K";

  return (
    <View style={commonStyles.screenContainer}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <RasoraCard padding={16}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initialLetter}</Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.name}>{session.name}</Text>
              <Text style={commonStyles.mutedText}>{session.email}</Text>
            </View>
          </View>

          <View style={styles.badgesWrap}>
            <StatusBadge
              label={
                session.authProvider === "google"
                  ? "Google OAuth2"
                  : "Tài khoản Email"
              }
              icon={<ShieldCheck size={12} color={RasoraColors.info} />}
              tone="info"
              compact
            />
            <StatusBadge
              label="OTP Email & SMS đã xác thực"
              icon={<CheckCircle2 size={12} color={RasoraColors.success} />}
              tone="success"
              compact
            />
          </View>

          <View style={[commonStyles.divider, styles.dividerGap]} />

          <InfoLine
            icon={<Phone size={17} color={RasoraColors.brandPrimary} />}
            label="Số điện thoại"
            value={session.phone}
          />
          <View style={styles.infoSpacer} />
          <InfoLine
            icon={<MapPin size={17} color={RasoraColors.brandPrimary} />}
            label="Địa chỉ trang trại"
            value={session.address}
          />
        </RasoraCard>

        <Text style={styles.sectionTitle}>Thông báo thời gian thực</Text>

        <View style={styles.notifList}>
          {notifications.map((n) => (
            <RasoraCard key={n.id} padding={12} borderRadius={RasoraRadius.md}>
              <View style={styles.notifRow}>
                <View style={styles.channelBadge}>
                  <Text style={styles.channelText}>{n.channel}</Text>
                </View>
                <Text style={styles.notifTitle}>{n.title}</Text>
                <Text style={styles.notifTime}>{n.time}</Text>
              </View>
            </RasoraCard>
          ))}
        </View>

        <Pressable onPress={logout} style={styles.logoutBtn}>
          <LogOut size={18} color={RasoraColors.danger} />
          <Text style={styles.logoutText}>Đăng xuất khỏi tài khoản</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function InfoLine({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>{icon}</View>
      <View style={styles.infoCopy}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 14,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: RasoraColors.aqua300,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 20,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  badgesWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },
  dividerGap: {
    marginVertical: 14,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  infoIcon: {
    marginTop: 2,
  },
  infoCopy: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 11,
    color: RasoraColors.textMuted,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: "600",
    color: RasoraColors.textPrimary,
    marginTop: 1,
  },
  infoSpacer: {
    height: 8,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  notifList: {
    gap: 8,
  },
  notifRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  channelBadge: {
    backgroundColor: RasoraColors.aqua100,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  channelText: {
    fontSize: 10,
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
  },
  notifTitle: {
    flex: 1,
    fontSize: 12.5,
    color: RasoraColors.textPrimary,
    lineHeight: 17.5,
  },
  notifTime: {
    fontSize: 10.5,
    color: RasoraColors.textMuted,
  },
  logoutBtn: {
    minHeight: 48,
    borderRadius: RasoraRadius.md,
    borderWidth: 1.5,
    borderColor: RasoraColors.danger,
    backgroundColor: RasoraColors.surfaceCard,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  logoutText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: RasoraColors.danger,
  },
});
