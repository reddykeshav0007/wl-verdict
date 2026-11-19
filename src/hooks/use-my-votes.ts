import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { useCallback, useEffect, useMemo, useState } from "react";

export type VoteMap = Record<string, "W" | "L">;

export type RecentVoteItem = {
  ideaId: string;
  voteType: "W" | "L";
  votedAt: number;
  ideaTitle: string;
  ideaSlug: string;
  ideaCategory: string;
};

export function useMyVotes() {
  const { isAuthenticated, isLoading: authLoading, getToken, user } = useAuth();
  const userId = user?._id ?? null;
  const [state, setState] = useState<{
    forUserId: string | null;
    votes: VoteMap;
    recentVotes: RecentVoteItem[];
  }>({
    forUserId: null,
    votes: {},
    recentVotes: [],
  });

  const refreshVotes = useCallback(async () => {
    if (!isAuthenticated || !userId) return;
    try {
      const data = await apiJson<{
        votesMap: VoteMap;
        recentVotes: RecentVoteItem[];
      }>("/api/votes/mine", { getToken });
      setState({
        forUserId: userId,
        votes: data.votesMap ?? {},
        recentVotes: data.recentVotes ?? [],
      });
    } catch {
      // Keep prior vote map on transient failure
    }
  }, [isAuthenticated, userId, getToken]);

  useEffect(() => {
    if (authLoading || !isAuthenticated || !userId) return;
    let active = true;
    const fetchCurrent = async () => {
      try {
        const data = await apiJson<{
          votesMap: VoteMap;
          recentVotes: RecentVoteItem[];
        }>("/api/votes/mine", { getToken });
        if (active) {
          setState({
            forUserId: userId,
            votes: data.votesMap ?? {},
            recentVotes: data.recentVotes ?? [],
          });
        }
      } catch {
        // Ignore transient network errors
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

  const active = Boolean(isAuthenticated && userId && state.forUserId === userId);
  const votes = useMemo(
    () => (active ? state.votes : {}),
    [active, state.votes],
  );
  const recentVotes = active ? state.recentVotes : [];

  const voteFor = useCallback(
    (ideaId: string): "W" | "L" | undefined => votes[ideaId],
    [votes],
  );

  return {
    votes,
    recentVotes,
    isLoading: Boolean(isAuthenticated) && Boolean(userId) && state.forUserId !== userId,
    voteFor,
    refreshVotes,
  };
}
