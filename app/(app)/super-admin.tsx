import { Alert, Text } from "react-native";
import { Redirect, router } from "expo-router";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";

export default function SuperAdminScreen() {
  const clearSession = useAuthStore((state) => state.clearSession);
  const user = useAuthStore((state) => state.user);

  if (user?.role !== "super_admin") {
    return <Redirect href="/(auth)/login" />;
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
    <Screen scroll>
      <Text className="mb-5 text-2xl font-bold text-white">Super Admin</Text>
      <Card className="mb-5">
        <Text className="text-slate-300">Super Admin (mobile coming soon)</Text>
      </Card>
      <Button variant="danger" onPress={() => void logout()}>
        Log out
      </Button>
    </Screen>
  );
}
