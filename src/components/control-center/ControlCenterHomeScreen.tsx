import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Card } from "@/components/ui/Card";
import { ControlCenterPage, MetricCard, StatusBadge } from "./ControlCenterPage";
import { useControlCenterOverview } from "@/hooks/control-center";
import type { AuditLog, SchoolSubscription } from "@/api/control-center";
import { formatTimestamp } from "@/lib/inventory-dates";
import { colors } from "@/theme/colors";

function ActivityRow({ log }: { log: AuditLog }) {
  return (
    <View className="flex-row border-b border-slate-700 py-3 last:border-b-0">
      <View className="mr-3 mt-1 h-8 w-8 items-center justify-center rounded-full bg-slate-700">
        <Ionicons name="pulse-outline" size={17} color={colors.primaryLight} />
      </View>
      <View className="flex-1">
        <Text className="font-semibold text-slate-100">{log.action.replace(/_/g, " ")}</Text>
        <Text className="mt-1 text-xs text-slate-400">
          {log.user?.fullName ?? "System"}{log.school?.name ? ` · ${log.school.name}` : ""}
        </Text>
        <Text className="mt-1 text-xs text-slate-500">{formatTimestamp(log.createdAt)}</Text>
      </View>
    </View>
  );
}

function ExpiringRow({ school }: { school: SchoolSubscription }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/(app)/(superadmin)/school/${school.id}` as never)}
      className="flex-row items-center border-b border-slate-700 py-3 last:border-b-0"
    >
      <View className="flex-1 pr-3">
        <Text className="font-semibold text-white">{school.name}</Text>
        <Text className="mt-1 text-xs text-slate-400">
          {school.daysRemaining === null ? "No expiry date" : `${school.daysRemaining} days remaining`}
        </Text>
      </View>
      <StatusBadge status={school.computedState} />
    </Pressable>
  );
}

export function ControlCenterHomeScreen() {
  const query = useControlCenterOverview();
  const overview = query.data;
  const totals = overview?.totals;

  return (
    <ControlCenterPage
      title="Control Center"
      subtitle="System-wide operations at a glance"
      query={query}
    >
      {totals ? (
        <>
          <Card className="mb-4 border-blue-900 bg-slate-800">
            <Text className="text-sm font-semibold uppercase tracking-wide text-blue-300">
              Welcome, administrator
            </Text>
            <Text className="mb-1 mt-2 text-xl font-bold text-white">SmartTech Lab overview</Text>
            <Text className="text-sm leading-5 text-slate-300">
              Manage schools, subscriptions, and access across your organization.
            </Text>
          </Card>

          <View className="mb-2 flex-row flex-wrap justify-between">
            <MetricCard label="Active schools" value={totals.schools.active} icon="business-outline" tone="green" />
            <MetricCard label="Locked / expired" value={overview?.lockedOrExpiredSchools ?? 0} icon="lock-closed-outline" tone="amber" />
            <MetricCard label="Total users" value={totals.users.byRole.dean + totals.users.byRole.technician + totals.users.byRole.teacher} icon="people-outline" tone="blue" />
            <MetricCard label="Active users" value={totals.users.byStatus.active} icon="people-outline" tone="blue" />
            <MetricCard label="Pending users" value={totals.users.byStatus.pending} icon="time-outline" tone="amber" />
          </View>

          <View className="mb-2 flex-row flex-wrap justify-between">
            <MetricCard label="Deans" value={totals.users.byRole.dean} icon="person-circle-outline" />
            <MetricCard label="Technicians" value={totals.users.byRole.technician} icon="construct-outline" />
            <MetricCard label="Teachers" value={totals.users.byRole.teacher} icon="easel-outline" />
            <MetricCard label="Schools expired" value={totals.schools.expired} icon="alert-circle-outline" tone="red" />
          </View>

          <Card className="mb-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-white">Subscriptions expiring</Text>
              <Pressable onPress={() => router.push("/(app)/(superadmin)/subscriptions" as never)}>
                <Text className="font-semibold text-blue-300">View all</Text>
              </Pressable>
            </View>
            {overview?.expiringSubscriptions.length ? (
              overview.expiringSubscriptions.slice(0, 5).map((school) => (
                <ExpiringRow key={school.id} school={school} />
              ))
            ) : (
              <Text className="py-2 text-sm text-slate-400">No subscriptions expiring soon.</Text>
            )}
          </Card>

          <Card className="mb-4">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-white">Recent activity</Text>
              <Pressable onPress={() => router.push("/(app)/(superadmin)/audit-logs" as never)}>
                <Text className="font-semibold text-blue-300">Audit logs</Text>
              </Pressable>
            </View>
            {overview?.recentActivity.length ? (
              overview.recentActivity.slice(0, 6).map((log) => <ActivityRow key={log.id} log={log} />)
            ) : (
              <Text className="py-2 text-sm text-slate-400">No recent activity found.</Text>
            )}
          </Card>

          <Card className="mb-3">
            <Text className="mb-3 text-lg font-bold text-white">Platform activity</Text>
            <View className="flex-row justify-between">
              <View>
                <Text className="text-xl font-bold text-white">{totals.bookings.pending}</Text>
                <Text className="mt-1 text-xs text-slate-400">Pending bookings</Text>
              </View>
              <View>
                <Text className="text-xl font-bold text-white">{totals.chemicals + totals.equipment}</Text>
                <Text className="mt-1 text-xs text-slate-400">Inventory records</Text>
              </View>
              <View>
                <Text className="text-xl font-bold text-white">{totals.invitations.active}</Text>
                <Text className="mt-1 text-xs text-slate-400">Active invites</Text>
              </View>
            </View>
          </Card>
        </>
      ) : null}
    </ControlCenterPage>
  );
}
