import { useAuth } from "@/hooks/use-auth";
import { useMyVotes } from "@/hooks/use-my-votes";
import { apiJson, notifyLedgerChanged } from "@/lib/api";
import { cn } from "@/lib/utils";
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
        ? "border-win bg-win text-white"
        : "border-lose bg-lose text-white";
    }
    return cn(
      "border border-border bg-background text-muted-foreground",
      type === "W"
        ? "hover:border-win-border hover:bg-win-soft hover:text-win"
        : "hover:border-lose-border hover:bg-lose-soft hover:text-lose",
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
      <button
        type="button"
        onClick={() => vote("W")}
        aria-pressed={current === "W"}
        aria-label="Vote W — It's a W"
        title="Vote W — build it"
        disabled={pending !== null}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 disabled:opacity-60",
          compact
            ? "h-9 min-w-[40px] px-2.5 text-[13px] font-semibold sm:h-8 sm:min-w-[36px]"
            : "h-10 gap-2 px-4 text-[13.5px]",
          layout === "stack" &&
            !compact &&
            "h-10 w-full justify-between px-4 text-[13.5px]",
          buttonClass("W"),
        )}
      >
        <span className="flex items-center gap-2">
          {pending === "W" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <span className="font-semibold">W</span>
          )}
          {!compact && <span>Build it</span>}
        </span>
        {!compact && layout === "stack" && (
          <span className="text-[12px] opacity-70">It&apos;s a W</span>
        )}
      </button>

      <button
        type="button"
        onClick={() => vote("L")}
        aria-pressed={current === "L"}
        aria-label="Vote L — It's an L"
        title="Vote L — leave it"
        disabled={pending !== null}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors duration-150 disabled:opacity-60",
          compact
            ? "h-9 min-w-[40px] px-2.5 text-[13px] font-semibold sm:h-8 sm:min-w-[36px]"
            : "h-10 gap-2 px-4 text-[13.5px]",
          layout === "stack" &&
            !compact &&
            "h-10 w-full justify-between px-4 text-[13.5px]",
          buttonClass("L"),
        )}
      >
        <span className="flex items-center gap-2">
          {pending === "L" ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <span className="font-semibold">L</span>
          )}
          {!compact && <span>Leave it</span>}
        </span>
        {!compact && layout === "stack" && (
          <span className="text-[12px] opacity-70">It&apos;s an L</span>
        )}
      </button>

      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
      {total === 0 && current && (
        <span className="sr-only">You cast the first vote.</span>
      )}
    </div>
  );
}
