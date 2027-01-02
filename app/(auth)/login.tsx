import { zodResolver } from "@hookform/resolvers/zod";
import { Ionicons } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { authErrorMessage, login } from "@/api/auth";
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
  return "/(app)/(superadmin)/home";
}

export default function LoginScreen() {
  const setSession = useAuthStore((state) => state.setSession);
  const passwordInput = useRef<TextInputInstance>(null);
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    mode: "onChange",
    defaultValues: { email: "", password: "" },
  });
  const email = watch("email");
  const password = watch("password");
  const canSubmit = isValid && Boolean(email.trim()) && Boolean(password) && !submitting;

  const submit = handleSubmit(async ({ email: submittedEmail, password: submittedPassword }) => {
    setServerError("");
    setSubmitting(true);
    try {
      const session = await login(submittedEmail.trim(), submittedPassword);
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
    <SafeAreaView className="flex-1 bg-slate-950">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View className="flex-1 overflow-hidden">
          <View
            pointerEvents="none"
            className="absolute -right-20 top-8 h-56 w-56 rounded-full bg-blue-500/10"
          />
          <View
            pointerEvents="none"
            className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-blue-600/10"
          />
          <ScrollView
            className="flex-1"
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
              paddingHorizontal: 24,
              paddingVertical: 28,
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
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
                <Text className="text-center text-3xl font-bold tracking-tight text-white">
                  SmartTech Lab
                </Text>
                <Text className="mt-1 text-center text-sm text-slate-400">
                  Laboratory Management System
                </Text>
              </View>

              <View className="rounded-3xl border border-slate-700/80 bg-slate-800 p-5 shadow-lg shadow-black/20">
                <Text className="text-2xl font-bold text-white">Welcome back</Text>
                <Text className="mb-6 mt-1 text-sm text-slate-400">
                  Sign in to continue
                </Text>

                {serverError ? (
                  <View
                    accessibilityRole="alert"
                    className="mb-4 flex-row items-start rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-3"
                  >
                    <Ionicons
                      name="alert-circle"
                      size={19}
                      color="#f87171"
                      style={{ marginRight: 9, marginTop: 1 }}
                    />
                    <Text className="flex-1 text-sm leading-5 text-red-300">
                      {serverError}
                    </Text>
                  </View>
                ) : null}

                <Controller
                  control={control}
                  name="email"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="mb-4">
                      <Text className="mb-2 text-sm font-medium text-slate-200">
                        Email
                      </Text>
                      <TextInput
                        accessibilityLabel="Email"
                        placeholder="you@school.edu"
                        placeholderTextColor="#64748b"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete="email"
                        textContentType="emailAddress"
                        returnKeyType="next"
                        blurOnSubmit={false}
                        onSubmitEditing={() => passwordInput.current?.focus()}
                        value={value}
                        onChangeText={(text) => {
                          setServerError("");
                          onChange(text);
                        }}
                        onBlur={() => {
                          onBlur();
                          setEmailFocused(false);
                        }}
                        onFocus={() => setEmailFocused(true)}
                        className={`min-h-[52px] rounded-xl border bg-slate-900 px-4 text-base text-white ${
                          errors.email
                            ? "border-red-500"
                            : emailFocused
                              ? "border-blue-500"
                              : "border-slate-700"
                        }`}
                      />
                      {errors.email?.message ? (
                        <Text className="mt-1.5 text-xs text-red-400">
                          {errors.email.message}
                        </Text>
                      ) : null}
                    </View>
                  )}
                />

                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <View className="mb-2">
                      <Text className="mb-2 text-sm font-medium text-slate-200">
                        Password
                      </Text>
                      <View
                        className={`min-h-[52px] flex-row items-center rounded-xl border bg-slate-900 ${
                          errors.password
                            ? "border-red-500"
                            : passwordFocused
                              ? "border-blue-500"
                              : "border-slate-700"
                        }`}
                      >
                        <TextInput
                          ref={passwordInput}
                          accessibilityLabel="Password"
                          placeholder="Enter your password"
                          placeholderTextColor="#64748b"
                          secureTextEntry={!showPassword}
                          autoComplete="password"
                          textContentType="password"
                          autoCapitalize="none"
                          returnKeyType="done"
                          onSubmitEditing={() => void submit()}
                          value={value}
                          onChangeText={(text) => {
                            setServerError("");
                            onChange(text);
                          }}
                          onBlur={() => {
                            onBlur();
                            setPasswordFocused(false);
                          }}
                          onFocus={() => setPasswordFocused(true)}
                          className="min-h-[50px] flex-1 px-4 text-base text-white"
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                          hitSlop={10}
                          onPress={() => setShowPassword((visible) => !visible)}
                          className="min-h-[50px] min-w-[48px] items-center justify-center"
                        >
                          <Ionicons
                            name={showPassword ? "eye-off-outline" : "eye-outline"}
                            size={21}
                            color="#94a3b8"
                          />
                        </Pressable>
                      </View>
                      {errors.password?.message ? (
                        <Text className="mt-1.5 text-xs text-red-400">
                          {errors.password.message}
                        </Text>
                      ) : null}
                    </View>
                  )}
                />

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !canSubmit, busy: submitting }}
                  disabled={!canSubmit}
                  onPress={() => void submit()}
                  className={`min-h-[52px] flex-row items-center justify-center rounded-xl bg-blue-600 px-4 ${
                    canSubmit ? "active:bg-blue-500" : "opacity-50"
                  }`}
                >
                  {submitting ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text className="text-base font-semibold text-white">Sign in</Text>
                  )}
                </Pressable>
              </View>

              <View className="mt-5 flex-row items-center justify-center">
                <Text className="text-sm text-slate-400">
                  Don&apos;t have an account?{" "}
                </Text>
                <Link
                  href="/(auth)/register"
                  className="text-sm font-semibold text-blue-300"
                >
                  Register
                </Link>
              </View>
            </View>
            <Text className="mt-8 text-center text-xs text-slate-500">
              SmartTech Lab · v1.0
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
