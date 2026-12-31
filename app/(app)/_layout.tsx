import { Redirect, Stack } from "expo-router";
import { useAuthStore } from "@/store/auth.store";

export default function AppLayout() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  if (!isHydrated) return null;
  if (!accessToken) return <Redirect href="/(auth)/login" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
