import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Modal, Text, View } from "react-native";
import type { Equipment } from "@/api/inventory";
import {
  DatePickerField,
  getApiErrorMessage,
  SelectField,
  showInventoryErrorToast,
} from "@/components/inventory/InventoryComponents";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useAdjustEquipment, useRecordEquipmentService } from "@/hooks/inventory";
import { dateKeyInEAT } from "@/lib/inventory-dates";
import { isValidDateKey, isValidInventoryNumber } from "@/lib/inventory-validation";
import { showToast } from "@/store/toast.store";

type QuantityAction = "in" | "out" | "adjust" | "restock";
const actions = ["in", "out", "adjust", "restock"] as const;
const adjustSchema = z.object({
  action: z.enum(actions),
  quantity: z
    .string()
    .trim()
    .min(1, "Quantity is required")
    .refine((value) => isValidInventoryNumber(value), "Quantity cannot be negative"),
  reason: z.string().trim().max(255, "Reason must not exceed 255 characters"),
}).superRefine((values, context) => {
  if (values.action !== "adjust" && Number(values.quantity) <= 0) {
    context.addIssue({
      code: "custom",
      path: ["quantity"],
      message: "Quantity must be greater than zero",
    });
  }
  if ((values.action === "in" || values.action === "out") && !values.reason) {
    context.addIssue({
      code: "custom",
      path: ["reason"],
      message: "Reason is required for this action",
    });
  }
});

export function EquipmentAdjustModal({
  equipment,
  visible,
  onClose,
}: {
  equipment: Equipment | null;
  visible: boolean;
  onClose: () => void;
}) {
  const mutation = useAdjustEquipment();
  const { control, handleSubmit, reset, watch } = useForm<{
    action: QuantityAction;
    quantity: string;
    reason: string;
  }>({
    resolver: zodResolver(adjustSchema),
    defaultValues: { action: "in", quantity: "", reason: "" },
  });
  const action = watch("action");

  useEffect(() => {
    if (!visible) return;
    reset({ action: "in", quantity: "", reason: "" });
    mutation.reset();
  }, [mutation.reset, reset, visible]);

  function submit(values: { action: QuantityAction; quantity: string; reason: string }) {
    if (!equipment) return;
    mutation.mutate(
      {
        id: equipment.id,
        action: values.action,
        quantity: Number(values.quantity),
        ...(values.reason ? { reason: values.reason } : {}),
      },
      {
        onSuccess: () => {
          showToast("Equipment quantity adjusted.");
          onClose();
        },
        onError: (error) =>
          showInventoryErrorToast(error, "Could not adjust equipment quantity."),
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
          <Text className="mb-1 text-xl font-bold text-foreground">Adjust quantity</Text>
          <Text className="mb-3 text-sm text-muted-foreground">
            {equipment?.name} · current {equipment ? `${Number(equipment.currentQuantity)} ${equipment.unit}` : ""}
          </Text>
          <Controller
            control={control}
            name="action"
            render={({ field }) => (
              <SelectField
                label="Action"
                value={field.value}
                options={actions}
                onChange={field.onChange}
              />
            )}
          />
          <Controller
            control={control}
            name="quantity"
            render={({ field, fieldState }) => (
              <Input
                label={`Quantity (${equipment?.unit ?? ""})`}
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
                label={action === "in" || action === "out" ? "Reason *" : "Reason (optional)"}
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
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={mutation.isPending}>Cancel</Button>
            <Button
              className="flex-1"
              onPress={handleSubmit(submit)}
              loading={mutation.isPending}
            >
              Save quantity
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}

const serviceSchema = z.object({
  servicedAt: z.string().refine(isValidDateKey, "Service date is required"),
  notes: z.string().trim().max(255, "Notes must not exceed 255 characters"),
  nextServiceDate: z.string().nullable(),
});

export function EquipmentServiceModal({
  equipment,
  visible,
  onClose,
}: {
  equipment: Equipment | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [servicedAt, setServicedAt] = useState<string | null>(dateKeyInEAT());
  const [notes, setNotes] = useState("");
  const [nextServiceDate, setNextServiceDate] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useRecordEquipmentService();

  useEffect(() => {
    if (!visible) return;
    setServicedAt(dateKeyInEAT());
    setNotes("");
    setNextServiceDate(null);
    setErrors({});
    mutation.reset();
  }, [mutation.reset, visible]);

  function submit() {
    const parsed = serviceSchema.safeParse({ servicedAt, notes, nextServiceDate });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    if (!equipment) return;
    setErrors({});
    mutation.mutate(
      {
        id: equipment.id,
        servicedAt: parsed.data.servicedAt,
        ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        ...(parsed.data.nextServiceDate ? { nextServiceDate: parsed.data.nextServiceDate } : {}),
      },
      {
        onSuccess: () => {
          setNotes("");
          setNextServiceDate(null);
          onClose();
        },
      },
    );
  }

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-overlay p-3">
        <Card className="rounded-3xl p-5">
          <Text className="mb-1 text-xl font-bold text-foreground">Record service</Text>
          <Text className="mb-4 text-sm text-muted-foreground">{equipment?.name}</Text>
          <DatePickerField
            label="Serviced at"
            value={servicedAt}
            onChange={setServicedAt}
            maximumDate={dateKeyInEAT()}
            required
            error={errors.servicedAt}
          />
          <Input
            label="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            maxLength={255}
            error={errors.notes}
          />
          <DatePickerField
            label="Next service date (optional)"
            value={nextServiceDate}
            onChange={setNextServiceDate}
            minimumDate={servicedAt ?? undefined}
            error={errors.nextServiceDate}
          />
          {mutation.isError ? (
            <Text className="mb-3 text-sm text-destructive-soft-foreground">{getApiErrorMessage(mutation.error)}</Text>
          ) : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={mutation.isPending}>Cancel</Button>
            <Button className="flex-1" onPress={submit} loading={mutation.isPending}>Record service</Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}
