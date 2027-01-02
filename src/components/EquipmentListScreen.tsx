import { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import type { Equipment, EquipmentStatus } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import {
  FilterChips,
  InventoryError,
} from "@/components/inventory/InventoryComponents";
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
import { useEquipmentList } from "@/hooks/inventory";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { formatDateInEAT } from "@/lib/inventory-dates";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";

const equipmentStatuses: Array<EquipmentStatus | "all"> = [
  "all",
  "safe",
  "low",
  "critical",
  "operational",
  "maintenance",
  "broken",
  "retired",
];

export function EquipmentListScreen() {
  const isTechnician = useAuthStore((state) => state.user?.role === "technician");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<EquipmentStatus | "all">("all");
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [adjustItem, setAdjustItem] = useState<Equipment | null>(null);
  const [serviceItem, setServiceItem] = useState<Equipment | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const query = useEquipmentList({
    page: 1,
    limit: 100,
    search: debouncedSearch,
    status,
  });

  function chooseAction(action: "edit" | "adjust" | "service") {
    if (!selected) return;
    const equipment = selected;
    setSelected(null);
    if (action === "edit") {
      router.push(`/(app)/inventory/equipment/${equipment.id}/edit` as never);
    } else if (action === "adjust") {
      setAdjustItem(equipment);
    } else {
      setServiceItem(equipment);
    }
  }

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primaryLight}
          colors={[colors.primaryLight]}
        />
      }
    >
      <InventoryPageHeader title="Equipment" />
      <Text className="mb-4 text-sm text-muted-foreground">
        Apparatus, stock levels, and service schedule.
      </Text>
      {isTechnician ? (
        <Button
          className="mb-4"
          onPress={() => router.push("/(app)/inventory/equipment/new" as never)}
        >
          + Add equipment
        </Button>
      ) : null}
      <Input
        label="Search equipment"
        value={search}
        onChangeText={setSearch}
        placeholder="Name"
        returnKeyType="search"
      />
      <Text className="mb-2 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips
        accessibilityLabel="Equipment status filters"
        options={equipmentStatuses.map((value) => ({
          value,
          label: value === "all" ? "All" : value[0].toUpperCase() + value.slice(1),
        }))}
        selected={status}
        onChange={setStatus}
      />

      {query.isLoading ? (
        <ActivityIndicator className="mt-8" color={colors.primaryLight} />
      ) : query.isError ? (
        <InventoryError error={query.error} onRetry={() => void query.refetch()} />
      ) : (query.data?.data.length ?? 0) === 0 ? (
        <Card>
          <Text className="font-semibold text-foreground">No equipment found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Adjust your search or filters, or add equipment to this inventory.
          </Text>
        </Card>
      ) : (
        query.data?.data.map((equipment) => (
          <Pressable
            key={equipment.id}
            accessibilityRole="button"
            className="mb-3"
            onPress={() => router.push(`/(app)/inventory/equipment/${equipment.id}` as never)}
          >
            <Card>
              <View className="flex-row items-start">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">{equipment.name}</Text>
                  {equipment.category ? (
                    <Text className="mt-1 text-sm text-muted-foreground">{equipment.category}</Text>
                  ) : null}
                  {equipment.serialNumber ? (
                    <Text className="mt-1 text-xs text-muted-foreground">Serial {equipment.serialNumber}</Text>
                  ) : null}
                </View>
                {isTechnician ? (
                  <Pressable
                    accessibilityLabel={`Actions for ${equipment.name}`}
                    onPress={(event) => {
                      event.stopPropagation();
                      setSelected(equipment);
                    }}
                    className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-surface-2"
                  >
                    <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
                  </Pressable>
                ) : null}
              </View>
              <View className="mt-3 flex-row flex-wrap items-center gap-2">
                <QuantityDisplay value={equipment.currentQuantity} unit={equipment.unit} />
                <Text className="text-xs text-muted-foreground">
                  min {Number(equipment.minThreshold).toLocaleString()} {equipment.unit}
                </Text>
              </View>
              <View className="mt-3 flex-row flex-wrap items-center gap-2">
                <StatusBadge status={equipment.status} />
                <ServiceDueBadge date={equipment.nextServiceDate} />
              </View>
              <Text className="mt-3 text-xs text-muted-foreground">
                Next service: {equipment.nextServiceDate ? formatDateInEAT(equipment.nextServiceDate) : "Not scheduled"}
              </Text>
            </Card>
          </Pressable>
        ))
      )}

      <EquipmentActionMenu
        equipment={selected}
        onClose={() => setSelected(null)}
        onAction={chooseAction}
      />
      <EquipmentAdjustModal
        equipment={adjustItem}
        visible={adjustItem !== null}
        onClose={() => setAdjustItem(null)}
      />
      <EquipmentServiceModal
        equipment={serviceItem}
        visible={serviceItem !== null}
        onClose={() => setServiceItem(null)}
      />
    </Screen>
  );
}

function EquipmentActionMenu({
  equipment,
  onClose,
  onAction,
}: {
  equipment: Equipment | null;
  onClose: () => void;
  onAction: (action: "edit" | "adjust" | "service") => void;
}) {
  return (
    <Modal transparent animationType="fade" visible={equipment !== null} onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-overlay p-3" onPress={onClose}>
        <Card className="rounded-3xl p-5">
          <Text className="mb-3 text-lg font-bold text-foreground">{equipment?.name}</Text>
          <Button className="mb-2" onPress={() => onAction("edit")} variant="secondary">Edit</Button>
          <Button className="mb-2" onPress={() => onAction("adjust")} variant="secondary">Adjust quantity</Button>
          <Button
            onPress={() => onAction("service")}
            variant="secondary"
            disabled={equipment?.status === "retired"}
          >
            Record service
          </Button>
        </Card>
      </Pressable>
    </Modal>
  );
}
