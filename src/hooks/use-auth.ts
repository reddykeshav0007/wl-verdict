import { type ClerkBackedAuthShape, useClerkAuthShape } from "@/hooks/use-clerk-auth";

export function useAuth(): ClerkBackedAuthShape {
  const clerkAuth = useClerkAuthShape();

  return {
    isLoading: clerkAuth.isLoading,
    isAuthenticated: clerkAuth.isAuthenticated,
    user: clerkAuth.user,
    signOut: clerkAuth.signOut,
    signIn: clerkAuth.signIn,
    fetchConvexToken: clerkAuth.fetchConvexToken,
  };
}
