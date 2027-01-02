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
    primary: "bg-primary",
    secondary: "border border-border bg-surface-2",
    danger: "bg-destructive",
    ghost: "border border-border bg-transparent",
  }[variant];
  const textClass = {
    primary: "text-primary-foreground",
    secondary: "text-foreground",
    danger: "text-destructive-foreground",
    ghost: "text-foreground",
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
        <Text className={`text-center font-semibold ${textClass}`}>{children}</Text>
      )}
    </Pressable>
  );
}
