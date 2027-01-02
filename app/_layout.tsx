import "../global.css";
import { useEffect } from "react";
import { Stack, router, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { queryClient } from "@/lib/query-client";
import { ToastHost } from "@/components/ui/ToastHost";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import type { UserRole } from "@/types/auth";

function dashboardPath(role: UserRole | undefined): string {
  if (role === "technician") return "/(app)/(technician)/dashboard";
  if (role === "teacher") return "/(app)/(teacher)/dashboard";
  if (role === "dean") return "/(app)/(dean)/dashboard";
  return "/(app)/(superadmin)/home";
}

function NavigationGuard() {
  const segments = useSegments();
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (!isHydrated) return;
    const inApp = segments[0] === "(app)";
    const inAuth = segments[0] === "(auth)";

    if (!accessToken && inApp) {
      router.replace("/(auth)/login");
    } else if (accessToken && (!inApp || inAuth)) {
      router.replace(dashboardPath(user?.role) as never);
    }
  }, [accessToken, isHydrated, segments, user?.role]);

  if (!isHydrated) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-900">
        <ActivityIndicator color={colors.primaryLight} size="large" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const loadSession = useAuthStore((state) => state.loadSession);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <View className="flex-1">
          <NavigationGuard />
          <ToastHost />
        </View>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
