import { api } from "@/api/axios";

export type BookingStatus =
  "pending" | "approved" | "rejected" | "completed" | "cancelled";

export interface BookingItem {
  id?: string;
  chemicalId: string | null;
  equipmentId: string | null;
  quantity: string | number;
  unit: string;
  chemical?: {
    id: string;
    name: string;
    unit: string;
    currentQuantity?: string | number;
    expiryDate?: string | null;
  } | null;
  equipment?: {
    id: string;
    name: string;
    unit?: string;
    currentQuantity?: string | number;
    status?: string;
  } | null;
}

export interface Booking {
  id: string;
  title: string;
  topic: string;
  className: string;
  studentCount: number;
  description: string | null;
  startTime: string;
  endTime: string;
  priority: "normal" | "urgent";
  status: BookingStatus;
  rejectionReason: string | null;
  approvedAt?: string | null;
  approvedBy?: { id: string; fullName: string } | null;
  proposedStartTime: string | null;
  proposedEndTime: string | null;
  rescheduleNote?: string | null;
  rescheduleRequestedAt?: string | null;
  lab: { id: string; name: string; location?: string | null };
  teacher: { id: string; fullName: string; email?: string };
  items: BookingItem[];
  createdAt: string;
}

export interface BookingPage {
  data: Booking[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface BookingParams {
  page: number;
  limit: number;
  status?: BookingStatus;
}

export interface Lab {
  id: string;
  name: string;
  location: string | null;
  capacity: number | null;
  isActive: boolean;
}

export interface CreateBookingPayload {
  labId: string;
  title: string;
  topic: string;
  className: string;
  studentCount: number;
  description?: string;
  startTime: string;
  endTime: string;
  priority: "normal" | "urgent";
  items: {
    item_type: "chemical" | "equipment";
    item_id: string;
    quantity: number;
  }[];
}

export async function listBookings(
  params: BookingParams,
): Promise<BookingPage> {
  const { data } = await api.get<BookingPage>("/lab-bookings", { params });
  return data;
}

export async function getBooking(id: string): Promise<Booking> {
  const { data } = await api.get<Booking>(
    `/lab-bookings/${encodeURIComponent(id)}`,
  );
  return data;
}

export async function listLabs(): Promise<Lab[]> {
  const { data } = await api.get<Lab[]>("/labs");
  return data.filter((lab) => lab.isActive);
}

export async function createBooking(
  payload: CreateBookingPayload,
): Promise<Booking> {
  const { data } = await api.post<Booking>("/lab-bookings", payload);
  return data;
}

export async function cancelBooking({
  id,
  reason,
}: {
  id: string;
  reason: string;
}): Promise<Booking> {
  const { data } = await api.patch<Booking>(
    `/lab-bookings/${encodeURIComponent(id)}/cancel`,
    { reason },
  );
  return data;
}

export async function approveBooking({
  id,
  note,
}: {
  id: string;
  note?: string;
}): Promise<Booking> {
  const { data } = await api.patch<Booking>(
    `/lab-bookings/${encodeURIComponent(id)}/approve`,
    note ? { note } : {},
  );
  return data;
}

export async function rejectBooking({
  id,
  reason,
}: {
  id: string;
  reason: string;
}): Promise<Booking> {
  const { data } = await api.patch<Booking>(
    `/lab-bookings/${encodeURIComponent(id)}/reject`,
    { reason },
  );
  return data;
}

export async function completeBooking({
  id,
  deductInventory,
}: {
  id: string;
  deductInventory: boolean;
}): Promise<Booking> {
  const { data } = await api.patch<Booking>(
    `/lab-bookings/${encodeURIComponent(id)}/complete`,
    { deductInventory },
  );
  return data;
}
