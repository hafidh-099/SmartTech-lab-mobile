import { api } from "@/api/axios";

export type ChemicalStatus = "safe" | "low" | "critical" | "expired";
export type EquipmentStatus =
  | ChemicalStockStatus
  | "operational"
  | "maintenance"
  | "broken"
  | "retired";
export type ChemicalStockStatus = "safe" | "low" | "critical";

export interface InventoryMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface InventoryPage<T> {
  data: T[];
  meta: InventoryMeta;
}

export interface InventoryLog {
  id: string;
  action: string;
  quantity: string | number;
  reason: string | null;
  referenceType?: string | null;
  createdAt: string;
  user?: { fullName?: string | null } | null;
}

export interface Chemical {
  id: string;
  name: string;
  formula: string | null;
  unit: string;
  currentQuantity: string | number;
  minThreshold: string | number;
  expiryDate: string | null;
  status: ChemicalStatus;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  inventoryLogs?: InventoryLog[];
}

export interface Equipment {
  id: string;
  name: string;
  serialNumber: string | null;
  category: string | null;
  lastServiceDate: string | null;
  nextServiceDate: string | null;
  currentQuantity: string | number;
  minThreshold: string | number;
  unit: string;
  status: EquipmentStatus;
  createdAt?: string;
  updatedAt?: string;
  serviceLogs?: InventoryLog[];
}

export interface ChemicalListParams {
  page: number;
  limit: number;
  includeInactive: boolean;
  status: ChemicalStatus | "all";
}

export interface EquipmentListParams {
  page: number;
  limit: number;
  search: string;
  status: EquipmentStatus | "all";
}

export async function listChemicals(
  params: ChemicalListParams,
): Promise<InventoryPage<Chemical>> {
  const { data } = await api.get<InventoryPage<Chemical>>("/chemicals", {
    params: {
      page: params.page,
      limit: params.limit,
      includeInactive: params.includeInactive,
      ...(params.status === "all" ? {} : { status: params.status }),
    },
  });
  return data;
}

export async function getChemical(id: string): Promise<Chemical> {
  const { data } = await api.get<Chemical>(`/chemicals/${encodeURIComponent(id)}`);
  return data;
}

export async function createChemical(payload: {
  name: string;
  formula?: string | null;
  unit: string;
  currentQuantity: number;
  minThreshold: number;
  expiryDate: string | null;
}): Promise<Chemical> {
  const { data } = await api.post<Chemical>("/chemicals", payload);
  return data;
}

export async function updateChemical({
  id,
  payload,
}: {
  id: string;
  payload: {
    name: string;
    formula?: string | null;
    unit: string;
    min_threshold: number;
    expiry_date: string | null;
  };
}): Promise<Chemical> {
  const { data } = await api.patch<Chemical>(
    `/chemicals/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function restockChemical({
  id,
  quantity,
  reason,
}: {
  id: string;
  quantity: number;
  reason: string;
}): Promise<Chemical> {
  const { data } = await api.post<Chemical>(
    `/chemicals/${encodeURIComponent(id)}/restock`,
    { quantity, reason },
  );
  return data;
}

export async function deactivateChemical(id: string): Promise<Chemical> {
  const { data } = await api.delete<Chemical>(`/chemicals/${encodeURIComponent(id)}`);
  return data;
}

export async function listEquipment(
  params: EquipmentListParams,
): Promise<InventoryPage<Equipment>> {
  const { data } = await api.get<InventoryPage<Equipment>>("/equipment", {
    params: {
      page: params.page,
      limit: params.limit,
      ...(params.search ? { search: params.search } : {}),
      ...(params.status === "all" ? {} : { status: params.status }),
    },
  });
  return data;
}

export async function getEquipment(id: string): Promise<Equipment> {
  const { data } = await api.get<Equipment>(`/equipment/${encodeURIComponent(id)}`);
  return data;
}

export async function createEquipment(payload: {
  name: string;
  serialNumber?: string | null;
  category?: string;
  currentQuantity: number;
  minThreshold: number;
  unit: string;
  lastServiceDate: string | null;
  nextServiceDate: string | null;
}): Promise<Equipment> {
  const { data } = await api.post<Equipment>("/equipment", payload);
  return data;
}

export async function updateEquipment({
  id,
  payload,
}: {
  id: string;
  payload: {
    name: string;
    serialNumber?: string | null;
    category?: string;
    currentQuantity: number;
    minThreshold: number;
    unit: string;
    lastServiceDate: string | null;
    nextServiceDate: string | null;
    status: EquipmentStatus;
  };
}): Promise<Equipment> {
  const { data } = await api.patch<Equipment>(
    `/equipment/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
}

export async function adjustEquipment({
  id,
  action,
  quantity,
  reason,
}: {
  id: string;
  action: "in" | "out" | "adjust" | "restock";
  quantity: number;
  reason?: string;
}): Promise<Equipment> {
  const { data } = await api.patch<Equipment>(
    `/equipment/${encodeURIComponent(id)}/adjust-quantity`,
    {
      action,
      quantity,
      reason,
      referenceType: "manual",
    },
  );
  return data;
}

export async function recordEquipmentService({
  id,
  servicedAt,
  notes,
  nextServiceDate,
}: {
  id: string;
  servicedAt: string;
  notes?: string;
  nextServiceDate?: string;
}): Promise<Equipment> {
  const { data } = await api.post<Equipment>(
    `/equipment/${encodeURIComponent(id)}/service`,
    { servicedAt, notes, nextServiceDate },
  );
  return data;
}
