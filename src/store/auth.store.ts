import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";
import { z } from "zod";
import type { AuthTokens, AuthUser } from "@/types/auth";

const ACCESS_TOKEN_KEY = "smarttech.access-token";
const REFRESH_TOKEN_KEY = "smarttech.refresh-token";
const USER_KEY = "smarttech.user";

const authUserSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string().default(""),
  phone: z.string().nullable().optional(),
  role: z.enum(["dean", "technician", "teacher", "super_admin"]),
  schoolId: z.string().nullable(),
});

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  loadSession: () => Promise<void>;
  setSession: (user: AuthUser, tokens: AuthTokens) => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => Promise<void>;
  updateTokens: (tokens: AuthTokens) => Promise<void>;
  clearSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,

  loadSession: async () => {
    const [accessToken, refreshToken, storedUser] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);

    let user: AuthUser | null = null;
    if (storedUser) {
      try {
        const parsed = authUserSchema.safeParse(JSON.parse(storedUser));
        if (parsed.success) user = parsed.data;
      } catch {
        user = null;
      }
    }

    if (!accessToken || !refreshToken || !user) {
      await Promise.all([
        SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
      ]);
      set({
        accessToken: null,
        refreshToken: null,
        user: null,
        isHydrated: true,
      });
      return;
    }

    set({ accessToken, refreshToken, user, isHydrated: true });
  },

  setSession: async (user, tokens) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
    ]);
    set({
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  },

  updateUser: async (updates) => {
    const user = get().user;
    if (!user) return;
    const updatedUser = { ...user, ...updates };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    set({ user: updatedUser });
  },

  updateTokens: async (tokens) => {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
    set({ ...tokens });
  },

  clearSession: async () => {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
        SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
        AsyncStorage.removeItem(USER_KEY),
      ]);
    } finally {
      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isHydrated: get().isHydrated,
      });
    }
  },
}));
