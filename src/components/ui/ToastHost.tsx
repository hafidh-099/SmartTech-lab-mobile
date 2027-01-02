import { Text, View } from "react-native";
import { useToastStore } from "@/store/toast.store";

export function ToastHost() {
  const message = useToastStore((state) => state.message);
  const tone = useToastStore((state) => state.tone);
  if (!message) return null;

  const containerStyle = tone === "error"
    ? "border-destructive bg-destructive-soft"
    : "border-success bg-success-soft";
  const textStyle = tone === "error"
    ? "text-destructive-soft-foreground"
    : "text-success-soft-foreground";

  return (
    <View
      pointerEvents="none"
      accessibilityRole="alert"
      className={`absolute bottom-8 left-4 right-4 z-50 rounded-xl border px-4 py-3 ${containerStyle}`}
    >
      <Text className={`text-sm font-medium ${textStyle}`}>{message}</Text>
    </View>
  );
}
