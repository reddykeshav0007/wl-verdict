import { cn } from "@/lib/utils";

/**
 * The W/L wordmark. The slash is the mark and carries the W green; the full
 * stop carries the L coral. Everything else inherits the surrounding ink.
 */
export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline font-display font-extrabold leading-none tracking-[-0.09em]",
        className,
      )}
      aria-hidden="true"
    >
      <span>W</span>
      <span className="mx-[0.025em] inline-block -skew-x-[13deg] font-medium text-win">
        /
      </span>
      <span>L</span>
      <span className="ml-[0.2em] inline-block size-[0.14em] translate-y-[-0.55em] rounded-full bg-lose" />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Brand className="text-[19px]" />
      <span className="sr-only">W/L</span>
    </span>
  );
}
