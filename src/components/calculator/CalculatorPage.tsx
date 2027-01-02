import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { Screen } from "@/components/ui/Screen";
import { colors } from "@/theme/colors";

export function CalculatorPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Screen scroll>
      <View className="mb-5 flex-row items-center">
        <Pressable
          accessibilityLabel="Back to calculator hub"
          onPress={() => router.back()}
          className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-surface"
        >
          <Ionicons name="arrow-back" size={23} color={colors.text} />
        </Pressable>
        <Text className="flex-1 text-2xl font-bold text-foreground">{title}</Text>
      </View>
      {children}
    </Screen>
  );
}
