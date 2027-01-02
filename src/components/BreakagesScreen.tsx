import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { router } from "expo-router";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { Breakage, BreakageStatus } from "@/api/breakages";
import type { Chemical, Equipment } from "@/api/inventory";
import {
  FilterChips,
  OptionField,
  type SelectOption,
} from "@/components/inventory/InventoryComponents";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Screen } from "@/components/ui/Screen";
import { apiErrorMessage, showApiErrorToast } from "@/lib/api-errors";
import { formatTimestamp } from "@/lib/inventory-dates";
import { useBreakages, useBreakagesSummary, useCreateBreakage, usePayBreakage, useWaiveBreakage } from "@/hooks/breakages";
import { useChemicals, useEquipmentList } from "@/hooks/inventory";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { showToast } from "@/store/toast.store";
import { useAuthStore } from "@/store/auth.store";
import { homePath } from "@/navigation/role-routes";
import { colors } from "@/theme/colors";

type StatusFilter = BreakageStatus | "all";
type ItemFilter = "chemical" | "equipment" | "all";

const statusOptions: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unpaid", label: "Unpaid" },
  { value: "paid", label: "Paid" },
  { value: "waived", label: "Waived" },
];

const itemOptions: { value: ItemFilter; label: string }[] = [
  { value: "all", label: "All items" },
  { value: "chemical", label: "Chemical" },
  { value: "equipment", label: "Equipment" },
];

const breakageFormSchema = z.object({
  itemType: z.enum(["chemical", "equipment"]),
  itemId: z.string().uuid("Choose an inventory item."),
  studentName: z.string().trim().min(1, "Enter the student's name.").max(255),
  studentClass: z.string().trim().min(1, "Enter the student's class.").max(50),
  quantity: z
    .string()
    .regex(/^[1-9]\d*$/, "Enter a whole quantity greater than zero.")
    .transform(Number)
    .pipe(z.number().int().min(1).max(1_000_000)),
  penaltyAmount: z
    .string()
    .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/, "Enter a valid amount with up to 2 decimals.")
    .transform(Number)
    .pipe(z.number().min(0).max(9_999_999_999.99)),
  notes: z.string().max(4000, "Notes must be 4000 characters or fewer."),
});

const paymentSchema = z.object({
  amount: z
    .string()
    .regex(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/, "Enter a valid amount with up to 2 decimals.")
    .transform(Number)
    .pipe(z.number().positive("Payment must be greater than zero.")),
  note: z.string().max(500, "Note must be 500 characters or fewer."),
});

const waiverSchema = z.object({
  reason: z.string().trim().min(10, "Enter at least 10 characters.").max(4000),
});

type FormErrors = Record<string, string>;

