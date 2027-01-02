import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, Text, View } from "react-native";
import type { SchoolSubscription, SubscriptionStatus } from "@/api/control-center";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  useControlCenterSubscriptions,
  useControlCenterSubscriptionsSummary,
  useLockSchool,
  useUnlockSchool,
  useUpdateSchoolSubscription,
} from "@/hooks/control-center";
import { apiErrorMessage } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import { Button } from "@/components/ui/Button";
import { ControlCenterPage, FilterChips, MetricCard, StatusBadge } from "./ControlCenterPage";

type SubscriptionFilter = "all" | SubscriptionStatus;
const statusOptions: { value: SubscriptionFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "locked", label: "Locked" },
];
const editorStatusOptions: { value: SubscriptionStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "expired", label: "Expired" },
  { value: "locked", label: "Locked" },
];

function SubscriptionCard({
  school,
  pending,
  onEdit,
  onToggleLock,
}: {
  school: SchoolSubscription;
  pending: boolean;
  onEdit: () => void;
  onToggleLock: () => void;
}) {
  return (
    <Card className="mb-3">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${school.name}`}
        onPress={() => router.push(`/(app)/(superadmin)/school/${school.id}` as never)}
      >
        <View className="flex-row items-start">
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-slate-700">
            <Ionicons name="card-outline" size={22} color={colors.primaryLight} />
          </View>
          <View className="flex-1 pr-2">
            <Text className="font-semibold text-white">{school.name}</Text>
            <Text className="mt-1 text-xs text-slate-400">{school.schoolCode}</Text>
          </View>
          <StatusBadge status={school.computedState} />
        </View>
      </Pressable>
      <View className="mt-4 flex-row items-center justify-between border-t border-slate-700 pt-3">
          <View>
            <Text className="text-[11px] uppercase tracking-wide text-slate-500">License expiry</Text>
            <Text className="mt-1 text-sm text-slate-100">
              {school.licenseExpiryDate ? new Date(school.licenseExpiryDate).toLocaleDateString() : "Not set"}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-[11px] uppercase tracking-wide text-slate-500">Time remaining</Text>
            <Text className="mt-1 text-sm font-semibold text-slate-100">
              {school.daysRemaining === null ? "—" : `${school.daysRemaining} days`}
            </Text>
          </View>
      </View>
      <View className="mt-4 flex-row gap-2">
        <Button className="flex-1" variant="secondary" disabled={pending} onPress={onEdit}>Edit</Button>
        <Button
          className="flex-1"
          variant={school.computedState === "locked" ? "primary" : "danger"}
          loading={pending}
          onPress={onToggleLock}
        >
          {school.computedState === "locked" ? "Unlock" : "Lock"}
        </Button>
      </View>
    </Card>
  );
}

export function SubscriptionsScreen() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<SubscriptionFilter>("all");
  const [expiringOnly, setExpiringOnly] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SchoolSubscription | null>(null);
  const [editStatus, setEditStatus] = useState<SubscriptionStatus>("active");
  const [expiry, setExpiry] = useState("");
  const summary = useControlCenterSubscriptionsSummary();
  const updateSubscription = useUpdateSchoolSubscription();
  const lockSchool = useLockSchool();
  const unlockSchool = useUnlockSchool();
  const query = useControlCenterSubscriptions({
    page,
    limit: 20,
    ...(status === "all" ? {} : { status }),
    ...(expiringOnly ? { expiring_within_days: 30 } : {}),
  });
  const subscriptions = query.data?.data ?? [];
  const meta = query.data?.meta;
  const counts = summary.data?.counts;
  const actionPending = lockSchool.isPending || unlockSchool.isPending;

  function openEditor(school: SchoolSubscription) {
    setEditingSchool(school);
    setEditStatus(school.subscriptionStatus);
    setExpiry(school.licenseExpiryDate?.slice(0, 10) ?? "");
    updateSubscription.reset();
  }

  function saveSubscription() {
    if (!editingSchool) return;
    if (expiry && !/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
      showToast("Enter the expiry date as YYYY-MM-DD.", "error");
      return;
    }
    updateSubscription.mutate(
      {
        id: editingSchool.id,
        payload: {
          subscription_status: editStatus,
          ...(expiry ? { license_expiry_date: expiry } : {}),
        },
      },
      {
        onSuccess: () => {
          setEditingSchool(null);
          showToast("Subscription updated.");
        },
      },
    );
  }

  function confirmToggleLock(school: SchoolSubscription) {
    const isLocked = school.computedState === "locked";
    Alert.alert(
      isLocked ? "Unlock school?" : "Lock school?",
      isLocked
        ? `Restore subscription access for ${school.name}?`
        : `Block school access for ${school.name}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: isLocked ? "Unlock" : "Lock",
          style: isLocked ? "default" : "destructive",
          onPress: () => {
            const mutation = isLocked ? unlockSchool : lockSchool;
            lockSchool.reset();
            unlockSchool.reset();
            mutation.mutate(school.id, {
              onSuccess: () => showToast(isLocked ? "School unlocked." : "School locked."),
            });
          },
        },
      ],
    );
  }

  return (
    <ControlCenterPage title="Subscriptions" subtitle="Monitor school licenses and access" query={query}>
      {counts ? (
        <View className="mb-2 flex-row flex-wrap justify-between">
          <MetricCard label="Active" value={counts.active} icon="checkmark-circle-outline" tone="green" />
          <MetricCard label="Expiring soon" value={counts.expiringSoon} icon="time-outline" tone="amber" />
          <MetricCard label="Expired" value={counts.expired} icon="alert-circle-outline" tone="red" />
          <MetricCard label="Locked" value={counts.locked} icon="lock-closed-outline" tone="amber" />
        </View>
      ) : summary.isError ? (
        <Card className="mb-3 border-amber-900">
          <Text className="text-sm text-amber-200">Subscription summary is unavailable.</Text>
          <Pressable onPress={() => void summary.refetch()} className="mt-2">
            <Text className="font-semibold text-blue-300">Retry summary</Text>
          </Pressable>
        </Card>
      ) : null}
      <Text className="mb-1 text-sm font-medium text-slate-300">Status</Text>
      <FilterChips options={statusOptions} value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: expiringOnly }}
        onPress={() => { setExpiringOnly((value) => !value); setPage(1); }}
        className={`mb-4 flex-row items-center rounded-xl border p-3 ${expiringOnly ? "border-blue-600 bg-blue-950" : "border-slate-700 bg-slate-800"}`}
      >
        <Ionicons name={expiringOnly ? "checkbox" : "square-outline"} size={20} color={expiringOnly ? colors.primaryLight : colors.textMuted} />
        <Text className="ml-2 text-sm text-slate-100">Expiring within 30 days</Text>
      </Pressable>
      {lockSchool.isError || unlockSchool.isError ? (
        <Card className="mb-3 border-red-900">
          <Text className="text-sm text-red-200">
            {lockSchool.isError
              ? apiErrorMessage(lockSchool.error, "Could not lock the school.")
              : apiErrorMessage(unlockSchool.error, "Could not unlock the school.")}
          </Text>
        </Card>
      ) : null}
      {subscriptions.length ? subscriptions.map((school) => (
        <SubscriptionCard
          key={school.id}
          school={school}
          pending={actionPending || updateSubscription.isPending}
          onEdit={() => openEditor(school)}
          onToggleLock={() => confirmToggleLock(school)}
        />
      )) : (
        <Card>
          <Text className="font-semibold text-white">No subscriptions found</Text>
          <Text className="mt-1 text-sm text-slate-400">Try another status filter.</Text>
        </Card>
      )}
      {meta && meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onPress={() => setPage((value) => value - 1)}>Previous</Button>
          <Text className="text-sm text-slate-400">Page {meta.page} of {meta.totalPages}</Text>
          <Button variant="secondary" disabled={page >= meta.totalPages} onPress={() => setPage((value) => value + 1)}>Next</Button>
        </View>
      ) : null}
      <Modal
        visible={editingSchool !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingSchool(null)}
      >
        <KeyboardAvoidingView
          className="flex-1 justify-center bg-black/70 px-4 py-8"
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Card className="border-slate-700">
            <Text className="text-xl font-bold text-white">Edit subscription</Text>
            <Text className="mt-1 text-sm text-slate-400">{editingSchool?.name}</Text>
            <Text className="mb-1 mt-5 text-sm font-medium text-slate-300">Status</Text>
            <FilterChips
              options={editorStatusOptions}
              value={editStatus}
              onChange={setEditStatus}
            />
            <Input
              label="License expiry (YYYY-MM-DD)"
              value={expiry}
              onChangeText={setExpiry}
              placeholder="2027-12-31"
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
            <Text className="mb-4 text-xs text-slate-400">Leave expiry blank to keep the current date.</Text>
            {updateSubscription.isError ? (
              <Text className="mb-3 text-sm text-red-300">
                {apiErrorMessage(updateSubscription.error, "Could not update the subscription.")}
              </Text>
            ) : null}
            <View className="flex-row gap-2">
              <Button className="flex-1" variant="secondary" onPress={() => setEditingSchool(null)}>Cancel</Button>
              <Button className="flex-1" loading={updateSubscription.isPending} onPress={saveSubscription}>Save</Button>
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </ControlCenterPage>
  );
}
