import type { Chemical, Equipment } from "@/api/inventory";

export function chemicalBookingBlockReason(
  chemical: Pick<Chemical, "expiryDate" | "currentQuantity">,
  today = new Date(),
): "expired" | "expiring_soon" | "out_of_stock" | null {
  const expiry = chemical.expiryDate?.slice(0, 10);
  const todayKey = localDateKey(today);
  if (expiry && /^\d{4}-\d{2}-\d{2}$/.test(expiry)) {
    if (expiry < todayKey) return "expired";
    if (expiry <= addDays(todayKey, 30)) return "expiring_soon";
  }
  const quantity = Number(chemical.currentQuantity);
  return Number.isFinite(quantity) && quantity > 0 ? null : "out_of_stock";
}

export function equipmentBookingAvailable(equipment: Equipment): boolean {
  return (
    Number(equipment.currentQuantity) > 0 &&
    equipment.status !== "retired" &&
    equipment.status !== "broken"
  );
}

function localDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function addDays(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
