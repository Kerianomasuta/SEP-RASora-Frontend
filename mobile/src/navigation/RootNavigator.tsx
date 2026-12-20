import React from "react";
import { useAuth } from "../hooks/useAuth";
import { CustomerWorkspaceProvider } from "../hooks/useCustomerWorkspace";
import { LoginScreen } from "../screens/LoginScreen";
import { CustomerTabNavigator } from "./CustomerTabNavigator";

export function RootNavigator() {
  const { session } = useAuth();

  if (!session) {
    return <LoginScreen />;
  }

  return (
    <CustomerWorkspaceProvider key={session.id}>
      <CustomerTabNavigator />
    </CustomerWorkspaceProvider>
  );
}
