import { Text, View } from "react-native";
import { useToastStore } from "@/store/toast.store";

export function ToastHost() {
  const message = useToastStore((state) => state.message);
  const tone = useToastStore((state) => state.tone);
  if (!message) return null;

  const styles =
    tone === "error"
      ? "border-red-500 bg-red-950"
      : "border-green-500 bg-green-950";

  return (
    <View
      pointerEvents="none"
      accessibilityRole="alert"
      className={`absolute bottom-8 left-4 right-4 z-50 rounded-xl border px-4 py-3 ${styles}`}
    >
      <Text className="text-sm font-medium text-white">{message}</Text>
    </View>
  );
}
