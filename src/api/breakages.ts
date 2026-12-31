import { api } from "@/api/axios";

export type BreakageStatus = "unpaid" | "paid" | "waived";
export type BreakageItemType = "chemical" | "equipment" | "glassware";

export interface Breakage {
  id: string;
  itemType: BreakageItemType;
  chemicalId: string | null;
  equipmentId: string | null;
  itemName: string;
  studentName: string;
  studentClass: string;
  quantity: number;
  penaltyAmount: string | number;
  penaltyPaidAmount: string | number;
  paidAt: string | null;
  waivedAt: string | null;
  waiverReason: string | null;
  status: BreakageStatus;
  notes: string | null;
  createdAt: string;
  loggedBy?: { id: string; fullName: string } | null;
  waivedBy?: { id: string; fullName: string } | null;
}

export interface BreakagesPage {
  data: Breakage[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface BreakagesParams {
  page: number;
  limit: number;
  status?: BreakageStatus;
  itemType?: "chemical" | "equipment";
}

export interface BreakagesSummary {
  totalPenalties: number;
  totalPaid: number;
  totalUnpaid: number;
  totalWaived: number;
  countByStatus: Record<BreakageStatus, number>;
}

export async function listBreakages(
  params: BreakagesParams,
): Promise<BreakagesPage> {
  const { data } = await api.get<BreakagesPage>("/breakages", { params });
  return data;
}

export async function getBreakagesSummary(): Promise<BreakagesSummary> {
  const { data } = await api.get<BreakagesSummary>("/breakages/summary");
  return data;
}

export async function createBreakage(payload: {
  item_type: "chemical" | "equipment";
  item_name: string;
  chemical_id?: string;
  equipment_id?: string;
  student_name: string;
  student_class: string;
  quantity: number;
  penalty_amount: number;
  notes?: string;
}): Promise<Breakage> {
  const { data } = await api.post<Breakage>("/breakages", payload);
  return data;
}

export async function payBreakage({
  id,
  amount,
  note,
}: {
  id: string;
  amount: number;
  note?: string;
}): Promise<Breakage> {
  const { data } = await api.patch<Breakage>(
    `/breakages/${encodeURIComponent(id)}/pay`,
    { amount, ...(note ? { note } : {}) },
  );
  return data;
}

export async function waiveBreakage({
  id,
  reason,
}: {
  id: string;
  reason: string;
}): Promise<Breakage> {
  const { data } = await api.patch<Breakage>(
    `/breakages/${encodeURIComponent(id)}/waive`,
    { reason },
  );
  return data;
}
