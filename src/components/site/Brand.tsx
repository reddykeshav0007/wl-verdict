import { cn } from "@/lib/utils";

/** The W/L wordmark. The slash is the mark. */
export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline font-semibold leading-none tracking-[-0.055em]",
        className,
      )}
      aria-hidden="true"
    >
      W
      <span className="mx-[0.02em] inline-block -skew-x-[14deg] font-light text-muted-foreground transition-colors duration-300 group-hover:text-foreground">
        /
      </span>
      L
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
