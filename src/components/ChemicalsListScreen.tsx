import { useMemo, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  Switch,
  Text,
  View,
} from "react-native";
import type { Chemical, ChemicalStatus } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import {
  ConfirmInventoryAction,
  FilterChips,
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
import { useDeactivateChemical, useChemicals } from "@/hooks/inventory";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useAuthStore } from "@/store/auth.store";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";

const statuses: Array<ChemicalStatus | "all"> = [
  "all",
  "safe",
  "low",
  "critical",
  "expired",
];

export function ChemicalsListScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const isTechnician = role === "technician";
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ChemicalStatus | "all">("all");
  const [includeInactive, setIncludeInactive] = useState(false);
  const [selected, setSelected] = useState<Chemical | null>(null);
  const [restockItem, setRestockItem] = useState<Chemical | null>(null);
  const [deactivateItem, setDeactivateItem] = useState<Chemical | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());
  const query = useChemicals({
    page: 1,
    limit: 100,
    includeInactive,
    status,
  });
  const deactivate = useDeactivateChemical();

  const chemicals = useMemo(() => {
    const normalized = debouncedSearch.toLowerCase();
    return (query.data?.data ?? []).filter((chemical) => {
      const matchesSearch =
        !normalized ||
        chemical.name.toLowerCase().includes(normalized) ||
        (chemical.formula ?? "").toLowerCase().includes(normalized);
      return (
        matchesSearch &&
        (status === "all" || chemical.status === status) &&
        (includeInactive || chemical.isActive)
      );
    });
  }, [debouncedSearch, includeInactive, query.data?.data, status]);

  function openChemical(chemical: Chemical) {
    router.push(`/(app)/inventory/chemicals/${chemical.id}` as never);
  }

  function chooseAction(action: "edit" | "restock" | "deactivate") {
    if (!selected) return;
    const item = selected;
    setSelected(null);
    if (action === "edit") {
      router.push(`/(app)/inventory/chemicals/${item.id}/edit` as never);
    } else if (action === "restock") {
      setRestockItem(item);
    } else {
      setDeactivateItem(item);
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
      <InventoryPageHeader title="Chemicals" />
      <Text className="mb-4 text-sm text-muted-foreground">
        Chemical stock, expiry dates, and inventory activity.
      </Text>
      {isTechnician ? (
        <Button
          className="mb-4"
          onPress={() => router.push("/(app)/inventory/chemicals/new" as never)}
        >
          + Add chemical
        </Button>
      ) : null}
      <Input
        label="Search chemicals"
        value={search}
        onChangeText={setSearch}
        placeholder="Name or formula"
        autoCapitalize="none"
        returnKeyType="search"
      />
      <Text className="mb-2 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips
        accessibilityLabel="Chemical status filters"
        options={statuses.map((value) => ({
          value,
          label: value === "all" ? "All" : value[0].toUpperCase() + value.slice(1),
        }))}
        selected={status}
        onChange={setStatus}
      />
      <View className="mb-4 flex-row items-center justify-between rounded-xl bg-surface px-4 py-3">
        <Text className="text-sm text-foreground">Include inactive</Text>
        <Switch
          value={includeInactive}
          onValueChange={setIncludeInactive}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>

      {query.isLoading ? (
        <ActivityIndicator className="mt-8" color={colors.primaryLight} />
      ) : query.isError ? (
        <InventoryError error={query.error} onRetry={() => void query.refetch()} />
      ) : chemicals.length === 0 ? (
        <Card>
          <Text className="font-semibold text-foreground">No chemicals found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            Adjust your search or filters, or add a chemical to this inventory.
          </Text>
        </Card>
      ) : (
        chemicals.map((chemical) => (
          <Pressable
            key={chemical.id}
            accessibilityRole="button"
            onPress={() => openChemical(chemical)}
            className="mb-3"
          >
            <Card>
              <View className="flex-row items-start">
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">{chemical.name}</Text>
                  {chemical.formula ? (
                    <Text className="mt-1 font-mono text-sm text-muted-foreground">{chemical.formula}</Text>
                  ) : null}
                </View>
                {isTechnician && chemical.isActive ? (
                  <Pressable
                    accessibilityLabel={`Actions for ${chemical.name}`}
                    onPress={(event) => {
                      event.stopPropagation();
                      setSelected(chemical);
                    }}
                    className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-surface-2"
                  >
                    <Ionicons name="ellipsis-vertical" size={20} color={colors.text} />
                  </Pressable>
                ) : null}
              </View>
              <View className="mt-3 flex-row flex-wrap items-center gap-2">
                <QuantityDisplay value={chemical.currentQuantity} unit={chemical.unit} />
                <Text className="text-xs text-muted-foreground">
                  min {Number(chemical.minThreshold).toLocaleString()} {chemical.unit}
                </Text>
              </View>
              <View className="mt-3 flex-row flex-wrap items-center gap-2">
                <StatusBadge status={chemical.status} />
                <StatusBadge status={chemical.isActive ? "active" : "inactive"} />
                <ExpiryBadge expiryDate={chemical.expiryDate} />
              </View>
              <Text className="mt-3 text-xs text-muted-foreground">
                Expiry: {chemical.expiryDate ? chemical.expiryDate.slice(0, 10) : "Not set"}
              </Text>
            </Card>
          </Pressable>
        ))
      )}

      <ModalActionMenu
        chemical={selected}
        onClose={() => setSelected(null)}
        onAction={chooseAction}
      />
      <ChemicalRestockModal
        chemical={restockItem}
        visible={restockItem !== null}
        onClose={() => setRestockItem(null)}
      />
      <ConfirmInventoryAction
        visible={deactivateItem !== null}
        title="Deactivate chemical?"
        message={`${deactivateItem?.name ?? "This chemical"} will no longer appear in the active inventory.`}
        confirmLabel="Deactivate"
        pending={deactivate.isPending}
        error={deactivate.isError ? getApiErrorMessage(deactivate.error) : undefined}
        onCancel={() => {
          setDeactivateItem(null);
          deactivate.reset();
        }}
        onConfirm={() => {
          if (!deactivateItem) return;
          deactivate.mutate(deactivateItem.id, {
            onSuccess: () => {
              setDeactivateItem(null);
              deactivate.reset();
              showToast("Chemical deactivated.");
            },
            onError: (error) =>
              showInventoryErrorToast(error, "Could not deactivate chemical."),
          });
        }}
      />
    </Screen>
  );
}

function ModalActionMenu({
  chemical,
  onClose,
  onAction,
}: {
  chemical: Chemical | null;
  onClose: () => void;
  onAction: (action: "edit" | "restock" | "deactivate") => void;
}) {
  return (
    <Modal transparent animationType="fade" visible={chemical !== null} onRequestClose={onClose}>
      <Pressable className="flex-1 justify-end bg-overlay p-3" onPress={onClose}>
        <Card className="rounded-3xl p-5">
          <Text className="mb-3 text-lg font-bold text-foreground">{chemical?.name}</Text>
          <Button className="mb-2" onPress={() => onAction("edit")} variant="secondary">Edit</Button>
          <Button className="mb-2" onPress={() => onAction("restock")} variant="secondary">Restock</Button>
          <Button onPress={() => onAction("deactivate")} variant="danger">Deactivate</Button>
        </Card>
      </Pressable>
    </Modal>
  );
}
