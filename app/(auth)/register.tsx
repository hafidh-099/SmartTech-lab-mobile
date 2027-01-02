import { Image, Text, View } from "react-native";
import { Link } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card } from "@/components/ui/Card";

export default function RegisterScreen() {
  return (
    <SafeAreaView className="flex-1 justify-center bg-slate-950 px-6 py-8">
      <View className="w-full self-center" style={{ maxWidth: 440 }}>
        <View className="mb-7 items-center">
          <View className="mb-4 h-28 w-28 items-center justify-center rounded-[28px] border border-slate-700 bg-slate-800 p-2">
            <Image
              source={require("../../assets/main-logo.png")}
              className="h-full w-full"
              resizeMode="contain"
              accessibilityLabel="SmartTech Lab logo"
            />
          </View>
          <Text className="text-center text-3xl font-bold text-white">
            SmartTech Lab
          </Text>
          <Text className="mt-1 text-center text-sm text-slate-400">
            Laboratory Management System
          </Text>
        </View>

        <Card className="rounded-3xl border border-slate-700 bg-slate-800 p-5">
          <Text className="mb-3 text-2xl font-bold text-white">
            Registration
          </Text>
          <Text className="text-base leading-6 text-slate-300">
            Accounts are created through your school. Contact your school Dean
            for an invitation, then sign in with your account.
          </Text>
        </Card>
        <Link
          href="/(auth)/login"
          className="mt-5 text-center text-sm font-semibold text-blue-300"
        >
          Back to sign in
        </Link>
        <Text className="mt-8 text-center text-xs text-slate-500">
          SmartTech Lab · v1.0
        </Text>
      </View>
    </SafeAreaView>
  );
}
