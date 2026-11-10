import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import type { Id } from "@/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useMemo } from "react";

export type VoteMap = Record<string, "W" | "L">;

/** One subscription for every card on the page. */
export function useMyVotes() {
  const { isAuthenticated } = useAuth();
  const votes = useQuery(api.votes.mine, isAuthenticated ? {} : "skip");

  const map = useMemo<VoteMap>(() => {
    const next: VoteMap = {};
    for (const vote of votes ?? []) {
      next[vote.ideaId] = vote.voteType;
    }
    return next;
  }, [votes]);

  return {
    votes: map,
    isLoading: isAuthenticated && votes === undefined,
    voteFor: (ideaId: Id<"ideas"> | string) => map[ideaId],
  };
}
