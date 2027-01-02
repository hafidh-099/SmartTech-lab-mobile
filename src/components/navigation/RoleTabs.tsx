import { Redirect, Tabs, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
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
  if (role === "super_admin") return "/(app)/(superadmin)/home";
  return "/(app)/super-admin";
}

export function RoleTabs({
  tabs,
  hiddenRoutes,
  role,
}: {
  tabs: RoleTab[];
  hiddenRoutes: string[];
  role: Exclude<UserRole, "super_admin">;
}) {
  const userRole = useAuthStore((state) => state.user?.role);
  const segments = useSegments();
  const isCalculatorDetail =
    role === "technician" &&
    segments.some((segment) =>
      ["solution", "unit-conversion", "math"].includes(segment),
    );
  if (userRole !== role) {
    return <Redirect href={roleHome(userRole) as never} />;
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
          height: 72,
          paddingBottom: 10,
          paddingTop: 7,
          display: isCalculatorDetail ? "none" : "flex",
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      {[...tabs, ...hiddenRoutes.map((name) => ({ name, title: name, icon: "ellipse-outline" as const }))].map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            ...(hiddenRoutes.includes(tab.name) ? { href: null } : {}),
            tabBarIcon: ({ color, size, focused }) => {
              const iconColor =
                typeof color === "string" ? color : colors.textMuted;
              const center = tab.name === "calculator";
              return (
                <View
                  className={`${center ? "h-11 w-11 rounded-2xl" : ""} items-center justify-center ${center && focused ? "bg-primary" : ""}`}
                >
                  <Ionicons
                    name={tab.icon}
                    color={center && focused ? colors.primaryForeground : iconColor}
                    size={Math.max(size, 26)}
                  />
                </View>
              );
            },
          }}
        />
      ))}
    </Tabs>
  );
}
