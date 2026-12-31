import type { PropsWithChildren } from "react";
import { View } from "react-native";

export function Card({
  children,
  className = "",
}: PropsWithChildren<{ className?: string }>) {
  return (
    <View className={`rounded-2xl border border-slate-700 bg-slate-800 p-4 ${className}`}>
      {children}
    </View>
  );
}
