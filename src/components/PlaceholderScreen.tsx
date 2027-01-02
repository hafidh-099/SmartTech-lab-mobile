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
      <Text className="mb-5 text-2xl font-bold text-foreground">{title}</Text>
      <Card>
        <Text className="mb-2 text-lg font-semibold text-foreground">{title}</Text>
        <Text className="text-muted-foreground">{description}</Text>
      </Card>
    </Screen>
  );
}
