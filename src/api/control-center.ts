import { api } from "@/api/axios";

export const controlCenterApi = {
  overview: () => api.get("/control-center/overview"),
  schools: (params: Record<string, string | number | undefined>) =>
    api.get("/control-center/schools", { params }),
  school: (id: string) => api.get(`/control-center/schools/${encodeURIComponent(id)}`),
  createSchool: (payload: Record<string, unknown>) =>
    api.post("/control-center/schools", payload),
  updateSubscription: (id: string, payload: Record<string, unknown>) =>
    api.patch(`/control-center/schools/${encodeURIComponent(id)}/subscription`, payload),
  lockSchool: (id: string) =>
    api.post(`/control-center/schools/${encodeURIComponent(id)}/lock`),
  unlockSchool: (id: string) =>
    api.post(`/control-center/schools/${encodeURIComponent(id)}/unlock`),
  deactivateSchool: (id: string) =>
    api.delete(`/control-center/schools/${encodeURIComponent(id)}`),
  deans: (params: Record<string, string | number | undefined>) =>
    api.get("/control-center/deans", { params }),
  updateDeanStatus: (id: string, status: string) =>
    api.patch(`/control-center/deans/${encodeURIComponent(id)}/status`, { status }),
  resetDeanPassword: (id: string) =>
    api.post(`/control-center/deans/${encodeURIComponent(id)}/reset-password`),
  users: (params: Record<string, string | number | undefined>) =>
    api.get("/control-center/users", { params }),
  updateUserStatus: (id: string, status: string) =>
    api.patch(`/control-center/users/${encodeURIComponent(id)}/status`, { status }),
  resetUserPassword: (id: string) =>
    api.post(`/control-center/users/${encodeURIComponent(id)}/reset-password`),
  subscriptions: (params: Record<string, string | number | undefined>) =>
    api.get("/control-center/subscriptions", { params }),
  auditLogs: (params: Record<string, string | number | undefined>) =>
    api.get("/control-center/audit-logs", { params }),
};
