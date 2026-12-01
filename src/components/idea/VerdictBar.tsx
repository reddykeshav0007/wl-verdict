import { formatCount, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Clean W/L proportional bar. When zero votes exist, renders a quiet empty
 * track without fabricating a 50/50 split.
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
  tone?: "light" | "dark";
  className?: string;
  showLabels?: boolean;
}) {
  const { w, l, total } = splitPercentages(wVotes, lVotes);
  const barHeight = size === "lg" ? "h-2" : "h-1.5";

  if (total === 0) {
    return (
      <div className={className}>
        {showLabels && (
          <div className="flex items-baseline justify-between text-[12px] text-muted-foreground">
            <span>Awaiting verdict</span>
            <span className="tabular-nums">0 votes</span>
          </div>
        )}
        <div
          className={cn(
            "w-full rounded-full bg-secondary",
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
              "font-semibold tabular-nums text-win",
              size === "lg" ? "text-[16px]" : "text-[13px]",
            )}
          >
            W {w}%
          </span>
          <span
            className={cn(
              "tabular-nums text-muted-foreground",
              size === "lg" ? "text-[12px]" : "text-[11.5px]",
            )}
          >
            {formatCount(total)} {total === 1 ? "vote" : "votes"}
          </span>
          <span
            className={cn(
              "font-semibold tabular-nums text-lose",
              size === "lg" ? "text-[16px]" : "text-[13px]",
            )}
          >
            L {l}%
          </span>
        </div>
      )}
      <div
        className={cn(
          "flex w-full overflow-hidden rounded-full bg-secondary",
          showLabels && (size === "lg" ? "mt-2.5" : "mt-2"),
          barHeight,
        )}
        role="img"
        aria-label={`${w}% W, ${l}% L from ${total} votes`}
      >
        {w > 0 && (
          <div
            className="bg-win transition-[width] duration-300 ease-out"
            style={{ width: `${w}%` }}
          />
        )}
        {w > 0 && l > 0 && (
          <span className="w-[2px] shrink-0 bg-background" aria-hidden="true" />
        )}
        {l > 0 && (
          <div
            className={cn(
              "bg-lose transition-[width] duration-300 ease-out",
              w > 0 ? "flex-1" : "w-full",
            )}
            style={w > 0 ? undefined : { width: `${l}%` }}
          />
        )}
      </div>
    </div>
  );
}
