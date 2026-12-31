import { useEffect, useState } from "react";
import { z } from "zod";
import { Modal, Text, View } from "react-native";
import { useRestockChemical } from "@/hooks/inventory";
import type { Chemical } from "@/api/inventory";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { getApiErrorMessage } from "@/components/inventory/InventoryComponents";
import { isValidInventoryNumber } from "@/lib/inventory-validation";

const schema = z.object({
  quantity: z
    .string()
    .trim()
    .min(1, "Enter a quantity")
    .refine((value) => isValidInventoryNumber(value, Number.MIN_VALUE), {
      message: "Quantity must be greater than zero",
    })
    .refine((value) => Number(value) <= 999_999_999.999, {
      message: "Quantity is too large",
    }),
  reason: z.string().trim().min(1, "Reason is required").max(255),
});

export function ChemicalRestockModal({
  chemical,
  visible,
  onClose,
}: {
  chemical: Chemical | null;
  visible: boolean;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("Supplier delivery");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useRestockChemical();

  useEffect(() => {
    if (!visible) return;
    setQuantity("");
    setReason("Supplier delivery");
    setErrors({});
    mutation.reset();
  }, [mutation.reset, visible]);

  function submit() {
    if (!chemical) return;
    const parsed = schema.safeParse({ quantity, reason });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({});
    mutation.mutate(
      { id: chemical.id, quantity: Number(parsed.data.quantity), reason: parsed.data.reason },
      {
        onSuccess: () => {
          setQuantity("");
          setReason("Supplier delivery");
          onClose();
        },
      },
    );
  }

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/70 p-3">
        <Card className="rounded-3xl p-5">
          <Text className="mb-1 text-xl font-bold text-white">
            Restock {chemical?.name ?? "chemical"}
          </Text>
          <Text className="mb-4 text-sm text-slate-400">
            Current: {chemical ? `${Number(chemical.currentQuantity).toLocaleString()} ${chemical.unit}` : ""}
          </Text>
          <Input
            label={`Quantity to add (${chemical?.unit ?? ""})`}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            inputMode="decimal"
            error={errors.quantity}
          />
          <Input
            label="Reason"
            value={reason}
            onChangeText={setReason}
            maxLength={255}
            error={errors.reason}
          />
          {mutation.isError ? (
            <Text className="mb-3 text-sm text-red-300">{getApiErrorMessage(mutation.error)}</Text>
          ) : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button className="flex-1" onPress={submit} loading={mutation.isPending}>
              Add stock
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}
