import { Image, Text, View } from "react-native";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";

export default function RegisterScreen() {
  return (
    <SafeAreaView className="flex-1 justify-center bg-background px-6 py-8">
      <View className="w-full self-center" style={{ maxWidth: 440 }}>
        <View className="mb-7 items-center">
          <View className="mb-4 h-28 w-28 items-center justify-center rounded-[28px] border border-border bg-surface p-2">
            <Image
              source={require("../../assets/main-logo.png")}
              className="h-full w-full"
              resizeMode="contain"
              accessibilityLabel="SmartTech Lab logo"
            />
          </View>
          <Text className="text-center text-3xl font-bold text-foreground">
            SmartTech Lab
          </Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">
            Laboratory Management System
          </Text>
        </View>

        <Card className="rounded-3xl border border-border bg-surface p-5">
          <Text className="mb-3 text-2xl font-bold text-foreground">
            Registration
          </Text>
          <Text className="text-base leading-6 text-muted-foreground">
            Accounts are created through your school. Contact your school Dean
            for an invitation, then sign in with your account.
          </Text>
        </Card>
        <Link
          href="/(auth)/login"
          className="mt-5 text-center text-sm font-semibold text-link"
        >
          Back to sign in
        </Link>
        <Text className="mt-8 text-center text-xs text-muted-foreground">
          SmartTech Lab · v1.0
        </Text>
      </View>
    </SafeAreaView>
  );
}
