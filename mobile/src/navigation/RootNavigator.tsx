import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { RasoraLogo } from "../components/RasoraLogo";
import { useAuth } from "../hooks/useAuth";
import { CustomerWorkspaceProvider } from "../hooks/useCustomerWorkspace";
import { LoginScreen } from "../screens/LoginScreen";
import { commonStyles } from "../styles/commonStyles";
import { RasoraColors } from "../styles/tokens";
import { CustomerTabNavigator } from "./CustomerTabNavigator";

export function RootNavigator() {
  const { session, isHydrating } = useAuth();

  if (isHydrating) {
    return (
      <View style={[commonStyles.screenContainer, styles.loadingContainer]}>
        <RasoraLogo size="lg" showSubtitle />
        <ActivityIndicator
          size="large"
          color={RasoraColors.brandPrimary}
          style={styles.spinner}
        />
        <Text style={styles.loadingText}>
          Đang khôi phục phiên đăng nhập...
        </Text>
      </View>
    );
  }

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <CustomerWorkspaceProvider key={session.id}>
      <CustomerTabNavigator />
    </CustomerWorkspaceProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 16,
  },
  spinner: {
    marginTop: 8,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: RasoraColors.textMuted,
    letterSpacing: 0,
    textAlign: "center",
  },
});
