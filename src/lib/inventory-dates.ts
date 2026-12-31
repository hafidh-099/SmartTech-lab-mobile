export type ExpiryState = "expired" | "expiring-soon" | null;
export type ServiceDueState = "overdue" | "due-soon" | "scheduled" | "none";

function localDateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function chemicalExpiryState(
  expiryDate: string | null | undefined,
  today = localDateKey(new Date()),
): ExpiryState {
  if (!expiryDate) return null;
  const expiryKey = expiryDate.slice(0, 10);
  if (expiryKey < today) return "expired";
  const todayDate = new Date(`${today}T12:00:00`);
  todayDate.setDate(todayDate.getDate() + 30);
  return expiryKey <= localDateKey(todayDate) ? "expiring-soon" : null;
}

export function dateKeyInEAT(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Dar_es_Salaam",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function serviceDueState(
  value: string | null | undefined,
  today = dateKeyInEAT(),
): ServiceDueState {
  if (!value) return "none";
  const dateKey = value.slice(0, 10);
  if (dateKey < today) return "overdue";
  const daysUntil = Math.ceil(
    (Date.parse(`${dateKey}T12:00:00Z`) -
      Date.parse(`${today}T12:00:00Z`)) /
      86_400_000,
  );
  return daysUntil <= 14 ? "due-soon" : "scheduled";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export function formatDateInEAT(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-TZ", {
    timeZone: "Africa/Dar_es_Salaam",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function formatTimestampInEAT(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-TZ", {
        timeZone: "Africa/Dar_es_Salaam",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}
