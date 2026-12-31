import { api } from "@/api/axios";

export type InvitationRole = "technician" | "teacher";
export type InvitationStatus = "active" | "revoked" | "expired";

export interface Invitation {
  id: string;
  code: string;
  role: InvitationRole;
  status: InvitationStatus;
  expiresAt: string;
  maxUses: number;
  usedCount: number;
  createdAt: string;
  createdBy?: { id: string; fullName: string } | null;
}

export interface InvitationsPage {
  data: Invitation[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface InvitationsParams {
  page: number;
  limit: number;
  status?: InvitationStatus;
}

export async function listInvitations(
  params: InvitationsParams,
): Promise<InvitationsPage> {
  const { data } = await api.get<InvitationsPage>("/invitations", { params });
  return data;
}

export async function createInvitation(payload: {
  role: InvitationRole;
  expiresInDays: number;
  maxUses: number;
}): Promise<Invitation> {
  const { data } = await api.post<Invitation>("/invitations", payload);
  return data;
}

export async function revokeInvitation(id: string): Promise<Invitation> {
  const { data } = await api.patch<Invitation>(
    `/invitations/${encodeURIComponent(id)}/revoke`,
  );
  return data;
}

export async function deleteInvitation(
  id: string,
): Promise<{ message: string }> {
  const { data } = await api.delete<{ message: string }>(
    `/invitations/${encodeURIComponent(id)}`,
  );
  return data;
}
