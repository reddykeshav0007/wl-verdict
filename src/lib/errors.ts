import { ConvexError } from "convex/values";

/** ConvexError carries a user-safe message in `data`. */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ConvexError) {
    if (typeof error.data === "string" && error.data.trim()) return error.data;
    return fallback;
  }
  if (error instanceof Error && error.message) {
    if (error.message.includes("Not authenticated")) return "Sign in to continue.";
    return error.message;
  }
  return fallback;
}
