import { zodResolver } from "@hookform/resolvers/zod";
import { Link, router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Keyboard, Text, TouchableWithoutFeedback, View } from "react-native";
import { z } from "zod";
import { authErrorMessage, login } from "@/api/auth";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { useAuthStore } from "@/store/auth.store";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});
type LoginValues = z.infer<typeof schema>;

function dashboardForRole(role: string) {
  if (role === "technician") return "/(app)/(technician)/dashboard";
  if (role === "teacher") return "/(app)/(teacher)/dashboard";
  if (role === "dean") return "/(app)/(dean)/dashboard";
  return "/(app)/super-admin";
}

export default function LoginScreen() {
  const setSession = useAuthStore((state) => state.setSession);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const submit = handleSubmit(async ({ email, password }) => {
    setServerError("");
    setSubmitting(true);
    try {
      const session = await login(email.trim(), password);
      await setSession(session.user, {
        accessToken: session.accessToken,
        refreshToken: session.refreshToken,
      });
      router.replace(dashboardForRole(session.user.role) as never);
    } catch (error) {
      setServerError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  });

  return (
    <Screen scroll keyboard contentContainerStyle={{ justifyContent: "center" }}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View className="w-full">
          <Text className="mb-2 text-3xl font-bold text-white">SmartTech Lab</Text>
          <Text className="mb-6 text-slate-400">Sign in to your lab workspace</Text>
          <Card>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email"
                  placeholder="you@school.edu"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Password"
                  placeholder="Enter your password"
                  secureTextEntry
                  autoComplete="password"
                  textContentType="password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                />
              )}
            />
            {serverError ? (
              <Text className="mb-3 text-sm text-red-400">{serverError}</Text>
            ) : null}
            <Button onPress={() => void submit()} loading={submitting}>
              Sign in
            </Button>
          </Card>
          <Link href="/(auth)/register" className="mt-5 text-center text-blue-300">
            Need an account? Registration information
          </Link>
        </View>
      </TouchableWithoutFeedback>
    </Screen>
  );
}
