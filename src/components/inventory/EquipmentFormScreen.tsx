import { useEffect, useState } from "react";
import { Redirect, router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { z } from "zod";
import type { EquipmentStatus } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { ChoiceField, DateField, FilterChip, getApiErrorMessage } from "@/components/inventory/InventoryComponents";
import { InventoryPageHeader } from "@/components/InventoryPageHeader";
import { useCreateEquipment, useEquipment, useUpdateEquipment } from "@/hooks/inventory";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import { isValidDateKey, isValidInventoryNumber } from "@/lib/inventory-validation";

const categories = ["Glassware", "Heating Apparatus", "Measuring Instrument", "Other"] as const;
const units = ["pcs", "set", "box", "pair"] as const;
const equipmentStatuses: EquipmentStatus[] = [
  "safe",
  "low",
  "critical",
  "operational",
  "maintenance",
  "broken",
  "retired",
];
const nonNegativeNumber = (label: string) =>
  z.string().trim().min(1, `${label} is required`).refine(
    (value) => isValidInventoryNumber(value),
    `${label} must be zero or greater`,
  );
const optionalDate = z.string().nullable().refine(
  (value) => value === null || isValidDateKey(value),
  "Enter a valid date",
);
const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  serialNumber: z.string().trim().max(100, "Serial number is too long"),
  category: z.enum(categories),
  currentQuantity: nonNegativeNumber("Current quantity"),
  minThreshold: nonNegativeNumber("Minimum threshold"),
  unit: z.enum(units),
  lastServiceDate: optionalDate,
  nextServiceDate: optionalDate,
  status: z.enum(equipmentStatuses),
});

export function EquipmentFormScreen({ id }: { id?: string }) {
  const role = useAuthStore((state) => state.user?.role);
  const query = useEquipment(id ?? "");
  const create = useCreateEquipment();
  const update = useUpdateEquipment();
  const mutation = id ? update : create;
  const [name, setName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("Glassware");
  const [currentQuantity, setCurrentQuantity] = useState("0");
  const [minThreshold, setMinThreshold] = useState("0");
  const [unit, setUnit] = useState<(typeof units)[number]>("pcs");
  const [lastServiceDate, setLastServiceDate] = useState<string | null>(null);
  const [nextServiceDate, setNextServiceDate] = useState<string | null>(null);
  const [status, setStatus] = useState<EquipmentStatus>("safe");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!query.data || !id) return;
    setName(query.data.name);
    setSerialNumber(query.data.serialNumber ?? "");
    setCategory(categories.includes(query.data.category as (typeof categories)[number])
      ? (query.data.category as (typeof categories)[number])
      : "Other");
    setCurrentQuantity(String(query.data.currentQuantity));
    setMinThreshold(String(query.data.minThreshold));
    setUnit(units.includes(query.data.unit as (typeof units)[number])
      ? (query.data.unit as (typeof units)[number])
      : "pcs");
    setLastServiceDate(query.data.lastServiceDate?.slice(0, 10) ?? null);
    setNextServiceDate(query.data.nextServiceDate?.slice(0, 10) ?? null);
    setStatus(query.data.status);
  }, [id, query.data]);

  if (role !== "technician") {
    return <Redirect href={"/(app)/inventory/equipment" as never} />;
  }
  if (id && query.isLoading) {
    return <Screen><ActivityIndicator color={colors.primaryLight} /></Screen>;
  }
  if (id && (query.isError || !query.data)) {
    return (
      <Screen scroll>
        <InventoryPageHeader title="Edit equipment" />
        <Card>
          <Text className="mb-3 text-red-300">{getApiErrorMessage(query.error)}</Text>
          <Button variant="secondary" onPress={() => void query.refetch()}>Retry</Button>
        </Card>
      </Screen>
    );
  }

  function submit() {
    const parsed = schema.safeParse({
      name,
      serialNumber,
      category,
      currentQuantity,
      minThreshold,
      unit,
      lastServiceDate,
      nextServiceDate,
      status,
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({});
    const values = parsed.data;
    const payload = {
      name: values.name,
      serialNumber: values.serialNumber || null,
      category: values.category,
      currentQuantity: Number(values.currentQuantity),
      minThreshold: Number(values.minThreshold),
      unit: values.unit,
      lastServiceDate: values.lastServiceDate,
      nextServiceDate: values.nextServiceDate,
    };
    if (id) {
      update.mutate(
        { id, payload: { ...payload, status: values.status } },
        { onSuccess: () => router.replace(`/(app)/inventory/equipment/${id}` as never) },
      );
      return;
    }
    create.mutate(payload, {
      onSuccess: () => router.replace("/(app)/inventory/equipment" as never),
    });
  }

  return (
    <Screen scroll keyboard>
      <InventoryPageHeader title={id ? "Edit equipment" : "Add equipment"} />
      <Input label="Name" value={name} onChangeText={setName} maxLength={150} error={errors.name} />
      <Input
        label="Serial number (optional)"
        value={serialNumber}
        onChangeText={setSerialNumber}
        maxLength={100}
        error={errors.serialNumber}
      />
      <ChoiceField label="Category" value={category} options={categories} onChange={setCategory} />
      <Input
        label="Current quantity"
        value={currentQuantity}
        onChangeText={setCurrentQuantity}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={errors.currentQuantity}
      />
      <Input
        label="Minimum threshold"
        value={minThreshold}
        onChangeText={setMinThreshold}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={errors.minThreshold}
      />
      <ChoiceField label="Unit" value={unit} options={units} onChange={setUnit} />
      <DateField
        label="Last service date"
        value={lastServiceDate}
        onChange={setLastServiceDate}
        error={errors.lastServiceDate}
      />
      <DateField
        label="Next service date"
        value={nextServiceDate}
        onChange={setNextServiceDate}
        minimumDate={lastServiceDate ?? undefined}
        error={errors.nextServiceDate}
      />
      {id ? (
        <>
          <Text className="mb-2 text-sm font-medium text-slate-300">Status</Text>
          <View className="mb-3 flex-row flex-wrap">
            {equipmentStatuses.map((value) => (
              <FilterChip
                key={value}
                label={value[0].toUpperCase() + value.slice(1)}
                selected={status === value}
                onPress={() => setStatus(value)}
              />
            ))}
          </View>
        </>
      ) : null}
      {mutation.isError ? (
        <Text className="mb-3 text-sm text-red-300">{getApiErrorMessage(mutation.error)}</Text>
      ) : null}
      <Button onPress={submit} loading={mutation.isPending}>
        {id ? "Save changes" : "Add equipment"}
      </Button>
    </Screen>
  );
}
