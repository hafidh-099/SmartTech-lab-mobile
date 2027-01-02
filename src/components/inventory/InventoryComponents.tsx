import { useState } from "react";
import DateTimePicker, {
  DateTimePickerAndroid,
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatDate } from "@/lib/inventory-dates";
import { apiErrorMessage } from "@/lib/api-errors";
import { showToast } from "@/store/toast.store";
import { colors } from "@/theme/colors";

export function getApiErrorMessage(
  error: unknown,
  fallback = "The request could not be completed.",
): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "status" in error.response &&
    typeof error.response.status === "number" &&
    error.response.status >= 500
  ) {
    return "Internal server error";
  }
  return apiErrorMessage(error, fallback);
}

export function showInventoryErrorToast(
  error: unknown,
  fallback = "The request could not be completed.",
): void {
  showToast(getApiErrorMessage(error, fallback), "error");
}

export function InventoryError({
  error,
  onRetry,
}: {
  error: unknown;
  onRetry: () => void;
}) {
  return (
    <Card>
      <Text className="mb-2 font-semibold text-destructive-soft-foreground">Could not load inventory</Text>
      <Text className="mb-4 text-sm text-muted-foreground">
        {getApiErrorMessage(error)}
      </Text>
      <Button variant="secondary" onPress={onRetry}>Try again</Button>
    </Card>
  );
}

export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{ flexShrink: 0 }}
      className={`mr-2 h-10 shrink-0 items-center justify-center rounded-full border px-4 ${
        selected ? "border-primary bg-primary" : "border-border bg-surface"
      }`}
    >
      <Text className={selected ? "text-sm font-semibold text-primary-foreground" : "text-sm text-muted-foreground"}>
        {label}
      </Text>
    </Pressable>
  );
}

export function FilterChips<T extends string>({
  options,
  selected,
  onChange,
  accessibilityLabel,
}: {
  options: readonly { value: T; label: string }[];
  selected: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
}) {
  return (
    <View className="mb-3 h-11">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: "center" }}
        accessibilityLabel={accessibilityLabel}
      >
        {options.map((option) => (
          <FilterChip
            key={option.value}
            label={option.label}
            selected={selected === option.value}
            onPress={() => onChange(option.value)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-medium text-muted-foreground">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        onPress={() => setOpen(true)}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
      >
        <Text className="text-base text-foreground">{value}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 justify-center bg-overlay p-5" onPress={() => setOpen(false)}>
          <View className="rounded-2xl border border-border bg-surface p-4">
            <Text className="mb-2 text-lg font-bold text-foreground">{label}</Text>
            {options.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                onPress={() => {
                  onChange(option);
                  setOpen(false);
                }}
                className="min-h-12 flex-row items-center justify-between border-b border-border py-3 last:border-0"
              >
                <Text className={option === value ? "font-semibold text-link" : "text-foreground"}>
                  {option[0].toUpperCase() + option.slice(1)}
                </Text>
                {option === value ? <Ionicons name="checkmark" size={20} color={colors.primaryLight} /> : null}
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export const SelectField = ChoiceField;

export interface SelectOption {
  value: string;
  label: string;
}

export function OptionField({
  label,
  value,
  options,
  onChange,
  placeholder = "Select an option",
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label;
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-medium text-muted-foreground">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedLabel ?? placeholder}`}
        onPress={() => setOpen(true)}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-background px-4 py-3"
      >
        <Text className={selectedLabel ? "flex-1 text-base text-foreground" : "flex-1 text-base text-muted-foreground"}>
          {selectedLabel ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
      </Pressable>
      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <Pressable className="flex-1 justify-center bg-overlay p-5" onPress={() => setOpen(false)}>
          <View style={{ maxHeight: "80%" }} className="rounded-2xl border border-border bg-surface p-4">
            <Text className="mb-2 text-lg font-bold text-foreground">{label}</Text>
            <ScrollView>
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                  className="min-h-12 flex-row items-center justify-between border-b border-border py-3"
                >
                  <Text className={option.value === value ? "flex-1 font-semibold text-link" : "flex-1 text-foreground"}>
                    {option.label}
                  </Text>
                  {option.value === value ? <Ionicons name="checkmark" size={20} color={colors.primaryLight} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

function dateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseDate(value: string | null): Date {
  return value ? new Date(`${value.slice(0, 10)}T12:00:00`) : new Date();
}

export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
  required = false,
}: {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  minimumDate?: string;
  maximumDate?: string;
  error?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => parseDate(value));
  const minDate = minimumDate ? parseDate(minimumDate) : undefined;
  const maxDate = maximumDate ? parseDate(maximumDate) : undefined;

  function showPicker() {
    const initial = parseDate(value);
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value: initial,
        mode: "date",
        minimumDate: minDate,
        maximumDate: maxDate,
        onChange: (event: DateTimePickerEvent, selectedDate?: Date) => {
          if (event.type === "set" && selectedDate) onChange(dateKey(selectedDate));
        },
      });
      return;
    }
    setDraft(initial);
    setOpen(true);
  }

  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-medium text-muted-foreground">
        {label}{required ? " *" : ""}
      </Text>
      <View className={`min-h-12 flex-row items-center rounded-xl border bg-background px-4 ${
        error ? "border-destructive" : "border-border"
      }`}>
        <Pressable accessibilityRole="button" onPress={showPicker} className="flex-1 py-3">
          <Text className={value ? "text-base text-foreground" : "text-base text-muted-foreground"}>
            {value ? formatDate(value) : "Select date"}
          </Text>
        </Pressable>
        {value ? (
          <Pressable accessibilityRole="button" onPress={() => onChange(null)} className="py-2 pl-3">
            <Text className="text-sm text-muted-foreground">Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Text className="mt-1 text-xs text-destructive-soft-foreground">{error}</Text> : null}
      {Platform.OS === "ios" ? (
        <Modal transparent animationType="slide" visible={open} onRequestClose={() => setOpen(false)}>
          <View className="flex-1 justify-end bg-overlay">
            <View className="rounded-t-3xl bg-surface p-4">
              <View className="mb-2 flex-row justify-between">
                <Pressable onPress={() => setOpen(false)}>
                  <Text className="py-2 text-link">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    onChange(dateKey(draft));
                    setOpen(false);
                  }}
                >
                  <Text className="py-2 font-semibold text-link">Done</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={draft}
                mode="date"
                display="spinner"
                minimumDate={minDate}
                maximumDate={maxDate}
                onChange={(_event, selectedDate) => {
                  if (selectedDate) setDraft(selectedDate);
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

export const DatePickerField = DateField;

export function ConfirmInventoryAction({
  visible,
  title,
  message,
  confirmLabel,
  pending,
  error,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  pending: boolean;
  error?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <View className="flex-1 justify-center bg-overlay p-5">
        <Card>
          <Text className="mb-2 text-lg font-bold text-foreground">{title}</Text>
          <Text className="mb-5 text-muted-foreground">{message}</Text>
          {error ? <Text className="mb-3 text-sm text-destructive-soft-foreground">{error}</Text> : null}
          <View className="flex-row gap-3">
            <Button className="flex-1" variant="secondary" onPress={onCancel} disabled={pending}>
              Cancel
            </Button>
            <Button className="flex-1" variant="danger" onPress={onConfirm} loading={pending}>
              {confirmLabel}
            </Button>
          </View>
        </Card>
      </View>
    </Modal>
  );
}
