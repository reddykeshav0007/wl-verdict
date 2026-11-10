import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useMutation, useQuery } from "convex/react";
import { useEffect, useRef } from "react";

/**
 * Current user's public profile. The row is created on first authenticated
 * render so every account can vote, comment and own ideas immediately.
 */
export function useProfile() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const profile = useQuery(
    api.profiles.current,
    isAuthenticated ? {} : "skip",
  );
  const ensure = useMutation(api.profiles.ensure);
  const requested = useRef(false);

  useEffect(() => {
    if (!isAuthenticated) {
      requested.current = false;
      return;
    }
    if (profile === null && !requested.current) {
      requested.current = true;
      ensure({}).catch((error) => {
        console.warn("[W/L] Could not create profile:", error);
        requested.current = false;
      });
    }
  }, [isAuthenticated, profile, ensure]);

  return {
    profile: profile ?? null,
    isLoading: authLoading || (isAuthenticated && profile === undefined),
  };
}
