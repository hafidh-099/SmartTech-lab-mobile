export type UserRole = "dean" | "technician" | "teacher" | "super_admin";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  schoolId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: Omit<AuthUser, "email"> & { email?: string };
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}
