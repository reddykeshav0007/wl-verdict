import { formatCount, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { motion, useReducedMotion } from "framer-motion";

/**
 * W/L split. With zero votes it says so plainly instead of drawing a 50/50 (or
 * 0%) result that doesn't exist.
 */
export function VerdictBar({
  wVotes,
  lVotes,
  size = "sm",
  className,
  showLabels = true,
}: {
  wVotes: number;
  lVotes: number;
  size?: "sm" | "lg";
  className?: string;
  showLabels?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const { w, l, total } = splitPercentages(wVotes, lVotes);
  const barHeight = size === "lg" ? "h-2" : "h-1.5";

  if (total === 0) {
    return (
      <div className={className}>
        {showLabels && (
          <div className="flex items-baseline justify-between text-[11px] text-muted-foreground">
            <span className="font-medium uppercase tracking-[0.14em]">
              No verdict yet
            </span>
            <span>0 votes</span>
          </div>
        )}
        <div
          className={cn(
            "w-full overflow-hidden rounded-full border border-border/80 bg-secondary/60",
            showLabels && "mt-2",
            barHeight,
          )}
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className={className}>
      {showLabels && (
      <div className="flex items-baseline justify-between gap-3">
        <span
          className={cn(
            "font-medium tabular-nums text-win",
            size === "lg" ? "text-sm" : "text-[11.5px]",
          )}
        >
          W {w}%
        </span>
        <span
          className={cn(
            "text-muted-foreground tabular-nums",
            size === "lg" ? "text-xs" : "text-[11px]",
          )}
        >
          {formatCount(total)} {total === 1 ? "vote" : "votes"}
        </span>
        <span
          className={cn(
            "font-medium tabular-nums text-lose",
            size === "lg" ? "text-sm" : "text-[11.5px]",
          )}
        >
          {l}% L
        </span>
      </div>
      )}
      <div
        className={cn(
          "flex w-full overflow-hidden rounded-full bg-secondary",
          showLabels && "mt-2",
          barHeight,
        )}
        role="img"
        aria-label={`${w}% W, ${l}% L from ${total} votes`}
      >
        <motion.div
          className="bg-win"
          initial={false}
          animate={{ width: `${w}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
          }
        />
        <motion.div
          className="bg-lose"
          initial={false}
          animate={{ width: `${l}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
          }
        />
      </div>
    </div>
  );
}
