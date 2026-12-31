import { create } from "zustand";

type ToastTone = "success" | "error";

interface ToastState {
  message: string | null;
  tone: ToastTone;
  show: (message: string, tone: ToastTone) => void;
  dismiss: () => void;
}

let dismissalTimer: ReturnType<typeof setTimeout> | undefined;

export const useToastStore = create<ToastState>((set) => ({
  message: null,
  tone: "success",
  show: (message, tone) => set({ message, tone }),
  dismiss: () => set({ message: null }),
}));

export function showToast(message: string, tone: ToastTone = "success") {
  if (dismissalTimer) clearTimeout(dismissalTimer);
  useToastStore.getState().show(message, tone);
  dismissalTimer = setTimeout(() => {
    useToastStore.getState().dismiss();
    dismissalTimer = undefined;
  }, 3500);
}
