import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { rolePath } from "@/navigation/role-routes";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

export function InventoryPageHeader({ title }: { title: string }) {
  const role = useAuthStore((state) => state.user?.role);
  const schoolRole =
    role === "teacher" || role === "dean" ? role : "technician";

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.navigate(rolePath(schoolRole, "inventory") as never);
  }

  return (
    <View className="mb-4 flex-row items-center">
      <Pressable
        accessibilityLabel="Back to inventory"
        onPress={goBack}
        className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-surface"
      >
        <Ionicons name="arrow-back" size={23} color={colors.text} />
      </Pressable>
      <Text className="flex-1 text-2xl font-bold text-foreground">{title}</Text>
    </View>
  );
}
