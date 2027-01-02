import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { queryClient } from "@/lib/query-client";
import { rolePath } from "@/navigation/role-routes";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import type { UserRole } from "@/types/auth";

interface DrawerItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  page: string;
}

const drawerItems: Record<Exclude<UserRole, "super_admin">, DrawerItem[]> = {
  technician: [
    { label: "Breakages", icon: "warning-outline", page: "breakages" },
    { label: "Bookings", icon: "calendar-outline", page: "bookings" },
    { label: "Chemicals", icon: "flask-outline", page: "chemicals" },
    { label: "Equipment", icon: "construct-outline", page: "equipment" },
    { label: "Calculator", icon: "calculator-outline", page: "calculator" },
    { label: "Profile", icon: "person-outline", page: "profile" },
    { label: "Settings", icon: "settings-outline", page: "settings" },
    { label: "Logout", icon: "log-out-outline", page: "logout" },
  ],
  teacher: [
    { label: "Chemicals", icon: "flask-outline", page: "chemicals" },
    { label: "Equipment", icon: "construct-outline", page: "equipment" },
    { label: "Breakages", icon: "warning-outline", page: "breakages" },
    { label: "Profile", icon: "person-outline", page: "profile" },
    { label: "Settings", icon: "settings-outline", page: "settings" },
    { label: "Logout", icon: "log-out-outline", page: "logout" },
  ],
  dean: [
    { label: "Chemicals overview", icon: "flask-outline", page: "chemicals" },
    {
      label: "Equipment overview",
      icon: "construct-outline",
      page: "equipment",
    },
    {
      label: "Breakages / financials",
      icon: "warning-outline",
      page: "breakages",
    },
    { label: "Bookings overview", icon: "calendar-outline", page: "bookings" },
    { label: "Invitations", icon: "ticket-outline", page: "invitations" },
    { label: "Profile", icon: "person-outline", page: "profile" },
    { label: "Settings", icon: "settings-outline", page: "settings" },
    { label: "Logout", icon: "log-out-outline", page: "logout" },
  ],
};

function initials(name: string | undefined) {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "ST"
  );
}

export function RoleDrawer({
  visible,
  onClose,
  schoolName,
}: {
  visible: boolean;
  onClose: () => void;
  schoolName?: string | null;
}) {
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const role = user?.role;
  const items = role && role !== "super_admin" ? drawerItems[role] : [];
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

  function navigate(item: DrawerItem) {
    if (item.page === "logout") {
      void logout();
      return;
    }
    onClose();
    if (item.page === "profile" || item.page === "settings") {
      router.navigate(rolePath(role ?? "teacher", "profile") as never);
      return;
    }
    router.push(rolePath(role ?? "teacher", item.page) as never);
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 flex-row bg-overlay">
        <View className="h-full w-[82%] max-w-[360px] bg-background">
          <View className="bg-surface px-5 pb-6 pt-16">
            <View className="mb-3 h-14 w-14 items-center justify-center rounded-full bg-primary">
              <Text className="text-xl font-bold text-primary-foreground">
                {initials(user?.fullName)}
              </Text>
            </View>
            <Text className="text-lg font-bold text-foreground">
              {user?.fullName ?? "SmartTech Lab"}
            </Text>
            <Text className="mt-1 capitalize text-link">
              {user?.role?.replace("_", " ")}
            </Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {schoolName || "School"}
            </Text>
          </View>
          <ScrollView className="flex-1 px-3 py-3">
            {items.map((item) => {
              const isLogout = item.page === "logout";
              return (
                <Pressable
                  accessibilityRole="button"
                  disabled={logoutBusy && isLogout}
                  key={`${item.page}-${item.label}`}
                  onPress={() => navigate(item)}
                  className={`mb-1 min-h-12 flex-row items-center rounded-xl px-3 ${isLogout ? "mt-3 border-t border-border" : ""}`}
                >
                  <Ionicons
                    name={item.icon}
                    size={23}
                    color={isLogout ? colors.danger : colors.textMuted}
                  />
                  <Text
                    className={`ml-4 text-base font-medium ${isLogout ? "text-destructive-soft-foreground" : "text-foreground"}`}
                  >
                    {isLogout && logoutBusy ? "Logging out…" : item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        <Pressable
          accessibilityLabel="Close menu"
          className="flex-1"
          onPress={onClose}
        />
      </View>
    </Modal>
  );
}
