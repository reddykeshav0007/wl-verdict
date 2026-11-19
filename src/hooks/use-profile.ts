import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";

export type UserProfile = {
  username: string;
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  _creationTime: number;
  updatedAt: number;
};

export function useProfile() {
  const { isAuthenticated, isLoading: authLoading, getToken, user } = useAuth();
  const userId = user?._id ?? null;
  const [state, setState] = useState<{
    forUserId: string | null;
    profile: UserProfile | null;
  }>({
    forUserId: null,
    profile: null,
  });

  const refreshProfile = useCallback(async () => {
    if (!isAuthenticated || !userId) return;
    try {
      const data = await apiJson<UserProfile | null>("/api/profile", {
        getToken,
      });
      setState({ forUserId: userId, profile: data });
    } catch {
      setState((prev) =>
        prev.forUserId === userId ? prev : { forUserId: userId, profile: null },
      );
    }
  }, [isAuthenticated, userId, getToken]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !userId) return;
    let active = true;
    const fetchCurrent = async () => {
      try {
        const data = await apiJson<UserProfile | null>("/api/profile", {
          getToken,
        });
        if (active) {
          setState({ forUserId: userId, profile: data });
        }
      } catch {
        if (active) {
          setState({ forUserId: userId, profile: null });
        }
      }
    };
    void fetchCurrent();
    const onChange = () => {
      void fetchCurrent();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [authLoading, isAuthenticated, userId, getToken]);

  const profile =
    isAuthenticated && userId && state.forUserId === userId
      ? state.profile
      : null;
  const loading =
    Boolean(isAuthenticated) && Boolean(userId) && state.forUserId !== userId;

  return {
    profile,
    isLoading: authLoading || loading,
    refreshProfile,
  };
}
