import { Pressable, ScrollView, Text, View } from "react-native";

export interface TabOption<T extends string> {
  value: T;
  label: string;
}

interface TabsProps<T extends string> {
  options: readonly TabOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
}: TabsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mb-4 max-h-12"
    >
      <View className="flex-row rounded-xl border border-border bg-surface p-1">
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: option.value === value }}
            onPress={() => onChange(option.value)}
            className={`rounded-lg px-4 py-2 ${option.value === value ? "bg-primary" : "bg-transparent"}`}
          >
            <Text className={`font-semibold ${option.value === value ? "text-primary-foreground" : "text-foreground"}`}>{option.label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
