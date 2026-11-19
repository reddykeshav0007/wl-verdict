/** Extract a user-safe error message without depending on ConvexError. */
export function errorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    "data" in error &&
    typeof (error as { data?: unknown }).data === "string" &&
    (error as { data: string }).data.trim()
  ) {
    return (error as { data: string }).data;
  }
  if (error instanceof Error && error.message) {
    if (error.message.includes("Not authenticated")) return "Sign in to continue.";
    return error.message;
  }
  return fallback;
}
