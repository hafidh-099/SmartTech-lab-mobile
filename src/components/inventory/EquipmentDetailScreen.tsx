import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { InventoryError } from "@/components/inventory/InventoryComponents";
import {
  EquipmentAdjustModal,
  EquipmentServiceModal,
} from "@/components/inventory/EquipmentActionModals";
import {
  QuantityDisplay,
  ServiceDueBadge,
  StatusBadge,
} from "@/components/inventory/InventoryPrimitives";
import { InventoryPageHeader } from "@/components/InventoryPageHeader";
import { useEquipment } from "@/hooks/inventory";
import {
  formatDateInEAT,
  formatTimestampInEAT,
} from "@/lib/inventory-dates";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

export function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isTechnician = useAuthStore((state) => state.user?.role === "technician");
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const query = useEquipment(id ?? "");
  const equipment = query.data;

  if (query.isLoading) {
    return <Screen><ActivityIndicator color={colors.primaryLight} /></Screen>;
  }
  if (query.isError || !equipment) {
    return (
      <Screen scroll>
        <InventoryPageHeader title="Equipment details" />
        <InventoryError
          error={query.error ?? new Error("Equipment not found")}
          onRetry={() => void query.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <InventoryPageHeader title={equipment.name} />
      <Card className="mb-4">
        <Text className="mb-1 text-xs font-semibold uppercase tracking-wider text-link">
          Equipment overview
        </Text>
        <View className="mb-4 flex-row flex-wrap gap-2">
          <StatusBadge status={equipment.status} />
          <ServiceDueBadge date={equipment.nextServiceDate} />
        </View>
        <View className="gap-4">
          <QuantityDisplay value={equipment.currentQuantity} unit={equipment.unit} label="Current quantity" />
          <QuantityDisplay value={equipment.minThreshold} unit={equipment.unit} label="Minimum threshold" />
          <Info label="Category" value={equipment.category ?? "—"} />
          <Info label="Serial number" value={equipment.serialNumber ?? "—"} />
          <Info label="Last service" value={equipment.lastServiceDate ? formatDateInEAT(equipment.lastServiceDate) : "Never"} />
          <Info label="Next service" value={equipment.nextServiceDate ? formatDateInEAT(equipment.nextServiceDate) : "Not scheduled"} />
          <Info
            label="Created / updated"
            value={`${formatTimestampInEAT(equipment.createdAt)} · ${formatTimestampInEAT(equipment.updatedAt)}`}
          />
        </View>
        {isTechnician ? (
          <View className="mt-5 gap-2 border-t border-border pt-4">
            <Button
              variant="secondary"
              onPress={() => router.push(`/(app)/inventory/equipment/${equipment.id}/edit` as never)}
            >
              Edit details
            </Button>
            <Button onPress={() => setAdjustOpen(true)}>Adjust quantity</Button>
            <Button
              variant="secondary"
              onPress={() => setServiceOpen(true)}
              disabled={equipment.status === "retired"}
            >
              Record service
            </Button>
          </View>
        ) : null}
      </Card>

      <Card className="mb-4">
        <Text className="mb-3 text-lg font-bold text-foreground">Recent service history</Text>
        {(equipment.serviceLogs ?? []).length === 0 ? (
          <Text className="text-sm text-muted-foreground">No service activity recorded.</Text>
        ) : (
          equipment.serviceLogs?.map((log) => (
            <View key={log.id} className="border-t border-border py-3">
              <Text className="font-medium text-foreground">Service recorded</Text>
              {log.reason && log.reason !== "service" ? (
                <Text className="mt-1 text-sm text-muted-foreground">{log.reason}</Text>
              ) : null}
              <Text className="mt-1 text-xs text-muted-foreground">
                {formatTimestampInEAT(log.createdAt)}{log.user?.fullName ? ` · ${log.user.fullName}` : ""}
              </Text>
            </View>
          ))
        )}
      </Card>

      <EquipmentAdjustModal
        equipment={equipment}
        visible={adjustOpen}
        onClose={() => setAdjustOpen(false)}
      />
      <EquipmentServiceModal
        equipment={equipment}
        visible={serviceOpen}
        onClose={() => setServiceOpen(false)}
      />
    </Screen>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <Text className="mb-1 text-xs text-muted-foreground">{label}</Text>
      <Text className="font-medium text-foreground">{value}</Text>
    </View>
  );
}
