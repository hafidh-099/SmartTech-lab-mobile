import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState, type PropsWithChildren, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { apiErrorMessage } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import { ControlCenterDrawer } from "./ControlCenterDrawer";

interface QueryState {
  data: unknown;
  error?: unknown;
  isError: boolean;
  isLoading: boolean;
  isRefetching: boolean;
  refetch: () => Promise<unknown>;
}

export function ControlCenterPage({
  title,
  subtitle,
  query,
  children,
  rightAction,
  onBack,
  keyboard = false,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  query?: QueryState;
  rightAction?: ReactNode;
  onBack?: () => void;
  keyboard?: boolean;
}>) {
  const [drawerVisible, setDrawerVisible] = useState(false);
  const noDataError = Boolean(query?.isError && query.data === undefined);
  return (
    <Screen
      scroll
      keyboard={keyboard}
      refreshControl={
        query ? (
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primaryLight}
            colors={[colors.primaryLight]}
          />
        ) : undefined
      }
    >
      <View className="mb-5 flex-row items-center">
        {onBack ? (
          <Pressable
            accessibilityLabel="Go back"
            onPress={onBack}
            className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons name="arrow-back" size={23} color={colors.text} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityLabel="Open menu"
            onPress={() => setDrawerVisible(true)}
            className="mr-3 h-11 w-11 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons name="menu-outline" size={26} color={colors.text} />
          </Pressable>
        )}
        <View className="flex-1">
          <Text className="text-xl font-bold text-foreground">{title}</Text>
          {subtitle ? <Text className="mt-1 text-xs text-muted-foreground">{subtitle}</Text> : null}
        </View>
        {rightAction}
      </View>
      {query?.isLoading && query.data === undefined ? (
        <View className="items-center py-12">
          <ActivityIndicator color={colors.primaryLight} size="large" />
          <Text className="mt-3 text-sm text-muted-foreground">Loading {title.toLowerCase()}…</Text>
        </View>
      ) : noDataError ? (
        <Card>
          <Text className="font-semibold text-destructive-soft-foreground">Could not load {title.toLowerCase()}</Text>
          <Text className="mt-2 text-sm text-muted-foreground">
            {apiErrorMessage(query?.error, "Check your connection and try again.")}
          </Text>
          <Button className="mt-4" variant="secondary" onPress={() => void query?.refetch()}>
            Try again
          </Button>
        </Card>
      ) : (
        <>
          {query?.isError ? (
            <Card className="mb-3 border-warning">
              <Text className="text-sm text-warning-soft-foreground">
                Refresh failed. Showing the most recently loaded information.
              </Text>
              <Pressable onPress={() => void query.refetch()} className="mt-2">
                <Text className="font-semibold text-link">Try again</Text>
              </Pressable>
            </Card>
          ) : null}
          {children}
        </>
      )}
      {!onBack ? (
        <ControlCenterDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} />
      ) : null}
    </Screen>
  );
}

export function MetricCard({
  label,
  value,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  tone?: "blue" | "green" | "amber" | "red";
}) {
  const iconColor = {
    blue: colors.primaryLight,
    green: colors.success,
    amber: colors.warning,
    red: colors.danger,
  }[tone];
  return (
    <Card className="mb-3 w-[48%]">
      <View className="mb-3 h-10 w-10 items-center justify-center rounded-xl bg-surface-2">
        <Ionicons name={icon} color={iconColor} size={21} />
      </View>
      <Text className="text-2xl font-bold text-foreground">{value}</Text>
      <Text className="mt-1 text-xs text-muted-foreground">{label}</Text>
    </Card>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View className="mb-3 flex-row flex-wrap gap-2">
      {options.map((option) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: option.value === value }}
          key={option.value}
          onPress={() => onChange(option.value)}
          className={`rounded-full border px-3 py-2 ${
            option.value === value ? "border-primary bg-primary" : "border-border bg-surface"
          }`}
        >
          <Text className={`text-xs font-semibold ${option.value === value ? "text-primary-foreground" : "text-foreground"}`}>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "active" ? "green" :
      status === "expiring_soon" || status === "pending" || status === "expired" ? "amber" :
        status === "locked" || status === "inactive" ? "red" : "gray";
  return <Badge label={status.replace(/_/g, " ")} tone={tone} />;
}

export function OneTimePasswordModal({
  password,
  onClose,
}: {
  password: string | null;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  async function copyPassword() {
    if (!password) return;
    try {
      await Clipboard.setStringAsync(password);
      setCopied(true);
    } catch {
      showToast("Could not copy the password.", "error");
    }
  }
  return (
    <Modal
      visible={password !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-center bg-overlay px-5">
        <Card className="border-primary">
          <Text className="text-xl font-bold text-foreground">One-time password</Text>
          <Text className="mt-2 text-sm leading-5 text-muted-foreground">
            Share this temporary password securely. The user should change it after signing in.
          </Text>
          <Text selectable className="my-5 rounded-xl bg-background p-4 text-center text-lg font-bold tracking-widest text-link">
            {password}
          </Text>
          <Button className="mb-3" onPress={() => void copyPassword()}>
            {copied ? "Copied" : "Copy password"}
          </Button>
          <Button variant="secondary" onPress={onClose}>Done</Button>
        </Card>
      </View>
    </Modal>
  );
}

export function openRoute(route: string) {
  router.push(route as never);
}
