import { useAuth } from "@/hooks/use-auth";
import { useMyVotes } from "@/hooks/use-my-votes";
import { apiJson, notifyLedgerChanged } from "@/lib/api";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

type VoteType = "W" | "L";

export function VoteButtons({
  ideaId,
  wVotes,
  lVotes,
  layout = "row",
  compact = false,
}: {
  ideaId: string;
  wVotes: number;
  lVotes: number;
  layout?: "row" | "stack";
  compact?: boolean;
  tone?: "light" | "dark";
}) {
  const { isAuthenticated, getToken } = useAuth();
  const { voteFor } = useMyVotes();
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
      const result = await apiJson<{ voteType: VoteType | null }>("/api/votes", {
        method: "POST",
        getToken,
        body: { ideaId, voteType },
      });
      notifyLedgerChanged();
      setAnnouncement(
        result.voteType
          ? `Your verdict: ${result.voteType}.`
          : "Your vote was cleared.",
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Your vote didn't go through.",
      );
    } finally {
      setPending(null);
    }
  };

  const total = wVotes + lVotes;

  const buttonClass = (type: VoteType) => {
    const selected = current === type;
    if (selected) {
      return type === "W"
        ? "border-[#4caf78]/70 bg-[#102219] text-[#4caf78]"
        : "border-[#e36d6d]/70 bg-[#261515] text-[#e36d6d]";
    }
    return cn(
      "border-[#222222] bg-black text-[#a1a1a1] hover:bg-[#111111]",
      type === "W"
        ? "hover:border-[#4caf78]/50 hover:text-[#4caf78]"
        : "hover:border-[#e36d6d]/50 hover:text-[#e36d6d]",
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
        aria-label="Vote W — Build it"
        title="Vote W — Build it"
        disabled={pending !== null}
        className={cn(
          "inline-flex items-center justify-center rounded-[6px] border font-medium transition-colors duration-150 disabled:opacity-50",
          compact
            ? "h-9 min-w-[42px] px-2.5 text-[13px] font-semibold sm:h-8 sm:min-w-[38px]"
            : "h-11 gap-2 px-4 text-[13px]",
          layout === "stack" && !compact && "w-full justify-between px-4",
          buttonClass("W"),
        )}
      >
        <span className="flex items-center gap-2">
          {pending === "W" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <span className="font-semibold tracking-[-0.01em]">W</span>
          )}
          {!compact && <span className="font-normal text-inherit/80">Build it</span>}
        </span>
        {!compact && layout === "stack" && (
          <span className="font-mono text-[11px] opacity-60">
            {current === "W" ? "Selected" : "Vote W"}
          </span>
        )}
      </motion.button>

      <motion.button
        type="button"
        whileTap={reduceMotion ? undefined : { scale: 0.97 }}
        onClick={() => vote("L")}
        aria-pressed={current === "L"}
        aria-label="Vote L — Leave it"
        title="Vote L — Leave it"
        disabled={pending !== null}
        className={cn(
          "inline-flex items-center justify-center rounded-[6px] border font-medium transition-colors duration-150 disabled:opacity-50",
          compact
            ? "h-9 min-w-[42px] px-2.5 text-[13px] font-semibold sm:h-8 sm:min-w-[38px]"
            : "h-11 gap-2 px-4 text-[13px]",
          layout === "stack" && !compact && "w-full justify-between px-4",
          buttonClass("L"),
        )}
      >
        <span className="flex items-center gap-2">
          {pending === "L" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <span className="font-semibold tracking-[-0.01em]">L</span>
          )}
          {!compact && <span className="font-normal text-inherit/80">Leave it</span>}
        </span>
        {!compact && layout === "stack" && (
          <span className="font-mono text-[11px] opacity-60">
            {current === "L" ? "Selected" : "Vote L"}
          </span>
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
