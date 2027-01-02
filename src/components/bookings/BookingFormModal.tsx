import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { Chemical, Equipment } from "@/api/inventory";
import {
  ChoiceField,
  DateField,
  OptionField,
} from "@/components/inventory/InventoryComponents";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { useCreateBooking, useLabs } from "@/hooks/bookings";
import { useChemicals, useEquipmentList } from "@/hooks/inventory";
import {
  chemicalBookingBlockReason,
  equipmentBookingAvailable,
} from "@/lib/booking-availability";
import { apiErrorMessage, showApiErrorToast } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";

type RequestItem = {
  itemType: "chemical" | "equipment";
  itemId: string;
  name: string;
  unit: string;
  quantity: number;
};

const priorities = ["normal", "urgent"] as const;

export function BookingFormModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const labsQuery = useLabs(visible);
  const chemicalsQuery = useChemicals(
    { page: 1, limit: 100, includeInactive: false, status: "all" },
    visible,
  );
  const equipmentQuery = useEquipmentList(
    { page: 1, limit: 100, search: "", status: "all" },
    visible,
  );
  const createMutation = useCreateBooking();
  const [labId, setLabId] = useState("");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [className, setClassName] = useState("");
  const [studentCount, setStudentCount] = useState("1");
  const [priority, setPriority] =
    useState<(typeof priorities)[number]>("normal");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<string | null>(null);
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState<string | null>(null);
  const [endTime, setEndTime] = useState("");
  const [itemType, setItemType] = useState<"chemical" | "equipment">(
    "chemical",
  );
  const [itemId, setItemId] = useState("");
  const [itemQuantity, setItemQuantity] = useState("");
  const [items, setItems] = useState<RequestItem[]>([]);
  const [error, setError] = useState("");
  const [itemError, setItemError] = useState("");

  const availableChemicals = useMemo(
    () =>
      (chemicalsQuery.data?.data ?? []).filter(
        (chemical) => chemicalBookingBlockReason(chemical) === null,
      ),
    [chemicalsQuery.data?.data],
  );
  const availableEquipment = useMemo(
    () => (equipmentQuery.data?.data ?? []).filter(equipmentBookingAvailable),
    [equipmentQuery.data?.data],
  );
  const options =
    itemType === "chemical"
      ? availableChemicals.map((chemical) => ({
          value: chemical.id,
          label: `${chemical.name} · ${Number(chemical.currentQuantity).toLocaleString()} ${chemical.unit}`,
        }))
      : availableEquipment.map((equipment) => ({
          value: equipment.id,
          label: `${equipment.name} · ${equipment.category ?? "Uncategorised"} · ${Number(equipment.currentQuantity).toLocaleString()} ${equipment.unit}`,
        }));

  useEffect(() => {
    if (labsQuery.isError)
      showApiErrorToast(labsQuery.error, "Could not load labs.");
  }, [labsQuery.error, labsQuery.isError]);

  useEffect(() => {
    if (chemicalsQuery.isError)
      showApiErrorToast(chemicalsQuery.error, "Could not load chemicals.");
  }, [chemicalsQuery.error, chemicalsQuery.isError]);

  useEffect(() => {
    if (equipmentQuery.isError)
      showApiErrorToast(equipmentQuery.error, "Could not load equipment.");
  }, [equipmentQuery.error, equipmentQuery.isError]);

  useEffect(() => {
    if (createMutation.isError)
      showApiErrorToast(createMutation.error, "Could not submit booking.");
  }, [createMutation.error, createMutation.isError]);

  const chosenItem =
    itemType === "chemical"
      ? availableChemicals.find((chemical) => chemical.id === itemId)
      : availableEquipment.find((equipment) => equipment.id === itemId);

  function reset() {
    setLabId("");
    setTitle("");
    setTopic("");
    setClassName("");
    setStudentCount("1");
    setPriority("normal");
    setDescription("");
    setStartDate(null);
    setStartTime("");
    setEndDate(null);
    setEndTime("");
    setItemType("chemical");
    setItemId("");
    setItemQuantity("");
    setItems([]);
    setError("");
    setItemError("");
    createMutation.reset();
  }

  function close() {
    if (createMutation.isPending) return;
    reset();
    onClose();
  }

  function addItem() {
    setItemError("");
    if (!chosenItem) {
      setItemError("Choose an available inventory item.");
      return;
    }
    const quantity = Number(itemQuantity);
    const available = Number(chosenItem.currentQuantity);
    if (
      !Number.isFinite(quantity) ||
      quantity <= 0 ||
      quantity > available ||
      Number(quantity.toFixed(3)) !== quantity
    ) {
      setItemError(
        `Enter a quantity from 0.001 to ${available} ${chosenItem.unit}, with at most 3 decimals.`,
      );
      return;
    }
    if (itemType === "equipment" && !Number.isInteger(quantity)) {
      setItemError("Equipment quantity must be a whole number.");
      return;
    }
    const existing = items.find(
      (item) => item.itemId === chosenItem.id && item.itemType === itemType,
    );
    const mergedQuantity = Number(
      (quantity + (existing?.quantity ?? 0)).toFixed(3),
    );
    if (mergedQuantity > available) {
      setItemError(
        `Combined quantity exceeds available stock (${available} ${chosenItem.unit}).`,
      );
      return;
    }
    if (!existing && items.length >= 20) {
      setItemError("A booking can include at most 20 items.");
      return;
    }
    const requestItem: RequestItem = {
      itemType,
      itemId: chosenItem.id,
      name: chosenItem.name,
      unit: chosenItem.unit,
      quantity,
    };
    setItems(
      existing
        ? items.map((item) =>
            item === existing ? { ...item, quantity: mergedQuantity } : item,
          )
        : [...items, requestItem],
    );
    setItemId("");
    setItemQuantity("");
  }

  async function submit() {
    setError("");
    if (!labId) return setError("Select a lab.");
    if (!title.trim() || title.trim().length > 255)
      return setError("Title is required (255 characters maximum).");
    if (!topic.trim() || topic.trim().length > 255)
      return setError("Topic is required (255 characters maximum).");
    if (!className.trim() || className.trim().length > 50)
      return setError("Class is required (50 characters maximum).");
    const students = Number(studentCount);
    if (!Number.isInteger(students) || students < 1 || students > 10000)
      return setError("Student count must be a whole number from 1 to 10,000.");
    if (!startDate || !/^\d{2}:\d{2}$/.test(startTime))
      return setError("Choose a start date and enter time as HH:MM.");
    if (!endDate || !/^\d{2}:\d{2}$/.test(endTime))
      return setError("Choose an end date and enter time as HH:MM.");
    const start = parseEATDateTime(startDate, startTime);
    const end = parseEATDateTime(endDate, endTime);
    if (!start || !end || end <= start)
      return setError("End date and time must be after the start.");
    if (start.getTime() < Date.now() + 15 * 60 * 1000)
      return setError("Start time must be at least 15 minutes from now.");
    if (description.length > 4000)
      return setError("Description must be 4,000 characters or fewer.");

    let currentItems = items;
    if (items.some((item) => item.itemType === "chemical")) {
      const refreshed = await chemicalsQuery.refetch();
      if (refreshed.isError)
        return setError(
          apiErrorMessage(refreshed.error, "Could not verify chemical stock."),
        );
      currentItems = currentItems.map((item) => {
        if (item.itemType !== "chemical") return item;
        const fresh = refreshed.data?.data.find(
          (chemical) => chemical.id === item.itemId,
        );
        return fresh &&
          chemicalBookingBlockReason(fresh) === null &&
          Number(fresh.currentQuantity) >= item.quantity
          ? {
              ...item,
              name: fresh.name,
              unit: fresh.unit,
              quantity: item.quantity,
            }
          : { ...item, quantity: Number.NaN };
      });
    }
    if (items.some((item) => item.itemType === "equipment")) {
      const refreshed = await equipmentQuery.refetch();
      if (refreshed.isError)
        return setError(
          apiErrorMessage(refreshed.error, "Could not verify equipment stock."),
        );
      currentItems = currentItems.map((item) => {
        if (item.itemType !== "equipment") return item;
        const fresh = refreshed.data?.data.find(
          (equipment) => equipment.id === item.itemId,
        );
        return fresh &&
          equipmentBookingAvailable(fresh) &&
          Number(fresh.currentQuantity) >= item.quantity
          ? { ...item, name: fresh.name, unit: fresh.unit }
          : { ...item, quantity: Number.NaN };
      });
    }
    if (currentItems.some((item) => !Number.isFinite(item.quantity))) {
      return setError(
        "An item is no longer available or has insufficient stock. Remove it and try again.",
      );
    }
    const merged = mergeItems(currentItems);
    createMutation.mutate(
      {
        labId,
        title: title.trim(),
        topic: topic.trim(),
        className: className.trim(),
        studentCount: students,
        description: description.trim() || undefined,
        startTime: toEATISOString(start),
        endTime: toEATISOString(end),
        priority,
        items: merged.map((item) => ({
          item_type: item.itemType,
          item_id: item.itemId,
          quantity: item.quantity,
        })),
      },
      {
        onSuccess: () => {
          showToast("Booking request submitted.");
          reset();
          onClose();
        },
      },
    );
  }

  return (
    <Modal
      transparent
      animationType="slide"
      visible={visible}
      onRequestClose={close}
    >
      <View className="flex-1 justify-end bg-overlay">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View className="max-h-[94%] rounded-t-3xl border border-border bg-background p-5">
            <ScrollView keyboardShouldPersistTaps="handled">
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="flex-1 pr-3 text-xl font-bold text-foreground">
                  New booking
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={close}
                  disabled={createMutation.isPending}
                >
                  <Text className="px-2 py-1 text-link">Close</Text>
                </Pressable>
              </View>
              {labsQuery.isError ? (
                <Card>
                  <Text className="text-sm text-destructive-soft-foreground">
                    {apiErrorMessage(labsQuery.error, "Could not load labs.")}
                  </Text>
                </Card>
              ) : labsQuery.isLoading ? (
                <ActivityIndicator className="my-4" />
              ) : (
                <OptionField
                  label="Lab"
                  value={labId}
                  options={(labsQuery.data ?? []).map((lab) => ({
                    value: lab.id,
                    label: `${lab.name}${lab.location ? ` · ${lab.location}` : ""}`,
                  }))}
                  onChange={setLabId}
                  placeholder="Choose an active lab"
                />
              )}
              <Input
                label="Title"
                value={title}
                onChangeText={setTitle}
                maxLength={255}
              />
              <Input
                label="Topic"
                value={topic}
                onChangeText={setTopic}
                maxLength={255}
              />
              <Input
                label="Class"
                value={className}
                onChangeText={setClassName}
                maxLength={50}
                placeholder="e.g. Form 4A"
              />
              <Input
                label="Student count"
                value={studentCount}
                onChangeText={setStudentCount}
                keyboardType="number-pad"
                maxLength={5}
              />
              <ChoiceField
                label="Priority"
                value={priority}
                options={priorities}
                onChange={setPriority}
              />
              <DateField
                label="Start date"
                value={startDate}
                onChange={setStartDate}
                required
              />
              <Input
                label="Start time (HH:MM)"
                value={startTime}
                onChangeText={setStartTime}
                placeholder="09:30"
                keyboardType="numbers-and-punctuation"
              />
              <DateField
                label="End date"
                value={endDate}
                onChange={setEndDate}
                required
              />
              <Input
                label="End time (HH:MM)"
                value={endTime}
                onChangeText={setEndTime}
                placeholder="10:30"
                keyboardType="numbers-and-punctuation"
              />
              <Input
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                multiline
                maxLength={4000}
              />

              <Card className="mb-3">
                <Text className="mb-3 text-base font-semibold text-foreground">
                  Requested items
                </Text>
                <ChoiceField
                  label="Item type"
                  value={itemType}
                  options={["chemical", "equipment"]}
                  onChange={(value) => {
                    setItemType(value);
                    setItemId("");
                    setItemError("");
                  }}
                />
                <OptionField
                  label={itemType === "chemical" ? "Chemical" : "Equipment"}
                  value={itemId}
                  options={options}
                  onChange={setItemId}
                  placeholder={
                    options.length
                      ? `Choose ${itemType}`
                      : `No available ${itemType}`
                  }
                />
                <Input
                  label="Quantity"
                  value={itemQuantity}
                  onChangeText={setItemQuantity}
                  keyboardType="decimal-pad"
                />
                {itemError ? (
                  <Text className="mb-3 text-sm text-destructive-soft-foreground">{itemError}</Text>
                ) : null}
                <Button
                  variant="secondary"
                  onPress={addItem}
                  disabled={!chosenItem}
                >
                  Add item
                </Button>
                {items.map((item) => (
                  <View
                    key={`${item.itemType}:${item.itemId}`}
                    className="mt-2 flex-row items-center justify-between rounded-lg bg-surface px-3 py-2"
                  >
                    <Text className="flex-1 pr-3 text-sm text-foreground">
                      {item.name} · {item.quantity} {item.unit}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setItems((current) =>
                          current.filter((entry) => entry !== item),
                        )
                      }
                    >
                      <Text className="text-destructive-soft-foreground">Remove</Text>
                    </Pressable>
                  </View>
                ))}
              </Card>
              <Text className="mb-3 text-xs text-muted-foreground">
                Chemicals expiring within 30 days, expired chemicals, and
                unavailable equipment are excluded. Duplicate requested items
                are merged; stock is checked again before submission.
              </Text>
              {error ? (
                <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text>
              ) : null}
              {createMutation.isError ? (
                <Text className="mb-3 text-sm text-destructive-soft-foreground">
                  {apiErrorMessage(
                    createMutation.error,
                    "Could not submit booking.",
                  )}
                </Text>
              ) : null}
              <Button
                onPress={() => void submit()}
                loading={createMutation.isPending}
                disabled={labsQuery.isLoading || !labsQuery.data?.length}
              >
                Submit booking request
              </Button>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function mergeItems(items: RequestItem[]): RequestItem[] {
  const merged = new Map<string, RequestItem>();
  for (const item of items) {
    const key = `${item.itemType}:${item.itemId}`;
    const existing = merged.get(key);
    merged.set(
      key,
      existing
        ? {
            ...existing,
            quantity: Number((existing.quantity + item.quantity).toFixed(3)),
          }
        : { ...item },
    );
  }
  return [...merged.values()];
}

function parseEATDateTime(date: string, time: string): Date | null {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)
  )
    return null;
  const parsed = new Date(`${date}T${time}:00+03:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toEATISOString(date: Date): string {
  return date.toISOString();
}
