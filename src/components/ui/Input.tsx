import { Text, TextInput, View, type TextInputProps } from "react-native";
import { colors } from "@/theme/colors";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <View className="mb-3">
      <Text className="mb-2 text-sm font-medium text-muted-foreground">{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        className={`min-h-12 rounded-xl border bg-surface-2 px-4 py-3 text-base text-foreground focus:border-ring ${error ? "border-destructive" : "border-border"} ${className}`}
        {...props}
      />
      {error ? <Text className="mt-1 text-xs text-destructive">{error}</Text> : null}
    </View>
  );
}
