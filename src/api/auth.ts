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
    const body: unknown = error.response?.data;
    if (typeof body === "object" && body !== null) {
      const payload = body as {
        error?: { message?: unknown };
        message?: unknown;
      };
      const message = payload.error?.message ?? payload.message;
      if (typeof message === "string") return message;
      if (Array.isArray(message)) {
        return message.filter((item): item is string => typeof item === "string").join("; ");
      }
    }
  }
  return error instanceof Error ? error.message : "Unable to sign in right now";
}
