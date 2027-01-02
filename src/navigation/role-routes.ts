import type { UserRole } from "@/types/auth";

type AppPath = `/(app)/${string}`;

export function homePath(role: UserRole | undefined): AppPath {
  if (role === "super_admin") return "/(app)/(superadmin)/home";
  if (role === "technician") return "/(app)/(technician)/dashboard";
  if (role === "teacher") return "/(app)/(teacher)/dashboard";
  if (role === "dean") return "/(app)/(dean)/dashboard";
  return "/(app)/super-admin";
}

export function rolePath(role: UserRole, page: string): AppPath {
  if (page === "chemicals" || page === "equipment") {
    return `/(app)/inventory/${page}`;
  }
  if (role === "technician") return `/(app)/(technician)/${page}`;
  if (role === "teacher") return `/(app)/(teacher)/${page}`;
  if (role === "dean") return `/(app)/(dean)/${page}`;
  return "/(app)/super-admin";
}
