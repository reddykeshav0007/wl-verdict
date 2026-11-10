import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { useMyVotes } from "@/hooks/use-my-votes";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { useMutation } from "convex/react";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

type VoteType = "W" | "L";

/**
 * One active vote per idea. Clicking the current verdict is a no-op, clicking
 * the other one switches it — both handled transactionally on the server.
 */
export function VoteButtons({
  ideaId,
  wVotes,
  lVotes,
  layout = "row",
}: {
  ideaId: Id<"ideas">;
  wVotes: number;
  lVotes: number;
  layout?: "row" | "stack";
}) {
  const { isAuthenticated } = useAuth();
  const { voteFor } = useMyVotes();
  const castVote = useMutation(api.votes.cast);
  const navigate = useNavigate();
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [pending, setPending] = useState<VoteType | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const current = voteFor(ideaId);

  const vote = async (voteType: VoteType) => {
    if (!isAuthenticated) {
      const returnTo = `${location.pathname}${location.search}`;
      navigate(`/auth?returnTo=${encodeURIComponent(returnTo)}`);
      return;
    }
    if (pending) return;
    setPending(voteType);
    try {
      const result = await castVote({ ideaId, voteType });
      setAnnouncement(
        result.changed
          ? voteType === "W"
            ? "Your verdict: W. Build it."
            : "Your verdict: L. Leave it."
          : `You already voted ${voteType}.`,
      );
    } catch (error) {
      toast.error(errorMessage(error, "Your vote didn't go through. Try again."));
    } finally {
      setPending(null);
    }
  };

  const total = wVotes + lVotes;

  const buttonClass = (type: VoteType) =>
    cn(
      "group/vote relative inline-flex h-9 items-center justify-center gap-1.5 rounded-md border px-3 text-[12px] transition-colors duration-200 disabled:opacity-70",
      layout === "stack" && "h-10 w-full px-4 text-[13px]",
      current === type
        ? type === "W"
          ? "border-win/40 bg-win-soft text-win"
          : "border-lose/40 bg-lose-soft text-lose"
        : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground",
    );

  return (
    <div
      className={cn(
        "flex gap-2",
        layout === "stack" ? "flex-col" : "flex-row",
      )}
    >
      <motion.button
        type="button"
        whileTap={reduceMotion ? undefined : { scale: 0.985 }}
        onClick={() => vote("W")}
        aria-pressed={current === "W"}
        aria-label="Vote W — It's a W"
        disabled={pending !== null}
        className={buttonClass("W")}
      >
        {pending === "W" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <span className="font-semibold tracking-wide">W</span>
        )}
        <span aria-hidden="true" className="opacity-35">
          —
        </span>
        <span>It&apos;s a W</span>
      </motion.button>

      <motion.button
        type="button"
        whileTap={reduceMotion ? undefined : { scale: 0.985 }}
        onClick={() => vote("L")}
        aria-pressed={current === "L"}
        aria-label="Vote L — It's an L"
        disabled={pending !== null}
        className={buttonClass("L")}
      >
        {pending === "L" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <span className="font-semibold tracking-wide">L</span>
        )}
        <span aria-hidden="true" className="opacity-35">
          —
        </span>
        <span>It&apos;s an L</span>
      </motion.button>

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
      {total === 0 && current && (
        <span className="sr-only">You cast the first vote.</span>
      )}
    </div>
  );
}