export function BreakagesScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const isTechnician = role === "technician";
  const isDean = role === "dean";
  const isAllowed = isTechnician || isDean;
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [itemType, setItemType] = useState<ItemFilter>("all");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [detail, setDetail] = useState<Breakage | null>(null);
  const [paymentTarget, setPaymentTarget] = useState<Breakage | null>(null);
  const [waiveTarget, setWaiveTarget] = useState<Breakage | null>(null);
  const debouncedSearch = useDebouncedValue(search.trim());

  const query = useBreakages({
    page,
    limit: 100,
    ...(status === "all" ? {} : { status }),
    ...(itemType === "all" ? {} : { itemType }),
  }, isAllowed);
  const summaryQuery = useBreakagesSummary(isAllowed);
  const chemicalQuery = useChemicals(
    { page: 1, limit: 100, includeInactive: false, status: "all" },
    isTechnician,
  );
  const equipmentQuery = useEquipmentList({
    page: 1,
    limit: 100,
    search: "",
    status: "all",
  }, isAllowed);
  const createMutation = useCreateBreakage();
  const payMutation = usePayBreakage();
  const waiveMutation = useWaiveBreakage();

  useEffect(() => {
    if (role && !isAllowed) {
      router.replace(homePath(role) as never);
    }
  }, [isAllowed, role]);

  useEffect(() => {
    if (query.isError) showApiErrorToast(query.error, "Could not load breakages.");
  }, [query.error, query.isError]);

  useEffect(() => {
    if (summaryQuery.isError) {
      showApiErrorToast(summaryQuery.error, "Could not load the breakage summary.");
    }
  }, [summaryQuery.error, summaryQuery.isError]);

  useEffect(() => {
    if (equipmentQuery.isError) {
      showApiErrorToast(equipmentQuery.error, "Could not load equipment details.");
    }
  }, [equipmentQuery.error, equipmentQuery.isError]);

  useEffect(() => {
    if (isTechnician && chemicalQuery.isError) {
      showApiErrorToast(chemicalQuery.error, "Could not load chemicals.");
    }
  }, [chemicalQuery.error, chemicalQuery.isError, isTechnician]);

  useEffect(() => {
    if (createMutation.isError) {
      showApiErrorToast(createMutation.error, "Could not log the breakage.");
    }
  }, [createMutation.error, createMutation.isError]);

  useEffect(() => {
    if (payMutation.isError) {
      showApiErrorToast(payMutation.error, "Could not record payment.");
    }
  }, [payMutation.error, payMutation.isError]);

  useEffect(() => {
    if (waiveMutation.isError) {
      showApiErrorToast(waiveMutation.error, "Could not waive the breakage.");
    }
  }, [waiveMutation.error, waiveMutation.isError]);

  const equipmentById = useMemo(
    () => new Map((equipmentQuery.data?.data ?? []).map((equipment) => [equipment.id, equipment])),
    [equipmentQuery.data?.data],
  );

  const breakages = useMemo(() => {
    const term = debouncedSearch.toLowerCase();
    return (query.data?.data ?? []).filter((item) => {
      if (!term) return true;
      const equipment = item.equipmentId ? equipmentById.get(item.equipmentId) : undefined;
      return [
        item.studentName,
        item.studentClass,
        item.itemName,
        item.loggedBy?.fullName ?? "",
        equipment?.category ?? "",
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [debouncedSearch, equipmentById, query.data?.data]);

  if (!isAllowed) {
    return (
      <Screen>
        <Card>
          <Text className="font-semibold text-foreground">Breakages are available to Deans and Technicians.</Text>
        </Card>
      </Screen>
    );
  }

  function changeStatus(value: StatusFilter) {
    setPage(1);
    setStatus(value);
  }

  function changeItemType(value: ItemFilter) {
    setPage(1);
    setItemType(value);
  }

  return (
    <Screen
      scroll
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching || summaryQuery.isRefetching}
          onRefresh={() => {
            void query.refetch();
            void summaryQuery.refetch();
          }}
          tintColor={colors.primaryLight}
          colors={[colors.primaryLight]}
        />
      }
    >
      <Text className="text-2xl font-bold text-foreground">Breakages</Text>
      <Text className="mb-4 mt-1 text-sm text-muted-foreground">
        Track damaged items and associated student penalties.
      </Text>

      <Card className="mb-4">
        <Text className="text-sm font-medium text-muted-foreground">Total unpaid</Text>
        {summaryQuery.isLoading && !summaryQuery.data ? (
          <ActivityIndicator className="mt-3 self-start" color={colors.primaryLight} />
        ) : summaryQuery.isError && !summaryQuery.data ? (
          <Text className="mt-2 text-sm text-destructive-soft-foreground">Summary unavailable.</Text>
        ) : (
          <>
            <Text className="mt-1 text-2xl font-bold text-warning-soft-foreground">
              {formatTzs(summaryQuery.data?.totalUnpaid ?? 0)}
            </Text>
            <Text className="mt-1 text-sm text-muted-foreground">
              {summaryQuery.data?.countByStatus.unpaid ?? 0} unpaid breakages
            </Text>
          </>
        )}
      </Card>

      {isTechnician ? (
        <Button
          className="mb-4"
          onPress={() => {
            setCreateOpen(true);
            createMutation.reset();
          }}
        >
          + Log Breakage
        </Button>
      ) : null}
      <Input
        label="Search breakages"
        value={search}
        onChangeText={setSearch}
        placeholder="Student, class, or item"
        returnKeyType="search"
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Status</Text>
      <FilterChips
        accessibilityLabel="Breakage status filters"
        options={statusOptions}
        selected={status}
        onChange={changeStatus}
      />
      <Text className="mb-1 text-sm font-medium text-muted-foreground">Item type</Text>
      <FilterChips
        accessibilityLabel="Breakage item type filters"
        options={itemOptions}
        selected={itemType}
        onChange={changeItemType}
      />

      {query.isLoading ? (
        <ActivityIndicator className="mt-8" color={colors.primaryLight} />
      ) : query.isError && !query.data ? (
        <Card>
          <Text className="font-semibold text-destructive-soft-foreground">Could not load breakages</Text>
          <Text className="mt-2 text-sm text-muted-foreground">
            {apiErrorMessage(query.error, "Please try again.")}
          </Text>
          <Button className="mt-4" variant="secondary" onPress={() => void query.refetch()}>
            Try again
          </Button>
        </Card>
      ) : breakages.length === 0 ? (
        <Card>
          <Text className="font-semibold text-foreground">No breakages found</Text>
          <Text className="mt-1 text-sm text-muted-foreground">
            {debouncedSearch ? "Try another search or filter." : "There are no breakages to show."}
          </Text>
        </Card>
      ) : (
        breakages.map((item) => (
          <BreakageCard
            key={item.id}
            breakage={item}
            equipment={item.equipmentId ? equipmentById.get(item.equipmentId) : undefined}
            canManage={isDean && item.status === "unpaid"}
            onDetails={() => setDetail(item)}
            onPay={() => setPaymentTarget(item)}
            onWaive={() => setWaiveTarget(item)}
          />
        ))
      )}

      {query.data && query.data.meta.totalPages > 1 ? (
        <View className="my-2 flex-row items-center justify-between">
          <Button
            variant="secondary"
            disabled={page <= 1}
            onPress={() => setPage((current) => Math.max(1, current - 1))}
          >
            Previous
          </Button>
          <Text className="text-sm text-muted-foreground">
            Page {query.data.meta.page} of {query.data.meta.totalPages}
          </Text>
          <Button
            variant="secondary"
            disabled={page >= query.data.meta.totalPages}
            onPress={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </View>
      ) : null}

      <BreakageDetailModal
        breakage={detail}
        equipment={detail?.equipmentId ? equipmentById.get(detail.equipmentId) : undefined}
        onClose={() => setDetail(null)}
      />
      <LogBreakageModal
        visible={createOpen}
        chemicals={chemicalQuery.data?.data ?? []}
        equipment={equipmentQuery.data?.data ?? []}
        loadingInventory={chemicalQuery.isLoading || equipmentQuery.isLoading}
        errorInventory={chemicalQuery.isError ? apiErrorMessage(chemicalQuery.error, "Could not load chemicals.") : equipmentQuery.isError ? apiErrorMessage(equipmentQuery.error, "Could not load equipment.") : undefined}
        pending={createMutation.isPending}
        onClose={() => setCreateOpen(false)}
        onSubmit={(payload) => {
          createMutation.mutate(payload, {
            onSuccess: () => {
              setCreateOpen(false);
              showToast("Breakage logged. Inventory stock was updated.");
            },
          });
        }}
      />
      <PaymentModal
        breakage={paymentTarget}
        pending={payMutation.isPending}
        error={payMutation.isError ? apiErrorMessage(payMutation.error, "Could not record payment.") : undefined}
        onClose={() => {
          setPaymentTarget(null);
          payMutation.reset();
        }}
        onSubmit={(amount, note) => {
          if (!paymentTarget) return;
          payMutation.mutate(
            { id: paymentTarget.id, amount, ...(note ? { note } : {}) },
            {
              onSuccess: () => {
                setPaymentTarget(null);
                payMutation.reset();
                showToast("Payment recorded.");
              },
            },
          );
        }}
      />
      <WaiveModal
        breakage={waiveTarget}
        pending={waiveMutation.isPending}
        error={waiveMutation.isError ? apiErrorMessage(waiveMutation.error, "Could not waive the breakage.") : undefined}
        onClose={() => {
          setWaiveTarget(null);
          waiveMutation.reset();
        }}
        onSubmit={(reason) => {
          if (!waiveTarget) return;
          waiveMutation.mutate(
            { id: waiveTarget.id, reason },
            {
              onSuccess: () => {
                setWaiveTarget(null);
                waiveMutation.reset();
                showToast("Breakage waived. Inventory stock was restored.");
              },
            },
          );
        }}
      />
    </Screen>
  );
}

function BreakageCard({
  breakage,
  equipment,
  canManage,
  onDetails,
  onPay,
  onWaive,
}: {
  breakage: Breakage;
  equipment?: Equipment;
  canManage: boolean;
  onDetails: () => void;
  onPay: () => void;
  onWaive: () => void;
}) {
  return (
    <Card className="mb-3">
      <Pressable accessibilityRole="button" onPress={onDetails}>
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-2">
            <Text className="text-base font-semibold text-foreground">{breakage.studentName}</Text>
            <Text className="mt-1 text-sm text-muted-foreground">{breakage.studentClass}</Text>
          </View>
          <BreakageStatusBadge status={breakage.status} />
        </View>
        <Text className="mt-3 text-sm font-medium text-link">
          {breakage.itemName}
          {equipment?.category ? ` · ${equipment.category}` : ""}
        </Text>
        <Text className="mt-1 text-sm text-muted-foreground">
          {breakage.quantity} {breakage.itemType === "chemical" ? "units" : "items"} · {formatTzs(breakage.penaltyAmount)}
        </Text>
        <Text className="mt-2 text-xs text-muted-foreground">
          {formatTimestamp(breakage.createdAt)} · Logged by {breakage.loggedBy?.fullName ?? "Unknown"}
        </Text>
        <Text className="mt-2 text-xs font-medium text-link">View details</Text>
      </Pressable>
      {canManage ? (
        <View className="mt-3 flex-row gap-2">
          <Button className="flex-1" variant="secondary" onPress={onPay}>
            Record payment
          </Button>
          <Button className="flex-1" variant="danger" onPress={onWaive}>
            Waive
          </Button>
        </View>
      ) : null}
    </Card>
  );
}

function BreakageDetailModal({
  breakage,
  equipment,
  onClose,
}: {
  breakage: Breakage | null;
  equipment?: Equipment;
  onClose: () => void;
}) {
  return (
    <Modal transparent animationType="slide" visible={breakage !== null} onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-overlay">
        <View className="max-h-[85%] rounded-t-3xl border border-border bg-background p-5">
          <ScrollView>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-xl font-bold text-foreground">Breakage details</Text>
              <Pressable onPress={onClose} accessibilityRole="button">
                <Text className="px-2 py-1 text-link">Close</Text>
              </Pressable>
            </View>
            {breakage ? (
              <>
                <View className="mb-4 flex-row flex-wrap gap-2">
                  <BreakageStatusBadge status={breakage.status} />
                  <Badge label={breakage.itemType === "chemical" ? "Chemical" : "Equipment"} tone="blue" />
                </View>
                <DetailLine label="Student" value={breakage.studentName} />
                <DetailLine label="Class" value={breakage.studentClass} />
                <DetailLine
                  label="Item"
                  value={`${breakage.itemName}${equipment?.category ? ` · ${equipment.category}` : ""}`}
                />
                <DetailLine label="Quantity" value={String(breakage.quantity)} />
                <DetailLine label="Penalty" value={formatTzs(breakage.penaltyAmount)} />
                <DetailLine label="Paid" value={formatTzs(breakage.penaltyPaidAmount)} />
                <DetailLine label="Logged by" value={breakage.loggedBy?.fullName ?? "Unknown"} />
                <DetailLine label="Date" value={formatTimestamp(breakage.createdAt)} />
                {breakage.waiverReason ? <DetailLine label="Waiver reason" value={breakage.waiverReason} /> : null}
                {breakage.notes ? <DetailLine label="Notes" value={breakage.notes} /> : null}
              </>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DetailLine({ label, value }: { label: string; value: string }) {
  return (
    <View className="mb-3 border-b border-border pb-3">
      <Text className="text-xs uppercase text-muted-foreground">{label}</Text>
      <Text className="mt-1 text-sm text-foreground">{value}</Text>
    </View>
  );
}

function LogBreakageModal({
  visible,
  chemicals,
  equipment,
  loadingInventory,
  errorInventory,
  pending,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  chemicals: Chemical[];
  equipment: Equipment[];
  loadingInventory: boolean;
  errorInventory?: string;
  pending: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    item_type: "chemical" | "equipment";
    item_name: string;
    chemical_id?: string;
    equipment_id?: string;
    student_name: string;
    student_class: string;
    quantity: number;
    penalty_amount: number;
    notes?: string;
  }) => void;
}) {
  const [itemType, setItemType] = useState<"chemical" | "equipment">("chemical");
  const [itemId, setItemId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [studentClass, setStudentClass] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [penaltyAmount, setPenaltyAmount] = useState("0");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});

  const selectedChemical = chemicals.find((item) => item.id === itemId);
  const selectedEquipment = equipment.find((item) => item.id === itemId);
  const selectedItem = itemType === "chemical" ? selectedChemical : selectedEquipment;
  const options: SelectOption[] =
    itemType === "chemical"
      ? chemicals.map((item) => ({
          value: item.id,
          label: `${item.name} · ${quantityText(item.currentQuantity, item.unit)}`,
        }))
      : equipment.map((item) => ({
          value: item.id,
          label: `${item.name}${item.category ? ` · ${item.category}` : ""} · ${quantityText(item.currentQuantity, item.unit)}`,
        }));

  function close() {
    setErrors({});
    setItemType("chemical");
    setItemId("");
    setStudentName("");
    setStudentClass("");
    setQuantity("1");
    setPenaltyAmount("0");
    setNotes("");
    onClose();
  }

  function submit() {
    const parsed = breakageFormSchema.safeParse({
      itemType,
      itemId,
      studentName,
      studentClass,
      quantity,
      penaltyAmount,
      notes,
    });
    if (!parsed.success) {
      setErrors(issuesToErrors(parsed.error.issues));
      return;
    }
    const available = Number(selectedItem?.currentQuantity ?? 0);
    if (parsed.data.quantity > available) {
      setErrors({ quantity: `Maximum available quantity is ${available}.` });
      return;
    }
    if (!selectedItem) {
      setErrors({ itemId: "Choose an inventory item." });
      return;
    }
    const payload = {
      item_type: itemType,
      item_name: selectedItem.name,
      ...(itemType === "chemical" ? { chemical_id: itemId } : { equipment_id: itemId }),
      student_name: parsed.data.studentName,
      student_class: parsed.data.studentClass,
      quantity: parsed.data.quantity,
      penalty_amount: parsed.data.penaltyAmount,
      ...(parsed.data.notes.trim() ? { notes: parsed.data.notes.trim() } : {}),
    };
    setErrors({});
    onSubmit(payload);
  }

  return (
    <Modal transparent animationType="slide" visible={visible} onRequestClose={close}>
      <View className="flex-1 justify-end bg-overlay">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View className="max-h-[90%] rounded-t-3xl border border-border bg-background p-5">
            <ScrollView keyboardShouldPersistTaps="handled">
              <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-xl font-bold text-foreground">Log breakage</Text>
                <Pressable onPress={close} accessibilityRole="button">
                  <Text className="px-2 py-1 text-link">Close</Text>
                </Pressable>
              </View>
              <Text className="mb-2 text-sm font-medium text-muted-foreground">Item type</Text>
              <FilterChips
                accessibilityLabel="Breakage inventory type"
                options={[
                  { value: "chemical", label: "Chemical" },
                  { value: "equipment", label: "Equipment" },
                ]}
                selected={itemType}
                onChange={(value) => {
                  setItemType(value);
                  setItemId("");
                  setErrors({});
                }}
              />
              <OptionField
                label={itemType === "chemical" ? "Chemical" : "Equipment"}
                value={itemId}
                options={options}
                onChange={(value) => {
                  setItemId(value);
                  setErrors((current) => ({ ...current, itemId: "" }));
                }}
                placeholder={`Choose ${itemType}`}
              />
              {errors.itemId ? <Text className="-mt-3 mb-3 text-xs text-destructive-soft-foreground">{errors.itemId}</Text> : null}
              {selectedItem ? (
                <Card className="mb-3">
                  <Text className="font-semibold text-foreground">{selectedItem.name}</Text>
                  <Text className="mt-1 text-sm text-muted-foreground">
                    Available: {quantityText(selectedItem.currentQuantity, selectedItem.unit)}
                  </Text>
                </Card>
              ) : null}
              {loadingInventory ? (
                <ActivityIndicator className="mb-3" color={colors.primaryLight} />
              ) : null}
              {errorInventory ? (
                <Text className="mb-3 text-sm text-destructive-soft-foreground">{errorInventory}</Text>
              ) : null}
              <Input
                label="Student name"
                value={studentName}
                onChangeText={setStudentName}
                error={errors.studentName}
                maxLength={255}
              />
              <Input
                label="Student class"
                value={studentClass}
                onChangeText={setStudentClass}
                error={errors.studentClass}
                maxLength={50}
              />
              <Input
                label={`Quantity${selectedItem ? ` (max ${Number(selectedItem.currentQuantity)})` : ""}`}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="number-pad"
                error={errors.quantity}
              />
              <Input
                label="Penalty amount (TZS)"
                value={penaltyAmount}
                onChangeText={setPenaltyAmount}
                keyboardType="decimal-pad"
                error={errors.penaltyAmount}
              />
              <Input
                label="Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                multiline
                maxLength={4000}
                error={errors.notes}
              />
              <Text className="mb-4 text-xs text-muted-foreground">
                Inventory stock is deducted by the backend when the breakage is saved.
              </Text>
              <Button
                onPress={submit}
                loading={pending}
                disabled={loadingInventory || !selectedItem}
              >
                Log breakage
              </Button>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

function PaymentModal({
  breakage,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  breakage: Breakage | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (amount: number, note: string) => void;
}) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState("");
  const remaining = breakage
    ? Number(breakage.penaltyAmount) - Number(breakage.penaltyPaidAmount)
    : 0;

  function submit() {
    const parsed = paymentSchema.safeParse({ amount, note });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a valid payment amount.");
      return;
    }
    if (parsed.data.amount > remaining) {
      setFieldError(`Payment cannot exceed the remaining balance of ${formatTzs(remaining)}.`);
      return;
    }
    setFieldError("");
    onSubmit(parsed.data.amount, parsed.data.note.trim());
  }

  return (
    <Modal
      transparent
      animationType="fade"
      visible={breakage !== null}
      onRequestClose={onClose}
      onShow={() => {
        setAmount(remaining > 0 ? remaining.toFixed(2) : "");
        setNote("");
        setFieldError("");
      }}
    >
      <View className="flex-1 justify-center bg-overlay p-5">
        <Card>
          <Text className="mb-2 text-lg font-bold text-foreground">Record payment</Text>
          <Text className="mb-4 text-sm text-muted-foreground">
            Remaining balance: {formatTzs(remaining)}
          </Text>
          <Input
            label="Payment amount (TZS)"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            error={fieldError}
          />
          <Input
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            maxLength={500}
          />
          {error ? <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text> : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button className="flex-1" onPress={submit} loading={pending}>Save payment</Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}

function WaiveModal({
  breakage,
  pending,
  error,
  onClose,
  onSubmit,
}: {
  breakage: Breakage | null;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState("");

  function submit() {
    const parsed = waiverSchema.safeParse({ reason });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Enter a waiver reason.");
      return;
    }
    setFieldError("");
    onSubmit(parsed.data.reason);
  }

  return (
    <Modal
      transparent
      animationType="fade"
      visible={breakage !== null}
      onRequestClose={onClose}
      onShow={() => {
        setReason("");
        setFieldError("");
      }}
    >
      <View className="flex-1 justify-center bg-overlay p-5">
        <Card>
          <Text className="mb-2 text-lg font-bold text-foreground">Waive breakage</Text>
          <Text className="mb-4 text-sm text-muted-foreground">
            Waiving restores the linked item quantity where possible.
          </Text>
          <Input
            label="Reason (at least 10 characters)"
            value={reason}
            onChangeText={setReason}
            multiline
            maxLength={4000}
            error={fieldError}
          />
          {error ? <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text> : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button className="flex-1" variant="danger" onPress={submit} loading={pending}>
              Waive
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}

function BreakageStatusBadge({ status }: { status: BreakageStatus }) {
  const tone = status === "unpaid" ? "red" : status === "paid" ? "green" : "gray";
  return <Badge label={status[0].toUpperCase() + status.slice(1)} tone={tone} />;
}

function issuesToErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): FormErrors {
  const errors: FormErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}

function quantityText(value: string | number, unit: string): string {
  return `${Number(value).toLocaleString()} ${unit}`;
}

function formatTzs(value: string | number): string {
  return `TZS ${Number(value).toLocaleString("en-TZ", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
