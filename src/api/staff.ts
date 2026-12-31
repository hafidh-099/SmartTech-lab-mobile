import { api } from "@/api/axios";

export type StaffStatus = "active" | "pending" | "inactive";
export type StaffRole = "dean" | "technician" | "teacher";

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: StaffRole | "super_admin";
  status: StaffStatus;
  lastLoginAt: string | null;
}

export interface StaffPage {
  data: StaffMember[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface StaffParams {
  page: number;
  limit: number;
  search?: string;
  role?: StaffRole;
  status?: StaffStatus;
}

export interface Invitation {
  id: string;
  code: string;
  role: "technician" | "teacher";
  status: "active" | "revoked" | "expired";
  expiresAt: string;
  maxUses: number;
  usedCount: number;
}

export async function listStaff(params: StaffParams): Promise<StaffPage> {
  const { data } = await api.get<StaffPage>("/users", { params });
  return data;
}

export async function updateStaffStatus({
  userId,
  status,
}: {
  userId: string;
  status: "active" | "inactive";
}): Promise<unknown> {
  const { data } = await api.patch(
    `/users/${encodeURIComponent(userId)}/status`,
    { status },
  );
  return data;
}

export async function updateStaffRole({
  userId,
  role,
}: {
  userId: string;
  role: "technician" | "teacher";
}): Promise<unknown> {
  const { data } = await api.patch(
    `/users/${encodeURIComponent(userId)}/role`,
    { role },
  );
  return data;
}

export async function createStaffInvitation({
  role,
  expiresInDays,
}: {
  role: "technician" | "teacher";
  expiresInDays: number;
}): Promise<Invitation> {
  const { data } = await api.post<Invitation>("/invitations", {
    role,
    expiresInDays,
    maxUses: 1,
  });
  return data;
}
