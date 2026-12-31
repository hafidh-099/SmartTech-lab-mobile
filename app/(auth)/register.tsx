import { Link } from "expo-router";
import { Text } from "react-native";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";

export default function RegisterScreen() {
  return (
    <Screen scroll contentContainerStyle={{ justifyContent: "center" }}>
      <Text className="mb-5 text-2xl font-bold text-white">Registration</Text>
      <Card>
        <Text className="text-base leading-6 text-slate-300">
          Accounts are created through the school registration process. Contact
          your school Dean for an invitation, then sign in with your account.
        </Text>
      </Card>
      <Link href="/(auth)/login" className="mt-5 text-center text-blue-300">
        Back to sign in
      </Link>
    </Screen>
  );
}
