import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import { queryClient } from "@/lib/query-client";
import { useAuthStore } from "@/store/auth.store";
import type { ApiEnvelope, AuthTokens } from "@/types/auth";

declare module "axios" {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

const baseURL =
  process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000/api/v1";
let refreshPromise: Promise<AuthTokens> | null = null;

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => {
    const body: unknown = response.data;
    if (
      typeof body === "object" &&
      body !== null &&
      "success" in body &&
      "data" in body
    ) {
      response.data = (body as ApiEnvelope<unknown>).data;
    }
    return response;
  },
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retry ||
      original.url?.includes("/auth/login") ||
      original.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    original._retry = true;
    const { refreshToken } = useAuthStore.getState();
    if (!refreshToken) {
      await endSession();
      return Promise.reject(error);
    }

    try {
      if (!refreshPromise) {
        refreshPromise = refreshTokens(refreshToken).finally(() => {
          refreshPromise = null;
        });
      }
      const tokens = await refreshPromise;
      await useAuthStore.getState().updateTokens(tokens);
      original.headers.Authorization = `Bearer ${tokens.accessToken}`;
      return await api(original);
    } catch (refreshError) {
      await endSession();
      return Promise.reject(refreshError);
    }
  },
);

async function refreshTokens(refreshToken: string): Promise<AuthTokens> {
  const response = await axios.post<ApiEnvelope<AuthTokens> | AuthTokens>(
    `${baseURL}/auth/refresh`,
    { refreshToken },
  );
  const body = response.data;
  return typeof body === "object" && body !== null && "data" in body
    ? (body as ApiEnvelope<AuthTokens>).data
    : (body as AuthTokens);
}

async function endSession(): Promise<void> {
  try {
    await useAuthStore.getState().clearSession();
  } finally {
    queryClient.clear();
  }
}
