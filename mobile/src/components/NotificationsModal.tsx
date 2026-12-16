import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Bell, X } from "lucide-react-native";
import type { AppNotification } from "../models";
import { RasoraColors, RasoraRadius } from "../styles/tokens";

interface NotificationsModalProps {
  visible: boolean;
  notifications: AppNotification[];
  onClose: () => void;
}

export function NotificationsModal({
  visible,
  notifications,
  onClose,
}: NotificationsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Thông báo hệ thống</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={RasoraColors.textPrimary} />
            </Pressable>
          </View>
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {notifications.map((n) => (
              <View key={n.id} style={styles.item}>
                <Bell size={16} color={RasoraColors.brandPrimary} style={styles.icon} />
                <View style={styles.content}>
                  <Text style={styles.channel}>{n.channel}</Text>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                </View>
                <Text style={styles.time}>{n.time}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(13, 48, 54, 0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: RasoraColors.surfaceCard,
    borderTopLeftRadius: RasoraRadius.xl,
    borderTopRightRadius: RasoraRadius.xl,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "75%",
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    borderRadius: 99,
    backgroundColor: RasoraColors.borderSubtle,
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: RasoraColors.textPrimary,
    letterSpacing: 0,
  },
  closeBtn: {
    padding: 4,
  },
  list: {
    flexGrow: 0,
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: RasoraColors.aqua50,
    borderRadius: RasoraRadius.md,
    borderWidth: 1,
    borderColor: RasoraColors.borderSubtle,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  icon: {
    marginTop: 2,
  },
  content: {
    flex: 1,
  },
  channel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: RasoraColors.brandPrimary,
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 12.5,
    color: RasoraColors.textPrimary,
    lineHeight: 17.5,
  },
  time: {
    fontSize: 10.5,
    color: RasoraColors.textMuted,
  },
});
