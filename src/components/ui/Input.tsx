import { Text, TextInput, View, type TextInputProps } from "react-native";

interface InputProps extends TextInputProps {
  label: string;
  error?: string;
}

export function Input({ label, error, className = "", ...props }: InputProps) {
  return (
    <View className="mb-3">
      <Text className="mb-2 text-sm font-medium text-slate-300">{label}</Text>
      <TextInput
        placeholderTextColor="#64748b"
        className={`min-h-12 rounded-xl border bg-slate-900 px-4 py-3 text-base text-slate-50 ${error ? "border-red-500" : "border-slate-700"} ${className}`}
        {...props}
      />
      {error ? <Text className="mt-1 text-xs text-red-400">{error}</Text> : null}
    </View>
  );
}
