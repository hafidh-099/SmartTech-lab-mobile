import { router } from "expo-router";
import { Alert, Text } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";

export function ProfileScreen() {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);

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
      <Text className="mb-5 text-2xl font-bold text-slate-50">Profile</Text>
      <Card className="mb-4">
        <Text className="text-lg font-semibold text-white">{user?.fullName}</Text>
        <Text className="mt-1 text-slate-400">{user?.email}</Text>
        <Text className="mt-3 capitalize text-blue-300">{user?.role?.replace("_", " ")}</Text>
      </Card>
      <Button variant="danger" onPress={() => void logout()}>
        Log out
      </Button>
    </Screen>
  );
}
