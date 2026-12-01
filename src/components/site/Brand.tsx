import { cn } from "@/lib/utils";

/**
 * The W/L wordmark. Clean, balanced proportions with the slash carrying a
 * restrained architectural weight between W and L.
 */
export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline font-display font-semibold leading-none tracking-[-0.04em] text-foreground",
        className,
      )}
      aria-hidden="true"
    >
      <span className="text-win">W</span>
      <span className="mx-[0.06em] font-normal text-muted-foreground/50">
        /
      </span>
      <span className="text-lose">L</span>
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
