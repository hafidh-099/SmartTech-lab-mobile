import { showToast } from "@/store/toast.store";

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "status" in error.response &&
    typeof error.response.status === "number" &&
    error.response.status >= 500
  ) {
    return "A server error occurred. Please try again.";
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response
  ) {
    const body = error.response.data;
    if (typeof body === "object" && body !== null && "message" in body) {
      const message = body.message;
      if (typeof message === "string") return message;
      if (Array.isArray(message)) {
        const messages = message.filter(
          (item): item is string => typeof item === "string",
        );
        if (messages.length) return messages.join("\n");
      }
    }
  }
  return fallback;
}

export function showApiErrorToast(error: unknown, fallback: string): void {
  showToast(apiErrorMessage(error, fallback), "error");
}
