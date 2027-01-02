import { api } from "@/api/axios";

export type SubscriptionStatus = "active" | "expired" | "locked";
export type SubscriptionState = SubscriptionStatus | "expiring_soon";
export type AdminUserStatus = "active" | "pending" | "inactive";
export type ManagedRole = "dean" | "technician" | "teacher";
export type ManagedRoleFilter = ManagedRole | "super_admin";

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export interface ManagedUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: ManagedRole | "super_admin";
  status: AdminUserStatus;
  lastLoginAt: string | null;
  schoolId: string | null;
  school?: { id: string; name: string; region: string | null; code: string } | null;
}

export interface School {
  id: string;
  name: string;
  schoolCode: string;
  email: string;
  phone: string | null;
  region: string | null;
  district: string | null;
  subscriptionStatus: SubscriptionStatus;
  licenseExpiryDate: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  dean?: ManagedUser | null;
  counts?: { users: number; chemicals: number; equipment: number; bookings: number };
}

export interface SchoolSubscription extends School {
  daysRemaining: number | null;
  computedState: SubscriptionState;
}

export interface SchoolDetail extends School {
  subscription: SchoolSubscription;
  staffSummary: {
    total: number;
    deans: number;
    technicians: number;
    teachers: number;
    chemicals: number;
    equipment: number;
    bookings: number;
  };
  recentAuditLogs: AuditLog[];
}

export interface AuditLog {
  id: string;
  schoolId: string | null;
  userId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user: { id: string; fullName: string; email: string } | null;
  school: { id: string; name: string } | null;
}

export interface ControlCenterOverview {
  totals: {
    schools: { active: number; expired: number; locked: number };
    users: {
      byRole: { dean: number; technician: number; teacher: number };
      byStatus: { active: number; pending: number; inactive: number };
    };
    chemicals: number;
    equipment: number;
    breakages: { unpaid: number; paid: number; waived: number };
    bookings: {
      pending: number;
      approved: number;
      rejected: number;
      completed: number;
      cancelled: number;
    };
    invitations: { active: number; expired: number };
  };
  recentActivity: AuditLog[];
  expiringSubscriptions: SchoolSubscription[];
  lockedOrExpiredSchools: number;
}

export interface SubscriptionsSummary {
  counts: { active: number; expired: number; locked: number; expiringSoon: number };
  expiringSoon: SchoolSubscription[];
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  subscription_status?: SubscriptionStatus;
  role?: ManagedRoleFilter;
  school_id?: string;
  expiring_within_days?: number;
  action?: string;
  entity?: string;
  from?: string;
  to?: string;
}

export interface CreateSchoolInput {
  name: string;
  region?: string;
  district?: string;
  email: string;
  phone?: string;
  subscription_status?: SubscriptionStatus;
  license_expiry_date?: string;
  dean_full_name?: string;
  dean_email?: string;
  dean_phone?: string;
}

export interface UpdateSchoolInput {
  name?: string;
  region?: string;
  district?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
}

export interface UpdateSubscriptionInput {
  subscription_status?: SubscriptionStatus;
  license_expiry_date?: string;
}

export interface CreateDeanInput {
  full_name: string;
  email: string;
  phone?: string;
}

export interface UpdateDeanInput {
  full_name?: string;
  email?: string;
  phone?: string;
}

export interface TemporaryPasswordResponse {
  message?: string;
  temporaryPassword?: string;
  dean?: ManagedUser;
  school?: School;
}

export const controlCenterApi = {
  overview: async () => (await api.get<ControlCenterOverview>("/control-center/overview")).data,
  schools: async (params: ListParams) =>
    (await api.get<Page<School>>("/control-center/schools", { params })).data,
  school: async (id: string) =>
    (await api.get<SchoolDetail>(`/control-center/schools/${encodeURIComponent(id)}`)).data,
  createSchool: async (payload: CreateSchoolInput) =>
    (await api.post<TemporaryPasswordResponse>("/control-center/schools", payload)).data,
  updateSchool: async ({ id, payload }: { id: string; payload: UpdateSchoolInput }) =>
    (await api.patch<School>(`/control-center/schools/${encodeURIComponent(id)}`, payload)).data,
  updateSubscription: async ({ id, payload }: { id: string; payload: UpdateSubscriptionInput }) =>
    (await api.patch<SchoolSubscription>(
      `/control-center/schools/${encodeURIComponent(id)}/subscription`,
      payload,
    )).data,
  lockSchool: async (id: string) =>
    (await api.post<School>(`/control-center/schools/${encodeURIComponent(id)}/lock`)).data,
  unlockSchool: async (id: string) =>
    (await api.post<School>(`/control-center/schools/${encodeURIComponent(id)}/unlock`)).data,
  deactivateSchool: async (id: string) =>
    (await api.delete<{ message: string }>(`/control-center/schools/${encodeURIComponent(id)}`)).data,
  deans: async (params: ListParams) =>
    (await api.get<Page<ManagedUser>>("/control-center/deans", { params })).data,
  createDean: async ({ schoolId, payload }: { schoolId: string; payload: CreateDeanInput }) =>
    (await api.post<TemporaryPasswordResponse>(
      `/control-center/schools/${encodeURIComponent(schoolId)}/dean`,
      payload,
    )).data,
  updateDean: async ({ id, payload }: { id: string; payload: UpdateDeanInput }) =>
    (await api.patch<ManagedUser>(`/control-center/deans/${encodeURIComponent(id)}`, payload)).data,
  updateDeanStatus: async ({ id, status }: { id: string; status: AdminUserStatus }) =>
    (await api.patch<ManagedUser>(`/control-center/deans/${encodeURIComponent(id)}/status`, { status })).data,
  deactivateDean: async (id: string) =>
    (await api.delete<{ message: string }>(`/control-center/deans/${encodeURIComponent(id)}`)).data,
  resetDeanPassword: async (id: string) =>
    (await api.post<TemporaryPasswordResponse>(
      `/control-center/deans/${encodeURIComponent(id)}/reset-password`,
    )).data,
  users: async (params: ListParams) =>
    (await api.get<Page<ManagedUser>>("/control-center/users", { params })).data,
  updateUserStatus: async ({ id, status }: { id: string; status: AdminUserStatus }) =>
    (await api.patch<ManagedUser>(`/control-center/users/${encodeURIComponent(id)}/status`, { status })).data,
  resetUserPassword: async (id: string) =>
    (await api.post<TemporaryPasswordResponse>(
      `/control-center/users/${encodeURIComponent(id)}/reset-password`,
    )).data,
  subscriptions: async (params: ListParams) =>
    (await api.get<Page<SchoolSubscription>>("/control-center/subscriptions", { params })).data,
  subscriptionsSummary: async () =>
    (await api.get<SubscriptionsSummary>("/control-center/subscriptions/summary")).data,
  auditLogs: async (params: ListParams) =>
    (await api.get<Page<AuditLog>>("/control-center/audit-logs", { params })).data,
};
