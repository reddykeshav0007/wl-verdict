import { type ClerkBackedAuthShape, useClerkAuthShape } from "@/hooks/use-clerk-auth";

export function useAuth(): ClerkBackedAuthShape {
  return useClerkAuthShape();
}
