import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Redirect, router } from "expo-router";
import { ActivityIndicator, Text } from "react-native";
import { z } from "zod";
import type { EquipmentStatus } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import {
  DatePickerField,
  getApiErrorMessage,
  SelectField,
  showInventoryErrorToast,
} from "@/components/inventory/InventoryComponents";
import { InventoryPageHeader } from "@/components/InventoryPageHeader";
import { useCreateEquipment, useEquipment, useUpdateEquipment } from "@/hooks/inventory";
import { useAuthStore } from "@/store/auth.store";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import { isValidDateKey, isValidInventoryNumber } from "@/lib/inventory-validation";
import { dateKeyInEAT } from "@/lib/inventory-dates";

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
}).superRefine((values, context) => {
  if (
    values.lastServiceDate &&
    values.nextServiceDate &&
    values.nextServiceDate < values.lastServiceDate
  ) {
    context.addIssue({
      code: "custom",
      path: ["nextServiceDate"],
      message: "Next service date must be on or after the last service date.",
    });
  }
});
type EquipmentFormValues = z.infer<typeof schema>;

export function EquipmentFormScreen({ id }: { id?: string }) {
  const role = useAuthStore((state) => state.user?.role);
  const query = useEquipment(id ?? "");
  const create = useCreateEquipment();
  const update = useUpdateEquipment();
  const mutation = id ? update : create;
  const {
    control,
    handleSubmit,
    reset,
    watch,
  } = useForm<EquipmentFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      serialNumber: "",
      category: "Glassware",
      currentQuantity: "0",
      minThreshold: "0",
      unit: "pcs",
      lastServiceDate: null,
      nextServiceDate: null,
      status: "safe",
    },
  });
  const lastServiceDate = watch("lastServiceDate");

  useEffect(() => {
    if (!query.data || !id) return;
    reset({
      name: query.data.name,
      serialNumber: query.data.serialNumber ?? "",
      category: categories.includes(query.data.category as (typeof categories)[number])
        ? (query.data.category as (typeof categories)[number])
        : "Other",
      currentQuantity: String(query.data.currentQuantity),
      minThreshold: String(query.data.minThreshold),
      unit: units.includes(query.data.unit as (typeof units)[number])
        ? (query.data.unit as (typeof units)[number])
        : "pcs",
      lastServiceDate: query.data.lastServiceDate?.slice(0, 10) ?? null,
      nextServiceDate: query.data.nextServiceDate?.slice(0, 10) ?? null,
      status: query.data.status,
    });
  }, [id, query.data, reset]);

  if (role !== "technician") {
    return (
      <Redirect
        href={
          (id
            ? `/(app)/inventory/equipment/${id}`
            : "/(app)/inventory/equipment") as never
        }
      />
    );
  }
  if (id && query.isLoading) {
    return <Screen><ActivityIndicator color={colors.primaryLight} /></Screen>;
  }
  if (id && (query.isError || !query.data)) {
    return (
      <Screen scroll>
        <InventoryPageHeader title="Edit equipment" />
        <Card>
          <Text className="mb-3 text-destructive-soft-foreground">{getApiErrorMessage(query.error)}</Text>
          <Button variant="secondary" onPress={() => void query.refetch()}>Retry</Button>
        </Card>
      </Screen>
    );
  }

  function onSubmit(values: EquipmentFormValues) {
    const details = {
      name: values.name,
      serialNumber: values.serialNumber || null,
      category: values.category,
      minThreshold: Number(values.minThreshold),
      unit: values.unit,
      lastServiceDate: values.lastServiceDate,
      nextServiceDate: values.nextServiceDate,
      status: values.status,
    };
    if (id) {
      update.mutate(
        { id, payload: details },
        {
          onSuccess: () => {
            showToast("Equipment details updated.");
            router.replace(`/(app)/inventory/equipment/${id}` as never);
          },
          onError: (error) =>
            showInventoryErrorToast(error, "Could not update equipment."),
        },
      );
      return;
    }
    create.mutate(
      {
        name: details.name,
        serialNumber: details.serialNumber,
        category: details.category,
        minThreshold: details.minThreshold,
        unit: details.unit,
        lastServiceDate: details.lastServiceDate,
        nextServiceDate: details.nextServiceDate,
        currentQuantity: Number(values.currentQuantity),
      },
      {
        onSuccess: () => {
          showToast("Equipment created.");
          router.replace("/(app)/inventory/equipment" as never);
        },
        onError: (error) =>
          showInventoryErrorToast(error, "Could not create equipment."),
      },
    );
  }

  return (
    <Screen scroll keyboard>
      <InventoryPageHeader title={id ? "Edit equipment" : "Add equipment"} />
      {!id ? (
        <Text className="mb-4 text-sm text-muted-foreground">
          Add apparatus, glassware, or machines. Chemicals are tracked separately.
        </Text>
      ) : query.data ? (
        <Text className="mb-4 text-sm text-muted-foreground">
          Current quantity: {Number(query.data.currentQuantity).toLocaleString()} {query.data.unit}.
          Use Adjust Quantity to change stock.
        </Text>
      ) : null}
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Input
            label="Name"
            value={field.value}
            onChangeText={field.onChange}
            maxLength={150}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="serialNumber"
        render={({ field, fieldState }) => (
          <Input
            label="Serial number (optional)"
            value={field.value}
            onChangeText={field.onChange}
            maxLength={100}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="category"
        render={({ field }) => (
          <SelectField
            label="Category"
            value={field.value}
            options={categories}
            onChange={field.onChange}
          />
        )}
      />
      {!id ? (
        <Controller
          control={control}
          name="currentQuantity"
          render={({ field, fieldState }) => (
            <Input
              label={`Current quantity (${watch("unit")})`}
              value={field.value}
              onChangeText={field.onChange}
              keyboardType="decimal-pad"
              inputMode="decimal"
              error={fieldState.error?.message}
            />
          )}
        />
      ) : null}
      <Controller
        control={control}
        name="unit"
        render={({ field }) => (
          <SelectField
            label="Unit"
            value={field.value}
            options={units}
            onChange={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="minThreshold"
        render={({ field, fieldState }) => (
          <Input
            label={`Minimum threshold (${watch("unit")})`}
            value={field.value}
            onChangeText={field.onChange}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="lastServiceDate"
        render={({ field, fieldState }) => (
          <DatePickerField
            label="Last service date"
            value={field.value}
            onChange={field.onChange}
            maximumDate={dateKeyInEAT()}
            error={fieldState.error?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="nextServiceDate"
        render={({ field, fieldState }) => (
          <DatePickerField
            label="Next service date"
            value={field.value}
            onChange={field.onChange}
            minimumDate={lastServiceDate ?? undefined}
            error={fieldState.error?.message}
          />
        )}
      />
      {id ? (
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <SelectField
              label="Status"
              value={field.value}
              options={equipmentStatuses}
              onChange={field.onChange}
            />
          )}
        />
      ) : null}
      {mutation.isError ? (
        <Text className="mb-3 text-sm text-destructive-soft-foreground">{getApiErrorMessage(mutation.error)}</Text>
      ) : null}
      <Button onPress={handleSubmit(onSubmit)} loading={mutation.isPending}>
        {id ? "Save changes" : "Add equipment"}
      </Button>
    </Screen>
  );
}
