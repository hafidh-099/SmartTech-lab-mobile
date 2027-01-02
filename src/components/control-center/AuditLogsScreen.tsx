import { Text, View } from "react-native";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useControlCenterAuditLogs } from "@/hooks/control-center";
import { apiErrorMessage } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { Button } from "@/components/ui/Button";
import { ControlCenterPage } from "./ControlCenterPage";

export function AuditLogsScreen() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const validFrom = /^\d{4}-\d{2}-\d{2}$/.test(from)
    ? `${from}T00:00:00.000Z`
    : undefined;
  const validTo = /^\d{4}-\d{2}-\d{2}$/.test(to)
    ? `${to}T23:59:59.999Z`
    : undefined;
  const query = useControlCenterAuditLogs({
    page,
    limit: 20,
    ...(action.trim() ? { action: action.trim() } : {}),
    ...(entity.trim() ? { entity: entity.trim() } : {}),
    ...(validFrom ? { from: validFrom } : {}),
    ...(validTo ? { to: validTo } : {}),
  });
  const logs = query.data?.data ?? [];
  const meta = query.data?.meta;

  return (
    <ControlCenterPage title="Audit logs" subtitle="Review administrative activity" query={query}>
      <Input label="Filter by action" value={action} onChangeText={(value) => { setAction(value); setPage(1); }} placeholder="e.g. school_locked" autoCapitalize="none" />
      <Input label="Filter by entity" value={entity} onChangeText={(value) => { setEntity(value); setPage(1); }} placeholder="e.g. schools or users" autoCapitalize="none" />
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Input label="From (YYYY-MM-DD)" value={from} onChangeText={(value) => { setFrom(value); setPage(1); }} placeholder="2027-01-01" maxLength={10} />
        </View>
        <View className="flex-1">
          <Input label="To (YYYY-MM-DD)" value={to} onChangeText={(value) => { setTo(value); setPage(1); }} placeholder="2027-01-31" maxLength={10} />
        </View>
      </View>
      {(from && !validFrom) || (to && !validTo) ? (
        <Text className="mb-3 text-xs text-warning-soft-foreground">Dates must use YYYY-MM-DD. Invalid date filters are not sent.</Text>
      ) : null}
      {query.isError && query.data ? (
        <Text className="mb-3 text-xs text-warning-soft-foreground">{apiErrorMessage(query.error, "Audit logs could not be refreshed.")}</Text>
      ) : null}
      {logs.length ? logs.map((log) => (
        <Card key={log.id} className="mb-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="font-semibold capitalize text-foreground">{log.action.replace(/_/g, " ")}</Text>
              <Text className="mt-1 text-xs text-muted-foreground">{log.entity}{log.entityId ? ` · ${log.entityId}` : ""}</Text>
            </View>
            <Text className="text-right text-[11px] text-muted-foreground">{formatTimestamp(log.createdAt)}</Text>
          </View>
          <View className="mt-3 border-t border-border pt-3">
            <Text className="text-xs text-muted-foreground">{log.user?.fullName ?? "System"} · {log.user?.email ?? "No actor details"}</Text>
            {log.school ? <Text className="mt-1 text-xs text-muted-foreground">{log.school.name}</Text> : null}
            {log.metadata && Object.keys(log.metadata).length ? (
              <Text selectable className="mt-2 text-xs leading-5 text-muted-foreground">{JSON.stringify(log.metadata)}</Text>
            ) : null}
          </View>
        </Card>
      )) : (
        <Card>
          <Text className="font-semibold text-foreground">No audit entries found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">Try a wider date range or remove a filter.</Text>
        </Card>
      )}
      {meta && meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onPress={() => setPage((value) => value - 1)}>Previous</Button>
          <Text className="text-sm text-muted-foreground">Page {meta.page} of {meta.totalPages}</Text>
          <Button variant="secondary" disabled={page >= meta.totalPages} onPress={() => setPage((value) => value + 1)}>Next</Button>
        </View>
      ) : null}
    </ControlCenterPage>
  );
}
