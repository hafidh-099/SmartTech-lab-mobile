import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Alert, Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ControlCenterPage } from "./ControlCenterPage";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

export function SuperAdminProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

  function confirmLogout() {
    Alert.alert("Log out?", "You will need to sign in again to manage the Control Center.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: () => void logout(),
      },
    ]);
  }

  async function logout() {
    let clearError: unknown;
    try {
      await clearSession();
    } catch (error) {
      clearError = error;
    }
    queryClient.clear();
    router.replace("/(auth)/login");
    if (clearError instanceof Error) {
      Alert.alert("Session storage warning", clearError.message);
    }
  }

  return (
    <ControlCenterPage title="Profile" subtitle="Administrator account">
      <Card className="mb-4">
        <View className="mb-4 flex-row items-center">
          <View className="mr-3 h-16 w-16 items-center justify-center rounded-full bg-blue-700">
            <Ionicons name="shield-checkmark-outline" size={29} color={colors.text} />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-white">{user?.fullName ?? "Super Admin"}</Text>
            <Text className="mt-1 text-sm text-slate-400">{user?.email ?? "Email unavailable"}</Text>
          </View>
        </View>
        <View className="mb-3 border-t border-slate-700 pt-3">
          <Text className="text-xs uppercase tracking-wide text-slate-500">Account role</Text>
          <View className="mt-2"><Badge label="Super administrator" tone="blue" /></View>
        </View>
        <View className="border-t border-slate-700 pt-3">
          <Text className="text-xs uppercase tracking-wide text-slate-500">Account ID</Text>
          <Text selectable className="mt-1 text-sm text-slate-200">{user?.id ?? "Unavailable"}</Text>
        </View>
      </Card>
      <Card className="mb-4">
        <Text className="mb-2 text-lg font-bold text-white">Security</Text>
        <Text className="text-sm leading-5 text-slate-300">
          Your account is protected by administrator-only access. Sensitive account changes are managed by your organization.
        </Text>
      </Card>
      <Button variant="danger" onPress={confirmLogout}>Log out</Button>
    </ControlCenterPage>
  );
}
