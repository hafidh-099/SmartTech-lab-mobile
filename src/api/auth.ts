import { api } from "@/api/axios";
import type { LoginResponse } from "@/types/auth";
import axios from "axios";

export async function login(email: string, password: string) {
  const { data } = await api.post<LoginResponse>("/auth/login", {
    email,
    password,
  });
  return {
    ...data,
    user: { ...data.user, email: data.user.email ?? email },
  };
}

export function authErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    if (!error.response || (status !== undefined && status >= 500)) {
      return "Unable to reach server. Check your connection.";
    }

    const body: unknown = error.response?.data;
    if (typeof body === "object" && body !== null) {
      const payload = body as {
        error?: { message?: unknown };
        message?: unknown;
      };
      const message = payload.error?.message ?? payload.message;
      if (typeof message === "string") {
        if (
          status === 401 &&
          /invalid email or password/i.test(message)
        ) {
          return "Invalid email or password";
        }
        return message;
      }
      if (Array.isArray(message)) {
        return message.filter((item): item is string => typeof item === "string").join("; ");
      }
    }
    if (status === 401) return "Invalid email or password";
  }
  return "Unable to reach server. Check your connection.";
}
