import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Bell,
  Box,
  ClipboardList,
  Droplets,
  ShoppingBag,
  User,
} from "lucide-react-native";
import { NotificationsModal } from "../components/NotificationsModal";
import { RasoraLogo } from "../components/RasoraLogo";
import { StatusBadge } from "../components/StatusBadge";
import { useCustomerWorkspace } from "../hooks/useCustomerWorkspace";
import { AccountScreen } from "../screens/AccountScreen";
import { DrawingViewerScreen } from "../screens/DrawingViewerScreen";
import { OrdersBomScreen } from "../screens/OrdersBomScreen";
import { RequestSummaryScreen } from "../screens/RequestSummaryScreen";
import { RasoraColors } from "../styles/tokens";
import type { CustomerTabParamList } from "./types";

const Tab = createBottomTabNavigator<CustomerTabParamList>();

export function CustomerTabNavigator() {
  const { notifications, unreadCount, markNotificationsRead } = useCustomerWorkspace();
  const [notifOpen, setNotifOpen] = useState(false);

  const openNotifications = () => {
    setNotifOpen(true);
    markNotificationsRead();
  };

  return (
    <View style={styles.root}>
      {/* Shared Top App Bar */}
      <SafeAreaView edges={["top"]} style={styles.headerSafe}>
        <View style={styles.headerBar}>
          <RasoraLogo size="sm" />
          <View style={styles.headerActions}>
            <StatusBadge
              label="Nước ngọt 0‰"
              icon={<Droplets size={12} color={RasoraColors.brandPrimary} />}
              tone="aqua"
              compact
            />
            <Pressable
              onPress={openNotifications}
              style={styles.bellBtn}
              hitSlop={8}
              accessibilityLabel="Thông báo"
            >
              <Bell size={20} color={RasoraColors.textPrimary} />
              {unreadCount > 0 && (
                <View style={styles.badgeCircle}>
                  <Text style={styles.badgeCount}>{unreadCount}</Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </SafeAreaView>

      {/* Bottom Tabs */}
      <Tab.Navigator
        initialRouteName="DrawingViewer"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: RasoraColors.brandPrimary,
          tabBarInactiveTintColor: RasoraColors.textMuted,
          tabBarStyle: {
            backgroundColor: RasoraColors.surfaceCard,
            borderTopColor: RasoraColors.borderSubtle,
            borderTopWidth: 1,
            paddingTop: 4,
          },
          tabBarLabelStyle: {
            fontSize: 11.5,
            fontWeight: "700",
          },
        }}
      >
        <Tab.Screen
          name="DrawingViewer"
          component={DrawingViewerScreen}
          options={{
            tabBarLabel: "Bản vẽ",
            tabBarIcon: ({ color, size }) => <Box size={size - 2} color={color} />,
          }}
        />
        <Tab.Screen
          name="RequestSummary"
          component={RequestSummaryScreen}
          options={{
            tabBarLabel: "Yêu cầu",
            tabBarIcon: ({ color, size }) => (
              <ClipboardList size={size - 2} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="OrdersBom"
          component={OrdersBomScreen}
          options={{
            tabBarLabel: "Đơn hàng",
            tabBarIcon: ({ color, size }) => (
              <ShoppingBag size={size - 2} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Account"
          component={AccountScreen}
          options={{
            tabBarLabel: "Tài khoản",
            tabBarIcon: ({ color, size }) => <User size={size - 2} color={color} />,
          }}
        />
      </Tab.Navigator>

      <NotificationsModal
        visible={notifOpen}
        notifications={notifications}
        onClose={() => setNotifOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: RasoraColors.surfaceCanvas,
  },
  headerSafe: {
    backgroundColor: RasoraColors.surfaceCard,
    borderBottomWidth: 1,
    borderBottomColor: RasoraColors.borderSubtle,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  bellBtn: {
    position: "relative",
    padding: 4,
  },
  badgeCircle: {
    position: "absolute",
    right: 0,
    top: 0,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: RasoraColors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeCount: {
    fontSize: 9,
    fontWeight: "800",
    color: RasoraColors.white,
  },
});
