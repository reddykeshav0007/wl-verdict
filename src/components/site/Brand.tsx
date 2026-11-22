import { cn } from "@/lib/utils";

/**
 * Crisp typographic W/L wordmark. Pure white letters separated by a quiet slash.
 */
export function Brand({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex select-none items-baseline font-display font-bold leading-none tracking-[-0.06em] text-white",
        className,
      )}
      aria-hidden="true"
    >
      <span>W</span>
      <span className="mx-[0.04em] font-normal text-[#737373]">/</span>
      <span>L</span>
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Brand className="text-[20px]" />
      <span className="sr-only">W/L</span>
    </span>
  );
}
