import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

export type ThemePreference = "system" | "light" | "dark";

const THEME_STORAGE_KEY = "smarttech.theme";

function isThemePreference(value: string | null): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

interface ThemeState {
  preference: ThemePreference;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setPreference: (preference: ThemePreference) => Promise<void>;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: "dark",
  isHydrated: false,

  hydrate: async () => {
    try {
      const saved = await AsyncStorage.getItem(THEME_STORAGE_KEY);
      if (isThemePreference(saved)) set({ preference: saved });
    } finally {
      set({ isHydrated: true });
    }
  },

  setPreference: async (preference) => {
    await AsyncStorage.setItem(THEME_STORAGE_KEY, preference);
    set({ preference });
  },
}));
