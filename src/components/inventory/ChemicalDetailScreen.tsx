import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import {
  ConfirmInventoryAction,
  getApiErrorMessage,
  InventoryError,
  showInventoryErrorToast,
} from "@/components/inventory/InventoryComponents";
import { ChemicalRestockModal } from "@/components/inventory/ChemicalRestockModal";
import {
  ExpiryBadge,
  QuantityDisplay,
  StatusBadge,
} from "@/components/inventory/InventoryPrimitives";
import { InventoryPageHeader } from "@/components/InventoryPageHeader";
import { useDeactivateChemical, useChemical } from "@/hooks/inventory";
import { formatDate, formatTimestamp } from "@/lib/inventory-dates";
import { useAuthStore } from "@/store/auth.store";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";

export function ChemicalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isTechnician = useAuthStore((state) => state.user?.role === "technician");
  const [restockOpen, setRestockOpen] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);
  const query = useChemical(id ?? "");
  const deactivate = useDeactivateChemical();
  const chemical = query.data;

  if (query.isLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primaryLight} />
      </Screen>
    );
  }
  if (query.isError || !chemical) {
    return (
      <Screen scroll>
        <InventoryPageHeader title="Chemical details" />
        <InventoryError
          error={query.error ?? new Error("Chemical not found")}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <InventoryPageHeader title={chemical.name} />
      <Card className="mb-4">
        <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-link">
          Stock overview
        </Text>
        {chemical.formula ? (
          <Text className="mb-4 font-mono text-lg text-muted-foreground">{chemical.formula}</Text>
        ) : null}
        <View className="mb-4 flex-row flex-wrap gap-2">
          <StatusBadge status={chemical.status} />
          <StatusBadge status={chemical.isActive ? "active" : "inactive"} />
          <ExpiryBadge expiryDate={chemical.expiryDate} />
        </View>
        <View className="gap-4">
          <QuantityDisplay value={chemical.currentQuantity} unit={chemical.unit} label="Current quantity" />
          <QuantityDisplay value={chemical.minThreshold} unit={chemical.unit} label="Minimum threshold" />
          <View>
            <Text className="mb-1 text-xs text-muted-foreground">Expiry date</Text>
            <Text className="font-medium text-foreground">{formatDate(chemical.expiryDate)}</Text>
          </View>
          <View>
            <Text className="mb-1 text-xs text-muted-foreground">Created / updated</Text>
            <Text className="text-sm text-muted-foreground">
              {formatTimestamp(chemical.createdAt)} · {formatTimestamp(chemical.updatedAt)}
            </Text>
          </View>
        </View>
        {isTechnician && chemical.isActive ? (
          <View className="mt-5 gap-2 border-t border-border pt-4">
            <Button
              variant="secondary"
              onPress={() => router.push(`/(app)/inventory/chemicals/${chemical.id}/edit` as never)}
            >
              Edit details
            </Button>
            <Button onPress={() => setRestockOpen(true)}>Restock</Button>
            <Button variant="danger" onPress={() => setDeactivateOpen(true)}>
              Deactivate
            </Button>
          </View>
        ) : null}
      </Card>

      <Card className="mb-4">
        <Text className="mb-3 text-lg font-bold text-foreground">Inventory history</Text>
        {(chemical.inventoryLogs ?? []).length === 0 ? (
          <Text className="text-sm text-muted-foreground">No stock activity recorded.</Text>
        ) : (
          chemical.inventoryLogs?.map((log) => (
            <View key={log.id} className="border-t border-border py-3">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="font-medium capitalize text-foreground">
                    {log.action.replaceAll("_", " ").toLowerCase()}
                  </Text>
                  {log.reason ? <Text className="mt-1 text-xs text-muted-foreground">{log.reason}</Text> : null}
                </View>
                <Text className="font-semibold text-link">
                  {Number(log.quantity).toLocaleString()} {chemical.unit}
                </Text>
              </View>
              <Text className="mt-1 text-xs text-muted-foreground">
                {formatTimestamp(log.createdAt)}{log.user?.fullName ? ` · ${log.user.fullName}` : ""}
              </Text>
            </View>
          ))
        )}
      </Card>

      <ChemicalRestockModal
        chemical={chemical}
        visible={restockOpen}
        onClose={() => setRestockOpen(false)}
      />
      <ConfirmInventoryAction
        visible={deactivateOpen}
        title="Deactivate chemical?"
        message={`${chemical.name} will no longer appear in the active chemical inventory.`}
        confirmLabel="Deactivate"
        pending={deactivate.isPending}
        error={deactivate.isError ? getApiErrorMessage(deactivate.error) : undefined}
        onCancel={() => {
          setDeactivateOpen(false);
          deactivate.reset();
        }}
        onConfirm={() =>
          deactivate.mutate(chemical.id, {
            onSuccess: () => {
              setDeactivateOpen(false);
              deactivate.reset();
              showToast("Chemical deactivated.");
              router.back();
            },
            onError: (error) =>
              showInventoryErrorToast(error, "Could not deactivate chemical."),
          })
        }
      />
    </Screen>
  );
}
