import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import { api } from "@/api/axios";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { Badge } from "@/components/ui/Badge";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import { useThemeStore, type ThemePreference } from "@/theme/theme-store";
import type { ProfileResponse, UserRole } from "@/types/auth";

type Dialog = "edit" | "password" | "school" | null;
const themeOptions: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
];

function initials(name: string | undefined) {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "ST"
  );
}

function accountError(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Please try again.";
}

function AccountRow({
  icon,
  title,
  onPress,
  trailing,
  danger = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  onPress?: () => void;
  trailing?: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="min-h-14 flex-row items-center border-b border-border px-1 py-3"
    >
      <Ionicons
        name={icon}
        size={21}
        color={danger ? colors.danger : colors.textMuted}
      />
      <Text
        className={`ml-3 flex-1 text-[15px] font-medium ${danger ? "text-destructive-soft-foreground" : "text-foreground"}`}
      >
        {title}
      </Text>
      {trailing ??
        (onPress ? (
          <Ionicons name="chevron-forward" size={19} color={colors.textMuted} />
        ) : null)}
    </Pressable>
  );
}

export function ProfileScreen() {
  const authUser = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const clearSession = useAuthStore((state) => state.clearSession);
  const themePreference = useThemeStore((state) => state.preference);
  const setThemePreference = useThemeStore((state) => state.setPreference);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [themePicker, setThemePicker] = useState(false);
  const profile = useQuery({
    queryKey: ["profile", "me"],
    queryFn: async () => {
      const { data } = await api.get<ProfileResponse>("/profile/me");
      return data;
    },
    retry: false,
  });
  const user = profile.data?.user;
  const school = profile.data?.school;
  const displayName = user?.full_name ?? authUser?.fullName ?? "SmartTech user";
  const displayEmail = user?.email ?? authUser?.email ?? "";
  const displayPhone = user?.phone ?? authUser?.phone ?? "";
  const role: UserRole | undefined = user?.role ?? authUser?.role;
  const subscription = school?.subscription_status;
  const themeMode = themeOptions.find((option) => option.value === themePreference)?.label ?? "Dark";

  useEffect(() => {
    setFullName(displayName);
    setPhone(displayPhone);
  }, [displayName, displayPhone]);

  function openEdit() {
    setFullName(displayName);
    setPhone(displayPhone);
    setDialog("edit");
  }

  async function saveProfile() {
    if (fullName.trim().length < 2) {
      Alert.alert("Check your name", "Enter at least 2 characters.");
      return;
    }
    if (phone.length > 20) {
      Alert.alert("Check your phone number", "Phone number must be 20 characters or fewer.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.patch<ProfileResponse>("/profile/me", {
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      queryClient.setQueryData(["profile", "me"], data);
      await updateUser({
        fullName: data.user.full_name,
        phone: data.user.phone,
        email: data.user.email,
      });
      setDialog(null);
    } catch (error) {
      Alert.alert("Could not save profile", accountError(error));
    } finally {
      setSaving(false);
    }
  }

  async function changePassword() {
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      Alert.alert(
        "Check your new password",
        "Use at least 8 characters, including a letter and a number.",
      );
      return;
    }
    setSaving(true);
    try {
      await api.post("/profile/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setDialog(null);
      setCurrentPassword("");
      setNewPassword("");
      Alert.alert("Password updated", "Your password was changed.");
    } catch (error) {
      Alert.alert("Could not change password", accountError(error));
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    let clearError: unknown;
    try {
      await clearSession();
    } catch (error) {
      clearError = error;
    }
    queryClient.clear();
    router.replace("/(auth)/login");
    if (clearError instanceof Error) {
      Alert.alert("Session storage warning", clearError.message);
    }
  }

  async function copySchoolCode() {
    if (!school?.school_code) return;
    try {
      await Clipboard.setStringAsync(school.school_code);
      Alert.alert("Copied", "School code copied to clipboard.");
    } catch (error) {
      Alert.alert("Could not copy school code", accountError(error));
    }
  }

  const roleTone = role === "dean" ? "blue" : role === "technician" ? "green" : "amber";
  const subscriptionTone =
    subscription?.toLowerCase() === "active"
      ? "green"
      : subscription?.toLowerCase() === "locked"
        ? "red"
        : "amber";

  return (
    <Screen scroll>
      <Text className="mb-5 text-2xl font-bold text-foreground">My Account</Text>
      {profile.isError ? (
        <Card className="mb-4 border-warning">
          <Text className="text-sm text-warning-soft-foreground">
            Could not load school details. Profile information saved on this device is shown where available.
          </Text>
          <Pressable onPress={() => void profile.refetch()} className="mt-2">
            <Text className="font-semibold text-link">Try again</Text>
          </Pressable>
        </Card>
      ) : null}
      <Card className="mb-5">
        <View className="mb-4 flex-row items-center">
          <View className="mr-3 h-16 w-16 items-center justify-center rounded-full bg-primary">
            <Text className="text-xl font-bold text-primary-foreground">{initials(displayName)}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-foreground">{displayName}</Text>
            <Text className="mt-1 text-sm text-muted-foreground">{displayEmail}</Text>
            {displayPhone ? (
              <Text className="mt-1 text-sm text-muted-foreground">{displayPhone}</Text>
            ) : null}
          </View>
          <Pressable
            accessibilityLabel="Edit personal information"
            onPress={openEdit}
            className="h-10 w-10 items-center justify-center rounded-full bg-surface-2"
          >
            <Ionicons name="pencil-outline" size={19} color={colors.text} />
          </Pressable>
        </View>
        <View className="border-t border-border pt-3">
          <View className="mb-3 flex-row items-center">
            <View className="flex-1">
              <Text className="text-xs uppercase tracking-wide text-muted-foreground">
                School
              </Text>
              <Text className="mt-1 font-medium text-foreground">
                {school?.name ?? "School details unavailable"}
              </Text>
            </View>
          </View>
          {school?.school_code ? (
            <View className="mb-3 flex-row items-center">
              <View className="flex-1">
                <Text className="text-xs uppercase tracking-wide text-muted-foreground">
                  School code
                </Text>
                <Text className="mt-1 font-medium text-foreground">
                  {school.school_code}
                </Text>
              </View>
              <Pressable
                accessibilityLabel="Copy school code"
                onPress={() => void copySchoolCode()}
                className="h-9 w-9 items-center justify-center rounded-lg bg-surface-2"
              >
                <Ionicons name="copy-outline" size={18} color={colors.text} />
              </Pressable>
            </View>
          ) : null}
          <View className="flex-row flex-wrap gap-2">
            {role ? (
              <Badge label={role.replace("_", " ")} tone={roleTone} />
            ) : null}
            {subscription ? (
              <Badge label={`Subscription · ${subscription}`} tone={subscriptionTone} />
            ) : null}
          </View>
        </View>
      </Card>

      <Text className="mb-2 ml-1 text-lg font-bold text-foreground">My Account</Text>
      <Card className="mb-5 py-1">
        <AccountRow
          icon="person-circle-outline"
          title="Personal information"
          onPress={openEdit}
        />
        <AccountRow
          icon="lock-closed-outline"
          title="Change password"
          onPress={() => setDialog("password")}
        />
        <AccountRow
          icon="business-outline"
          title="School details"
          onPress={() => setDialog("school")}
        />
        <AccountRow
          icon="notifications-outline"
          title="Notifications"
          trailing={
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.text}
            />
          }
        />
        <AccountRow
          icon="color-palette-outline"
          title={`Theme · ${themeMode}`}
          onPress={() => setThemePicker((current) => !current)}
        />
        {themePicker ? (
          <View className="mb-2 flex-row gap-2 pl-9">
            {themeOptions.map((theme) => (
              <Pressable
                key={theme.value}
                accessibilityRole="button"
                accessibilityState={{ selected: themePreference === theme.value }}
                onPress={() => {
                  void setThemePreference(theme.value).catch((error: unknown) => {
                    Alert.alert("Could not save theme", accountError(error));
                  });
                  setThemePicker(false);
                }}
                className={`rounded-full px-3 py-2 ${themePreference === theme.value ? "bg-primary" : "bg-surface-2"}`}
              >
                <Text className={`text-sm ${themePreference === theme.value ? "text-primary-foreground" : "text-foreground"}`}>{theme.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <AccountRow
          icon="log-out-outline"
          title="Logout"
          onPress={() => void logout()}
          danger
        />
      </Card>

      <Modal
        visible={dialog !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDialog(null)}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-end bg-overlay"
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View className="max-h-[88%] rounded-t-3xl border-t border-border bg-background p-5 pb-8">
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-foreground">
                {dialog === "edit"
                  ? "Personal information"
                  : dialog === "password"
                    ? "Change password"
                    : "School details"}
              </Text>
              <Pressable
                accessibilityLabel="Close dialog"
                onPress={() => setDialog(null)}
                className="h-9 w-9 items-center justify-center rounded-full bg-surface"
              >
                <Ionicons name="close" size={22} color={colors.text} />
              </Pressable>
            </View>
            {dialog === "edit" ? (
              <>
                <Input
                  label="Full name"
                  value={fullName}
                  onChangeText={setFullName}
                  autoCapitalize="words"
                  maxLength={120}
                />
                <Input
                  label="Phone"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={20}
                />
                <Button loading={saving} onPress={() => void saveProfile()}>
                  Save changes
                </Button>
              </>
            ) : null}
            {dialog === "password" ? (
              <>
                <Input
                  label="Current password"
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  secureTextEntry
                />
                <Input
                  label="New password"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry
                />
                <Button loading={saving} onPress={() => void changePassword()}>
                  Update password
                </Button>
              </>
            ) : null}
            {dialog === "school" ? (
              <View>
                {[
                  ["School", school?.name],
                  ["School code", school?.school_code],
                  ["Region", school?.region],
                  ["District", school?.district],
                  ["Subscription", school?.subscription_status],
                  [
                    "License expiry",
                    school?.license_expiry_date
                      ? new Date(school.license_expiry_date).toLocaleDateString()
                      : null,
                  ],
                ].map(([label, value]) => (
                  <View
                    key={label}
                    className="border-b border-border py-3"
                  >
                    <Text className="text-xs uppercase text-muted-foreground">
                      {label}
                    </Text>
                    <Text className="mt-1 text-base text-foreground">
                      {value || "Not available"}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}
