import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

const items = [
  { title: "Deans", icon: "school-outline", route: "/(app)/(superadmin)/deans" },
  { title: "Users", icon: "people-outline", route: "/(app)/(superadmin)/users" },
  { title: "Audit logs", icon: "document-text-outline", route: "/(app)/(superadmin)/audit-logs" },
  { title: "Settings", icon: "settings-outline", route: "/(app)/(superadmin)/profile" },
  { title: "Profile", icon: "person-outline", route: "/(app)/(superadmin)/profile" },
] as const;

function initials(name?: string) {
  return name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SA";
}

export function ControlCenterDrawer({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [logoutBusy, setLogoutBusy] = useState(false);

  async function logout() {
    setLogoutBusy(true);
    let failure: unknown;
    try {
      await clearSession();
    } catch (error) {
      failure = error;
    }
    queryClient.clear();
    onClose();
    router.replace("/(auth)/login");
    setLogoutBusy(false);
    if (failure instanceof Error) {
      Alert.alert("Session storage warning", failure.message);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row bg-black/60">
        <View className="h-full w-[82%] max-w-[360px] bg-slate-900">
          <View className="bg-slate-800 px-5 pb-6 pt-16">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-blue-600">
              <Text className="text-xl font-bold text-white">{initials(user?.fullName)}</Text>
            </View>
            <Text className="text-lg font-bold text-white">{user?.fullName ?? "Super Admin"}</Text>
            <Text className="mt-1 text-sm text-blue-300">{user?.email}</Text>
            <Text className="mt-1 text-sm text-slate-400">Super Admin Control Center</Text>
          </View>
          <ScrollView className="flex-1 px-3 py-3">
            {items.map((item) => (
              <Pressable
                accessibilityRole="button"
                key={item.title}
                onPress={() => {
                  onClose();
                  router.push(item.route as never);
                }}
                className="mb-1 min-h-12 flex-row items-center rounded-xl px-3"
              >
                <Ionicons name={item.icon} size={23} color={colors.textMuted} />
                <Text className="ml-4 text-base font-medium text-slate-100">{item.title}</Text>
              </Pressable>
            ))}
            <Pressable
              accessibilityRole="button"
              disabled={logoutBusy}
              onPress={() => void logout()}
              className="mt-3 min-h-12 flex-row items-center border-t border-slate-700 px-3 pt-3"
            >
              <Ionicons name="log-out-outline" size={23} color={colors.danger} />
              <Text className="ml-4 text-base font-medium text-red-300">
                {logoutBusy ? "Logging out…" : "Logout"}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
        <Pressable accessibilityLabel="Close menu" className="flex-1" onPress={onClose} />
      </View>
    </Modal>
  );
}
