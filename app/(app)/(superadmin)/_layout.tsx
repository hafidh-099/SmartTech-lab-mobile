import { Redirect, Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import { homePath } from "@/navigation/role-routes";

const hiddenRoutes = [
  "deans",
  "users",
  "audit-logs",
  "school/create",
  "school/[id]",
];

export default function SuperAdminLayout() {
  const role = useAuthStore((state) => state.user?.role);
  if (role !== "super_admin") {
    return <Redirect href={(role ? homePath(role) : "/(auth)/login") as never} />;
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
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={typeof color === "string" ? color : colors.textMuted} size={Math.max(size, 26)} />,
        }}
      />
      <Tabs.Screen
        name="schools"
        options={{
          title: "Schools",
          tabBarIcon: ({ color, size }) => <Ionicons name="business-outline" color={typeof color === "string" ? color : colors.textMuted} size={Math.max(size, 26)} />,
        }}
      />
      <Tabs.Screen
        name="subscriptions"
        options={{
          title: "Subscriptions",
          tabBarIcon: ({ color, size }) => <Ionicons name="card-outline" color={typeof color === "string" ? color : colors.textMuted} size={Math.max(size, 26)} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" color={typeof color === "string" ? color : colors.textMuted} size={Math.max(size, 26)} />,
        }}
      />
      {hiddenRoutes.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null }} />
      ))}
    </Tabs>
  );
}
