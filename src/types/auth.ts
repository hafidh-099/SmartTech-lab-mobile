export type UserRole = "dean" | "technician" | "teacher" | "super_admin";

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  schoolId: string | null;
}

export interface ProfileResponse {
  user: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    role: UserRole;
    status: string;
    email_verified: boolean;
    last_login_at: string | null;
    created_at: string;
  };
  school: {
    id: string;
    school_code: string;
    name: string;
    region: string | null;
    district: string | null;
    subscription_status: string;
    license_expiry_date: string | null;
  } | null;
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
