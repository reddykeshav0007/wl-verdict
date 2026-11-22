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
      duration: 0.45,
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
 * Proportional W/L verdict bar. Shows plain 0-vote state when unvoted.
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
  const reduceMotion = useReducedMotion();
  const { w, l, total } = splitPercentages(wVotes, lVotes);
  const barHeight = size === "lg" ? "h-[6px]" : "h-[4px]";

  if (total === 0) {
    return (
      <div className={className}>
        {showLabels && (
          <div className="mb-2 flex items-baseline justify-between text-[12px] text-[#737373]">
            <span>Awaiting verdict</span>
            <span className="font-mono text-[11px] tabular-nums">0 votes</span>
          </div>
        )}
        <div
          className={cn("w-full rounded-full bg-[#181818]", barHeight)}
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div className={className}>
      {showLabels && (
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <span
            className={cn(
              "inline-flex items-baseline gap-1 font-mono font-semibold tabular-nums text-[#4caf78]",
              size === "lg" ? "text-[15px]" : "text-[12px]",
            )}
          >
            <span className="text-[11px] font-medium opacity-80">W</span>
            <AnimatedPercent value={w} />
          </span>
          <span
            className={cn(
              "font-mono tabular-nums text-[#737373]",
              size === "lg" ? "text-[12px]" : "text-[11px]",
            )}
          >
            {formatCount(total)} {total === 1 ? "vote" : "votes"}
          </span>
          <span
            className={cn(
              "inline-flex items-baseline gap-1 font-mono font-semibold tabular-nums text-[#e36d6d]",
              size === "lg" ? "text-[15px]" : "text-[12px]",
            )}
          >
            <AnimatedPercent value={l} />
            <span className="text-[11px] font-medium opacity-80">L</span>
          </span>
        </div>
      )}
      <div
        className={cn(
          "flex w-full overflow-hidden rounded-full bg-[#181818]",
          barHeight,
        )}
        role="img"
        aria-label={`${w}% W, ${l}% L from ${total} votes`}
      >
        {w > 0 && (
          <motion.div
            className="bg-[#4caf78]"
            initial={false}
            animate={{ width: `${w}%` }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
            }
          />
        )}
        {w > 0 && l > 0 && (
          <span className="w-[2px] shrink-0 bg-black" aria-hidden="true" />
        )}
        {l > 0 && (
          <motion.div
            className={cn("bg-[#e36d6d]", w > 0 ? "flex-1" : "w-full")}
            initial={false}
            animate={{ width: w > 0 ? undefined : `${l}%` }}
            transition={
              reduceMotion
                ? { duration: 0 }
                : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
            }
          />
        )}
      </div>
    </div>
  );
}
