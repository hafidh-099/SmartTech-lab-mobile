import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { router, Redirect } from "expo-router";
import { ActivityIndicator, Text } from "react-native";
import { z } from "zod";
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
import { useChemical, useCreateChemical, useUpdateChemical } from "@/hooks/inventory";
import { useAuthStore } from "@/store/auth.store";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";
import { isValidDateKey, isValidInventoryNumber } from "@/lib/inventory-validation";
import { dateKeyInEAT } from "@/lib/inventory-dates";

const units = ["g", "mL", "L", "mol"] as const;
const numberField = (label: string, minimum: number) =>
  z.string().trim().min(1, `${label} is required`).refine(
    (value) => isValidInventoryNumber(value, minimum),
    `${label} must be ${minimum === 0 ? "zero or greater" : "greater than zero"}`,
  );
const dateField = z.string().nullable().refine(
  (value) => value === null || isValidDateKey(value),
  "Enter a valid date",
);

const detailsSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  formula: z.string().trim().max(50, "Formula must not exceed 50 characters"),
  unit: z.enum(units),
  currentQuantity: numberField("Current quantity", 0),
  minThreshold: numberField("Minimum threshold", 0),
  expiryDate: dateField,
});
const createSchema = detailsSchema.extend({
  currentQuantity: numberField("Current quantity", Number.MIN_VALUE),
}).superRefine((values, context) => {
  if (values.expiryDate && values.expiryDate < dateKeyInEAT()) {
    context.addIssue({
      code: "custom",
      path: ["expiryDate"],
      message: "Expiry date cannot be in the past.",
    });
  }
});
const editSchema = detailsSchema;
type ChemicalFormValues = z.infer<typeof detailsSchema>;

export function ChemicalFormScreen({ id }: { id?: string }) {
  const role = useAuthStore((state) => state.user?.role);
  const query = useChemical(id ?? "");
  const create = useCreateChemical();
  const update = useUpdateChemical();
  const mutation = id ? update : create;
  const {
    control,
    handleSubmit,
    reset,
    watch,
  } = useForm<ChemicalFormValues>({
    resolver: zodResolver(id ? editSchema : createSchema),
    defaultValues: {
      name: "",
      formula: "",
      unit: "g",
      currentQuantity: "0",
      minThreshold: "0",
      expiryDate: null,
    },
  });
  const selectedUnit = watch("unit");

  useEffect(() => {
    if (!query.data || !id) return;
    reset({
      name: query.data.name,
      formula: query.data.formula ?? "",
      unit: units.includes(query.data.unit as (typeof units)[number])
        ? (query.data.unit as (typeof units)[number])
        : "g",
      currentQuantity: String(query.data.currentQuantity),
      minThreshold: String(query.data.minThreshold),
      expiryDate: query.data.expiryDate?.slice(0, 10) ?? null,
    });
  }, [id, query.data, reset]);

  if (role !== "technician") {
    return (
      <Redirect
        href={
          (id
            ? `/(app)/inventory/chemicals/${id}`
            : "/(app)/inventory/chemicals") as never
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
        <InventoryPageHeader title="Edit chemical" />
        <Card>
          <Text className="mb-3 text-destructive-soft-foreground">{getApiErrorMessage(query.error)}</Text>
          <Button variant="secondary" onPress={() => void query.refetch()}>Retry</Button>
        </Card>
      </Screen>
    );
  }
  if (id && query.data && !query.data.isActive) {
    return <Redirect href={`/(app)/inventory/chemicals/${id}` as never} />;
  }

  function onSubmit(values: ChemicalFormValues) {
    if (id) {
      update.mutate(
        {
          id,
          payload: {
            name: values.name,
            formula: values.formula || null,
            unit: values.unit,
            min_threshold: Number(values.minThreshold),
            expiry_date: values.expiryDate,
          },
        },
        {
          onSuccess: () => {
            showToast("Chemical details updated.");
            router.replace(`/(app)/inventory/chemicals/${id}` as never);
          },
          onError: (error) =>
            showInventoryErrorToast(error, "Could not update chemical."),
        },
      );
      return;
    }
    create.mutate(
      {
        name: values.name,
        ...(values.formula ? { formula: values.formula } : {}),
        unit: values.unit,
        currentQuantity: Number(values.currentQuantity),
        minThreshold: Number(values.minThreshold),
        expiryDate: values.expiryDate,
      },
      {
        onSuccess: () => {
          showToast("Chemical created.");
          router.replace("/(app)/inventory/chemicals" as never);
        },
        onError: (error) =>
          showInventoryErrorToast(error, "Could not create chemical."),
      },
    );
  }

  return (
    <Screen scroll keyboard>
      <InventoryPageHeader title={id ? "Edit chemical" : "Add chemical"} />
      {!id ? (
        <Text className="mb-4 text-sm text-muted-foreground">
          Add a chemical and record its initial stock.
        </Text>
      ) : query.data ? (
        <Text className="mb-4 text-sm text-muted-foreground">
          Current stock: {Number(query.data.currentQuantity).toLocaleString()} {query.data.unit}.
          Use Restock to change stock quantity.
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
        name="formula"
        render={({ field, fieldState }) => (
          <Input
            label="Formula (optional)"
            value={field.value}
            onChangeText={field.onChange}
            maxLength={50}
            autoCapitalize="none"
            error={fieldState.error?.message}
          />
        )}
      />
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
      {!id ? (
        <Controller
          control={control}
          name="currentQuantity"
          render={({ field, fieldState }) => (
            <Input
              label={`Initial quantity (${selectedUnit})`}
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
        name="minThreshold"
        render={({ field, fieldState }) => (
          <Input
            label={`Minimum threshold (${selectedUnit})`}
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
        name="expiryDate"
        render={({ field, fieldState }) => (
          <DatePickerField
            label="Expiry date"
            value={field.value}
            onChange={field.onChange}
            minimumDate={!id ? dateKeyInEAT() : undefined}
            error={fieldState.error?.message}
          />
        )}
      />
      {mutation.isError ? (
        <Text className="mb-3 text-sm text-destructive-soft-foreground">{getApiErrorMessage(mutation.error)}</Text>
      ) : null}
      <Button onPress={handleSubmit(onSubmit)} loading={mutation.isPending}>
        {id ? "Save changes" : "Add chemical"}
      </Button>
    </Screen>
  );
}
