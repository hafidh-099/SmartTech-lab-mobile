import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal, Text, View } from "react-native";
import { useRestockChemical } from "@/hooks/inventory";
import type { Chemical } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import {
  getApiErrorMessage,
  showInventoryErrorToast,
} from "@/components/inventory/InventoryComponents";
import { isValidInventoryNumber } from "@/lib/inventory-validation";
import { showToast } from "@/store/toast.store";

const schema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, "Enter a quantity")
    .refine(
      (value) => isValidInventoryNumber(value, Number.MIN_VALUE),
      "Quantity must be greater than zero",
    ),
  reason: z.string().trim().min(1, "Reason is required").max(255),
});
type RestockValues = z.infer<typeof schema>;

export function ChemicalRestockModal({
  chemical,
  visible,
  onClose,
}: {
  chemical: Chemical | null;
  visible: boolean;
  onClose: () => void;
}) {
  const mutation = useRestockChemical();
  const { control, handleSubmit, reset } = useForm<RestockValues>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: "", reason: "Supplier delivery" },
  });

  useEffect(() => {
    if (!visible) return;
    reset({ quantity: "", reason: "Supplier delivery" });
    mutation.reset();
  }, [mutation.reset, reset, visible]);

  function submit(values: RestockValues) {
    if (!chemical) return;
    mutation.mutate(
      {
        id: chemical.id,
        quantity: Number(values.quantity),
        reason: values.reason,
      },
      {
        onSuccess: () => {
          showToast("Chemical restocked.");
          onClose();
        },
        onError: (error) =>
          showInventoryErrorToast(error, "Could not restock chemical."),
      },
    );
  }

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={() => {
        if (!mutation.isPending) onClose();
      }}
    >
      <View className="flex-1 justify-end bg-overlay p-3">
        <Card className="rounded-3xl p-5">
          <Text className="mb-1 text-xl font-bold text-foreground">
            Restock {chemical?.name ?? "chemical"}
          </Text>
          <Text className="mb-4 text-sm text-muted-foreground">
            Current: {chemical ? `${Number(chemical.currentQuantity).toLocaleString()} ${chemical.unit}` : ""}
          </Text>
          <Controller
            control={control}
            name="quantity"
            render={({ field, fieldState }) => (
              <Input
                label={`Quantity to add (${chemical?.unit ?? ""})`}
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
            name="reason"
            render={({ field, fieldState }) => (
              <Input
                label="Reason"
                value={field.value}
                onChangeText={field.onChange}
                maxLength={255}
                error={fieldState.error?.message}
              />
            )}
          />
          {mutation.isError ? (
            <Text className="mb-3 text-sm text-destructive-soft-foreground">{getApiErrorMessage(mutation.error)}</Text>
          ) : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              className="flex-1"
              onPress={handleSubmit(submit)}
              loading={mutation.isPending}
            >
              Add stock
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}
