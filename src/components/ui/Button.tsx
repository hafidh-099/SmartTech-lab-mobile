import type { PropsWithChildren } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";
import { colors } from "@/theme/colors";

interface ButtonProps extends PropsWithChildren {
  onPress: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}

export function Button({
  children,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  className = "",
}: ButtonProps) {
  const variantClass = {
    primary: "bg-blue-600",
    secondary: "bg-slate-700",
    danger: "bg-red-700",
    ghost: "bg-transparent border border-slate-600",
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      className={`min-h-12 flex-row items-center justify-center rounded-xl px-4 py-3 ${variantClass} ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text className="text-center font-semibold text-white">{children}</Text>
      )}
    </Pressable>
  );
}
