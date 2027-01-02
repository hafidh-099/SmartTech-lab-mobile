import { Text, View } from "react-native";

export function Badge({
  label,
  tone = "blue",
}: {
  label: string;
  tone?: "blue" | "green" | "amber" | "red" | "gray";
}) {
  const toneClass = {
    blue: "bg-primary-soft text-primary-soft-foreground",
    green: "bg-success-soft text-success-soft-foreground",
    amber: "bg-warning-soft text-warning-soft-foreground",
    red: "bg-destructive-soft text-destructive-soft-foreground",
    gray: "bg-surface-2 text-muted-foreground",
  }[tone];
  return <View className={`self-start rounded-full px-3 py-1 ${toneClass}`}>
    <Text className="text-xs font-semibold">{label}</Text>
  </View>;
}
