import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastBanner } from "./src/components/ToastBanner";
import { AuthProvider } from "./src/hooks/useAuth";
import { ToastProvider } from "./src/hooks/useToast";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { RasoraNavigationTheme } from "./src/styles/theme";

export default function App() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <NavigationContainer theme={RasoraNavigationTheme}>
            <StatusBar style="dark" />
            <RootNavigator />
            <ToastBanner />
          </NavigationContainer>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
