import { Text } from "react-native";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";

export function PlaceholderScreen({
  title,
  description = "Coming soon — parity with web.",
}: {
  title: string;
  description?: string;
}) {
  return (
    <Screen scroll>
      <Text className="mb-5 text-2xl font-bold text-slate-50">{title}</Text>
      <Card>
        <Text className="mb-2 text-lg font-semibold text-slate-100">{title}</Text>
        <Text className="text-slate-400">{description}</Text>
      </Card>
    </Screen>
  );
}
