import { useEffect, useState } from "react";
import { router, Redirect } from "expo-router";
import { ActivityIndicator, Text } from "react-native";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { ChoiceField, DateField, getApiErrorMessage } from "@/components/inventory/InventoryComponents";
import { InventoryPageHeader } from "@/components/InventoryPageHeader";
import { useChemical, useCreateChemical, useUpdateChemical } from "@/hooks/inventory";
import { useAuthStore } from "@/store/auth.store";
import { colors } from "@/theme/colors";
import { isValidDateKey, isValidInventoryNumber } from "@/lib/inventory-validation";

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

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(150),
  formula: z.string().trim().max(50, "Formula must not exceed 50 characters"),
  unit: z.enum(units),
  currentQuantity: numberField("Current quantity", 0),
  minThreshold: numberField("Minimum threshold", 0),
  expiryDate: dateField,
});

export function ChemicalFormScreen({ id }: { id?: string }) {
  const role = useAuthStore((state) => state.user?.role);
  const query = useChemical(id ?? "");
  const create = useCreateChemical();
  const update = useUpdateChemical();
  const mutation = id ? update : create;
  const [name, setName] = useState("");
  const [formula, setFormula] = useState("");
  const [unit, setUnit] = useState<(typeof units)[number]>("g");
  const [currentQuantity, setCurrentQuantity] = useState("0");
  const [minThreshold, setMinThreshold] = useState("0");
  const [expiryDate, setExpiryDate] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!query.data || !id) return;
    setName(query.data.name);
    setFormula(query.data.formula ?? "");
    setUnit(units.includes(query.data.unit as (typeof units)[number])
      ? (query.data.unit as (typeof units)[number])
      : "g");
    setCurrentQuantity(String(query.data.currentQuantity));
    setMinThreshold(String(query.data.minThreshold));
    setExpiryDate(query.data.expiryDate?.slice(0, 10) ?? null);
  }, [id, query.data]);

  if (role !== "technician") {
    return <Redirect href={"/(app)/inventory/chemicals" as never} />;
  }
  if (id && query.isLoading) {
    return <Screen><ActivityIndicator color={colors.primaryLight} /></Screen>;
  }
  if (id && (query.isError || !query.data)) {
    return (
      <Screen scroll>
        <InventoryPageHeader title="Edit chemical" />
        <Card>
          <Text className="mb-3 text-red-300">{getApiErrorMessage(query.error)}</Text>
          <Button variant="secondary" onPress={() => void query.refetch()}>Retry</Button>
        </Card>
      </Screen>
    );
  }
  if (id && query.data && !query.data.isActive) {
    return <Redirect href={"/(app)/inventory/chemicals" as never} />;
  }

  function submit() {
    const parsed = schema.safeParse({
      name,
      formula,
      unit,
      currentQuantity,
      minThreshold,
      expiryDate,
    });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({});
    const values = parsed.data;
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
        { onSuccess: () => router.replace(`/(app)/inventory/chemicals/${id}` as never) },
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
      { onSuccess: () => router.replace("/(app)/inventory/chemicals" as never) },
    );
  }

  return (
    <Screen scroll keyboard>
      <InventoryPageHeader title={id ? "Edit chemical" : "Add chemical"} />
      {id ? (
        <Text className="mb-4 text-sm text-slate-400">
          Stock quantity changes are recorded through Restock.
        </Text>
      ) : null}
      <Input label="Name" value={name} onChangeText={setName} maxLength={150} error={errors.name} />
      <Input
        label="Formula (optional)"
        value={formula}
        onChangeText={setFormula}
        maxLength={50}
        autoCapitalize="none"
        error={errors.formula}
      />
      <ChoiceField label="Unit" value={unit} options={units} onChange={setUnit} />
      {!id ? (
        <Input
          label="Initial quantity"
          value={currentQuantity}
          onChangeText={setCurrentQuantity}
          keyboardType="decimal-pad"
          inputMode="decimal"
          error={errors.currentQuantity}
        />
      ) : null}
      <Input
        label="Minimum threshold"
        value={minThreshold}
        onChangeText={setMinThreshold}
        keyboardType="decimal-pad"
        inputMode="decimal"
        error={errors.minThreshold}
      />
      <DateField
        label="Expiry date"
        value={expiryDate}
        onChange={setExpiryDate}
        error={errors.expiryDate}
      />
      {mutation.isError ? (
        <Text className="mb-3 text-sm text-red-300">{getApiErrorMessage(mutation.error)}</Text>
      ) : null}
      <Button onPress={submit} loading={mutation.isPending}>
        {id ? "Save changes" : "Add chemical"}
      </Button>
    </Screen>
  );
}
