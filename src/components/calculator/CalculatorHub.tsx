import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Card } from "@/components/ui/Card";
import { rolePath } from "@/navigation/role-routes";
import { colors } from "@/theme/colors";

const tools = [
  {
    title: "Solution Calculator",
    subtitle: "Prepare solutions, dilutions, and concentrations",
    icon: "flask-outline",
    page: "calculator/solution",
  },
  {
    title: "Unit Conversion",
    subtitle: "Convert mass, volume, temperature, and amount",
    icon: "swap-horizontal-outline",
    page: "calculator/unit-conversion",
  },
  {
    title: "Math Calculator",
    subtitle: "Scientific expressions and lab constants",
    icon: "calculator-outline",
    page: "calculator/math",
  },
] as const;

export function CalculatorHub() {
  return (
    <View>
      <Text className="mb-1 text-2xl font-bold text-foreground">Calculator</Text>
      <Text className="mb-5 text-muted-foreground">
        Choose an offline lab calculation tool.
      </Text>
      {tools.map((tool) => (
        <Pressable
          accessibilityRole="button"
          key={tool.page}
          onPress={() =>
            router.push(rolePath("technician", tool.page) as never)
          }
        >
          <Card className="mb-4 flex-row items-center py-5">
            <View className="mr-4 h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
              <Ionicons
                name={tool.icon}
                size={27}
                color={colors.primaryLight}
              />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-semibold text-foreground">
                {tool.title}
              </Text>
              <Text className="mt-1 text-sm leading-5 text-muted-foreground">
                {tool.subtitle}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={22}
              color={colors.textMuted}
            />
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
