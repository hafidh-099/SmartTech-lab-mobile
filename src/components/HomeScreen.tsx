import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { api } from "@/api/axios";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { RoleDrawer } from "@/components/navigation/RoleDrawer";
import { rolePath } from "@/navigation/role-routes";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import type { ProfileResponse, UserRole } from "@/types/auth";

interface Action {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  page: string;
}

const actions: Record<Exclude<UserRole, "super_admin">, Action[]> = {
  technician: [
    { label: "Bookings", icon: "calendar-outline", page: "bookings" },
  ],
  teacher: [
    { label: "Breakages", icon: "warning-outline", page: "breakages" },
  ],
  dean: [
    { label: "Bookings", icon: "calendar-outline", page: "bookings" },
  ],
};

const homeHeadings: Record<Exclude<UserRole, "super_admin">, string> = {
  technician: "Lab at a glance",
  teacher: "Your lab workspace",
  dean: "School overview",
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

export function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const role: Exclude<UserRole, "super_admin"> =
    user?.role === "teacher" || user?.role === "dean"
      ? user.role
      : "technician";
  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const { data } = await api.get<ProfileResponse>("/profile/me");
      return data;
    },
    retry: false,
  });
  const profileData = profile.data;
  const schoolName = profileData?.school?.name;
  const roleActions = actions[role];
  const roleName = role.replace("_", " ");

  function openAction(page: string) {
    router.navigate(rolePath(role, page) as never);
  }

  return (
    <Screen scroll>
      <View className="mb-5 flex-row items-center justify-between">
        <Pressable
          accessibilityLabel="Open menu"
          onPress={() => setDrawerVisible(true)}
          className="h-11 w-11 items-center justify-center rounded-full bg-surface"
        >
          <Ionicons name="menu-outline" size={27} color={colors.text} />
        </Pressable>
        <View className="mx-3 flex-1">
          <Text className="text-lg font-bold text-foreground">
            Welcome back, {user?.fullName?.split(" ")[0] || "there"}
          </Text>
          <Text className="mt-0.5 text-xs capitalize text-muted-foreground">
            {user?.role?.replace("_", " ")} · {schoolName || "SmartTech Lab"}
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Open profile"
          onPress={() => openAction("profile")}
          className="h-11 w-11 items-center justify-center rounded-full bg-primary"
        >
          <Text className="font-bold text-primary-foreground">{initials(user?.fullName)}</Text>
        </Pressable>
      </View>

      <Card className="mb-5 border-primary bg-surface">
        <Text className="text-sm font-semibold uppercase tracking-wide text-link">
          {homeHeadings[role]}
        </Text>
        <Text className="mb-1 mt-2 text-xl font-bold leading-7 text-foreground">
          {user?.fullName || "Lab team"} · {roleName}
        </Text>
        <Text className="text-sm leading-5 text-muted-foreground">
          {schoolName
            ? `${schoolName} · Your lab essentials in one place.`
            : "Your lab essentials in one place."}
        </Text>
      </Card>

      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-lg font-bold text-foreground">Quick actions</Text>
      </View>
      <View className="mb-4 flex-row flex-wrap justify-between">
        {roleActions.map((action) => (
          <Pressable
            accessibilityRole="button"
            key={action.label}
            onPress={() => openAction(action.page)}
            className={`mb-3 rounded-2xl border border-border bg-surface p-3 ${roleActions.length === 1 ? "w-full flex-row items-center" : "w-[48%]"}`}
          >
            <View
              className={`h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 ${roleActions.length === 1 ? "mr-3" : "mb-2"}`}
            >
              <Ionicons name={action.icon} size={25} color={colors.primaryLight} />
            </View>
            <Text className="font-semibold text-foreground">{action.label}</Text>
          </Pressable>
        ))}
      </View>

      <Card className="mb-5 flex-row items-center border-success">
        <View className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-success-soft">
          <Ionicons name="checkmark-circle-outline" size={25} color={colors.success} />
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-foreground">
            {role === "technician"
              ? "Inventory check-in"
              : role === "teacher"
                ? "Booking updates"
                : "School activity"}
          </Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            All good — you’re all caught up.
          </Text>
        </View>
      </Card>

      <RoleDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        schoolName={schoolName}
      />
    </Screen>
  );
}
