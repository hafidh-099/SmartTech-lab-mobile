import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

export function InventoryChooser() {
  const role = useAuthStore((state) => state.user?.role);
  const roleName =
    role === "teacher" || role === "dean" ? role : "technician";

  const destinations = [
    {
      label: "Chemicals",
      subtitle: "Stock, expiry, restock",
      icon: "flask-outline" as const,
      page: "chemicals",
    },
    {
      label: "Equipment",
      subtitle: "Apparatus, glassware, service schedule",
      icon: "construct-outline" as const,
      page: "equipment",
    },
  ];

  return (
    <Screen scroll>
      <Text className="mb-1 text-2xl font-bold text-foreground">Inventory</Text>
      <Text className="mb-5 text-muted-foreground">
        Choose a lab inventory category.
      </Text>
      {destinations.map((destination) => (
        <Pressable
          accessibilityRole="button"
          key={destination.page}
          onPress={() =>
            router.push(`/(app)/inventory/${destination.page}` as never)
          }
        >
          <Card className="mb-4 flex-row items-center py-5">
            <View className="mr-4 h-14 w-14 items-center justify-center rounded-2xl bg-surface-2">
              <Ionicons
                name={destination.icon}
                size={28}
                color={colors.primaryLight}
              />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold text-foreground">
                {destination.label}
              </Text>
              <Text className="mt-1 text-sm text-muted-foreground">
                {destination.subtitle}
              </Text>
              {roleName !== "technician" ? (
                <Text className="mt-1 text-xs text-link">Read-only</Text>
              ) : null}
            </View>
            <Ionicons
              name="chevron-forward"
              size={22}
              color={colors.textMuted}
            />
          </Card>
        </Pressable>
      ))}
    </Screen>
  );
}
