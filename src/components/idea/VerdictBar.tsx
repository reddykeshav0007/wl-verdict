import { formatCount, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { animate, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

function AnimatedPercent({ value }: { value: number }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const current = useRef(value);

  useEffect(() => {
    if (reduceMotion) return;
    const controls = animate(current.current, value, {
      duration: 0.6,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (next) => {
        current.current = next;
        setDisplay(Math.round(next));
      },
    });
    return () => controls.stop();
  }, [value, reduceMotion]);

  return (
    <span className="tabular-nums">{reduceMotion ? value : display}%</span>
  );
}

/**
 * W/L split. With zero votes it says so plainly instead of drawing a 50/50 (or
 * 0%) result that doesn't exist.
 */
export function VerdictBar({
  wVotes,
  lVotes,
  size = "sm",
  tone = "light",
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
  const reduceMotion = useReducedMotion();
  const { w, l, total } = splitPercentages(wVotes, lVotes);
  const barHeight = size === "lg" ? "h-2.5" : "h-[7px]";
  const dark = tone === "dark";

  if (total === 0) {
    return (
      <div className={className}>
        {showLabels && (
          <div
            className={cn(
              "flex items-baseline justify-between text-[11px]",
              dark ? "text-ivory/45" : "text-muted-foreground",
            )}
          >
            <span className="font-medium uppercase tracking-[0.16em]">
              Awaiting verdict
            </span>
            <span>0 votes</span>
          </div>
        )}
        <div
          className={cn(
            "w-full border border-dashed",
            dark ? "border-ivory/25" : "border-border",
            showLabels && "mt-2",
            barHeight,
          )}
          style={{
            backgroundImage: dark
              ? "repeating-linear-gradient(90deg, rgba(248,244,234,0.18) 0, rgba(248,244,234,0.18) 1px, transparent 1px, transparent 9px)"
              : "repeating-linear-gradient(90deg, var(--border) 0, var(--border) 1px, transparent 1px, transparent 9px)",
          }}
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
              "flex items-baseline gap-1.5 font-semibold tabular-nums text-win",
              size === "lg" ? "text-[17px]" : "text-[12px]",
            )}
          >
            <span
              className={cn(
                "font-sans font-semibold uppercase tracking-[0.12em]",
                size === "lg" ? "text-[10px]" : "text-[9px]",
                "opacity-75",
              )}
            >
              W
            </span>
            <AnimatedPercent value={w} />
          </span>
          <span
            className={cn(
              "tabular-nums",
              dark ? "text-ivory/45" : "text-muted-foreground",
              size === "lg" ? "text-[11px]" : "text-[10.5px]",
            )}
          >
            {formatCount(total)} {total === 1 ? "vote" : "votes"}
          </span>
          <span
            className={cn(
              "flex flex-row-reverse items-baseline gap-1.5 font-semibold tabular-nums text-lose",
              size === "lg" ? "text-[17px]" : "text-[12px]",
            )}
          >
            <span
              className={cn(
                "font-sans font-semibold uppercase tracking-[0.12em]",
                size === "lg" ? "text-[10px]" : "text-[9px]",
                "opacity-75",
              )}
            >
              L
            </span>
            <AnimatedPercent value={l} />
          </span>
        </div>
      )}
      <div
        className={cn(
          "flex w-full overflow-hidden",
          dark ? "bg-ivory/12" : "bg-secondary",
          showLabels && (size === "lg" ? "mt-3" : "mt-2"),
          barHeight,
        )}
        role="img"
        aria-label={`${w}% W, ${l}% L from ${total} votes`}
      >
        {w > 0 && (
          <motion.div
            className="bg-win"
            initial={false}
            animate={{ width: `${w}%` }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
            }
          />
        )}
        {w > 0 && l > 0 && (
          <span
            className={cn("w-[3px] shrink-0", dark ? "bg-ink" : "bg-card")}
            aria-hidden="true"
          />
        )}
        {l > 0 && (
          <motion.div
            className={cn("bg-lose", w > 0 ? "flex-1" : "w-full")}
            initial={false}
            animate={{ width: w > 0 ? undefined : `${l}%` }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
            }
          />
        )}
      </div>
    </div>
  );
}
