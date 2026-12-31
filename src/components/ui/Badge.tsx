import { Text, View } from "react-native";

export function Badge({
  label,
  tone = "blue",
}: {
  label: string;
  tone?: "blue" | "green" | "amber" | "red" | "gray";
}) {
  const toneClass = {
    blue: "bg-blue-950 text-blue-300",
    green: "bg-green-950 text-green-300",
    amber: "bg-amber-950 text-amber-300",
    red: "bg-red-950 text-red-300",
    gray: "bg-slate-700 text-slate-300",
  }[tone];
  return (
    <View className={`self-start rounded-full px-3 py-1 ${toneClass.split(" ")[0]}`}>
      <Text className={`text-xs font-semibold ${toneClass.split(" ")[1]}`}>
        {label}
      </Text>
    </View>
  );
}
