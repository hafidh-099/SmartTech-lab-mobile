import { Redirect, Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { useAuthStore } from "@/store/auth.store";
import type { UserRole } from "@/types/auth";

export interface RoleTab {
  name: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
}

function roleHome(role: UserRole | undefined) {
  if (role === "technician") return "/(app)/(technician)/dashboard";
  if (role === "teacher") return "/(app)/(teacher)/dashboard";
  if (role === "dean") return "/(app)/(dean)/dashboard";
  return "/(app)/super-admin";
}

export function RoleTabs({
  tabs,
  role,
}: {
  tabs: RoleTab[];
  role: Exclude<UserRole, "super_admin">;
}) {
  const userRole = useAuthStore((state) => state.user?.role);
  if (userRole !== role) {
    return <Redirect href={roleHome(userRole)} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryLight,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => {
              const iconColor =
                typeof color === "string" ? color : colors.textMuted;
              return <Ionicons name={tab.icon} color={iconColor} size={size} />;
            },
          }}
        />
      ))}
    </Tabs>
  );
}
