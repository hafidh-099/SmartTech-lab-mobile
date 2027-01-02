import { Text, View } from "react-native";
import { Badge } from "@/components/ui/Badge";
import { chemicalExpiryState, serviceDueState } from "@/lib/inventory-dates";

const STATUS_TONES: Record<string, "green" | "amber" | "red" | "gray"> = {
  safe: "green",
  active: "green",
  operational: "green",
  low: "amber",
  maintenance: "amber",
  critical: "red",
  expired: "red",
  broken: "red",
  inactive: "gray",
  retired: "gray",
};

export function StatusBadge({ status }: { status: string }) {
  const formatted = status.replaceAll("_", " ");
  const label = formatted[0]?.toUpperCase() + formatted.slice(1);
  const tone = STATUS_TONES[status.toLowerCase()] ?? "gray";
  return <Badge label={label} tone={tone} />;
}

export function ExpiryBadge({ expiryDate }: { expiryDate: string | null }) {
  const state = chemicalExpiryState(expiryDate);
  if (!state) return null;
  const label = state === "expired" ? "Expired" : "Expiring soon";
  return <Badge label={label} tone={state === "expired" ? "red" : "amber"} />;
}

export function ServiceDueBadge({ date }: { date: string | null }) {
  const state = serviceDueState(date);
  if (state === "none" || state === "scheduled") return null;
  const label = state === "overdue" ? "Service overdue" : "Service due soon";
  return <Badge label={label} tone={state === "overdue" ? "red" : "amber"} />;
}

export function QuantityDisplay({
  value,
  unit,
  label,
}: {
  value: string | number;
  unit: string;
  label?: string;
}) {
  return (
    <View>
      {label ? (
        <Text className="mb-1 text-xs text-muted-foreground">{label}</Text>
      ) : null}
      <Text className="font-semibold text-link">
        {Number(value).toLocaleString()} {unit}
      </Text>
    </View>
  );
}
