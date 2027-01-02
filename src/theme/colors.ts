export type ThemeColorScheme = "light" | "dark";

const palettes = {
  light: {
    background: "#f4f6fb",
    surface: "#ffffff",
    surfaceRaised: "#f8fafc",
    border: "#dbe2ee",
    text: "#0f172a",
    textMuted: "#475569",
    primary: "#2563eb",
    primaryLight: "#1d4ed8",
    primaryForeground: "#ffffff",
    success: "#15803d",
    warning: "#92400e",
    danger: "#b91c1c",
  },
  dark: {
    background: "#0f172a",
    surface: "#1e293b",
    surfaceRaised: "#273449",
    border: "#334155",
    text: "#f8fafc",
    textMuted: "#94a3b8",
    primary: "#2563eb",
    primaryLight: "#60a5fa",
    primaryForeground: "#ffffff",
    success: "#22c55e",
    warning: "#fcd34d",
    danger: "#fca5a5",
  },
} as const;

const variables = {
  light: {
    "--background": "#f4f6fb",
    "--surface": "#ffffff",
    "--surface-2": "#f8fafc",
    "--border": "#dbe2ee",
    "--foreground": "#0f172a",
    "--muted-foreground": "#475569",
    "--primary": "#2563eb",
    "--primary-foreground": "#ffffff",
    "--primary-soft": "#dbeafe",
    "--primary-soft-foreground": "#1d4ed8",
    "--link": "#1d4ed8",
    "--success": "#15803d",
    "--success-foreground": "#ffffff",
    "--success-soft": "#dcfce7",
    "--success-soft-foreground": "#166534",
    "--warning": "#b45309",
    "--warning-foreground": "#ffffff",
    "--warning-soft": "#fef3c7",
    "--warning-soft-foreground": "#92400e",
    "--destructive": "#b91c1c",
    "--destructive-foreground": "#ffffff",
    "--destructive-soft": "#fee2e2",
    "--destructive-soft-foreground": "#b91c1c",
    "--ring": "#3b82f6",
    "--overlay": "rgba(0, 0, 0, 0.45)",
  },
  dark: {
    "--background": "#0f172a",
    "--surface": "#1e293b",
    "--surface-2": "#273449",
    "--border": "#334155",
    "--foreground": "#f8fafc",
    "--muted-foreground": "#94a3b8",
    "--primary": "#2563eb",
    "--primary-foreground": "#ffffff",
    "--primary-soft": "#172554",
    "--primary-soft-foreground": "#93c5fd",
    "--link": "#60a5fa",
    "--success": "#15803d",
    "--success-foreground": "#ffffff",
    "--success-soft": "#052e16",
    "--success-soft-foreground": "#86efac",
    "--warning": "#b45309",
    "--warning-foreground": "#ffffff",
    "--warning-soft": "#422006",
    "--warning-soft-foreground": "#fcd34d",
    "--destructive": "#b91c1c",
    "--destructive-foreground": "#ffffff",
    "--destructive-soft": "#450a0a",
    "--destructive-soft-foreground": "#fca5a5",
    "--ring": "#60a5fa",
    "--overlay": "rgba(0, 0, 0, 0.65)",
  },
} as const;

type Palette = (typeof palettes)["dark"];
let activePalette: ThemeColorScheme = "dark";

export const colors: Palette = new Proxy(palettes.dark, {
  get(_palette, property) {
    return Reflect.get(palettes[activePalette], property);
  },
});

export const themeVariables = variables;

export function setThemeColorScheme(scheme: ThemeColorScheme) {
  activePalette = scheme;
}
