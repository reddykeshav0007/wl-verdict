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
  compact = false,
  tone = "light",
}: {
  ideaId: Id<"ideas">;
  wVotes: number;
  lVotes: number;
  layout?: "row" | "stack";
  compact?: boolean;
  tone?: "light" | "dark";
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
  const dark = tone === "dark";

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

  const buttonClass = (type: VoteType) => {
    const selected = current === type;
    if (selected) {
      return type === "W"
        ? "border-win bg-win text-white"
        : "border-lose bg-lose text-white";
    }
    if (compact) {
      return cn(
        "border bg-transparent",
        dark
          ? "border-ivory/20 text-ivory/60 hover:border-ivory/55 hover:text-ivory"
          : "border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground",
        type === "W"
          ? "hover:border-win/60 hover:text-win"
          : "hover:border-lose/60 hover:text-lose",
      );
    }
    return cn(
      dark
        ? "border-ivory/20 bg-transparent text-ivory/65 hover:border-ivory/45 hover:text-ivory"
        : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground",
      type === "W"
        ? "hover:border-win/45 hover:text-win"
        : "hover:border-lose/45 hover:text-lose",
    );
  };

  return (
    <div
      className={cn(
        "flex",
        compact ? "gap-1.5" : "gap-2",
        layout === "stack" ? "flex-col" : "flex-row",
      )}
      role="group"
      aria-label="Cast your verdict"
    >
      <motion.button
        type="button"
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
        onClick={() => vote("W")}
        aria-pressed={current === "W"}
        aria-label="Vote W — It's a W"
        title="Vote W — build it"
        disabled={pending !== null}
        className={cn(
          "group/vote relative inline-flex items-center justify-center border font-medium transition-[background-color,border-color,color] duration-200 disabled:opacity-65",
          compact
            ? "h-10 min-w-[44px] px-2 font-display text-[13px] font-bold sm:h-8 sm:min-w-[34px]"
            : "h-10 gap-2 px-3.5 text-[12px]",
          layout === "stack" && !compact && "h-11 w-full justify-start px-4 text-[13px]",
          buttonClass("W"),
        )}
      >
        {pending === "W" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <span className="font-display text-[14px] font-bold tracking-[0.02em]">
            W
          </span>
        )}
        {!compact && (
          <>
            <span aria-hidden="true" className="opacity-30">
              /
            </span>
            <span>It&apos;s a W</span>
          </>
        )}
      </motion.button>

      <motion.button
        type="button"
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
        onClick={() => vote("L")}
        aria-pressed={current === "L"}
        aria-label="Vote L — It's an L"
        title="Vote L — leave it"
        disabled={pending !== null}
        className={cn(
          "group/vote relative inline-flex items-center justify-center border font-medium transition-[background-color,border-color,color] duration-200 disabled:opacity-65",
          compact
            ? "h-10 min-w-[44px] px-2 font-display text-[13px] font-bold sm:h-8 sm:min-w-[34px]"
            : "h-10 gap-2 px-3.5 text-[12px]",
          layout === "stack" && !compact && "h-11 w-full justify-start px-4 text-[13px]",
          buttonClass("L"),
        )}
      >
        {pending === "L" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <span className="font-display text-[14px] font-bold tracking-[0.02em]">
            L
          </span>
        )}
        {!compact && (
          <>
            <span aria-hidden="true" className="opacity-30">
              /
            </span>
            <span>It&apos;s an L</span>
          </>
        )}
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
