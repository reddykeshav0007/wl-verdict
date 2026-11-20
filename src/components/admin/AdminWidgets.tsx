import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import type { PaginationMeta } from "./adminTypes";

export function StatusMark({
  tone,
  children,
}: {
  tone: "win" | "lose" | "ochre" | "neutral";
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-[2px] border px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.11em]",
        tone === "win" && "border-win/35 bg-win-soft/75 text-win",
        tone === "lose" && "border-lose/35 bg-lose-soft/75 text-lose",
        tone === "ochre" && "border-ochre/40 bg-ochre/10 text-ochre",
        tone === "neutral" && "border-border bg-secondary/50 text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

export function SectionErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="my-5 flex flex-wrap items-center justify-between gap-4 border border-lose/35 bg-lose-soft/45 px-4 py-4 text-[13px]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-lose" />
        <div>
          <p className="font-semibold text-foreground">Unable to load records</p>
          <p className="mt-0.5 text-[12px] text-muted-foreground">{message}</p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-9 gap-1.5 px-3 shadow-none"
        onClick={onRetry}
      >
        <RefreshCw className="size-3.5" />
        Retry
      </Button>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border border-b border-border" aria-busy="true">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-4">
          <div className="space-y-2">
            <div className="h-3 w-48 animate-pulse bg-muted" />
            <div className="h-2.5 w-32 animate-pulse bg-muted/65" />
          </div>
          <div className="h-7 w-24 animate-pulse bg-muted/65" />
        </div>
      ))}
    </div>
  );
}

export function EmptyQueueState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="border-b border-border py-14 text-center">
      <p
        className="font-serif text-[38px] italic leading-none text-border"
        aria-hidden="true"
      >
        0
      </p>
      <p className="mt-3 font-display text-[21px] font-semibold tracking-[-0.03em]">
        {title}
      </p>
      <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function PaginationBar({
  pagination,
  onPageChange,
  disabled,
}: {
  pagination: PaginationMeta | null;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  if (!pagination || pagination.total === 0) return null;

  const start = (pagination.page - 1) * pagination.limit + 1;
  const end = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 text-[11.5px] text-muted-foreground">
      <span className="tabular-nums">
        Showing <strong className="font-medium text-foreground">{formatCount(start)}</strong>
        –<strong className="font-medium text-foreground">{formatCount(end)}</strong> of{" "}
        <strong className="font-medium text-foreground">
          {formatCount(pagination.total)}
        </strong>
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5 text-[11px] shadow-none"
          disabled={disabled || pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          <ChevronLeft className="size-3.5" />
          Prev
        </Button>
        <span className="px-2 font-mono text-[11px] tabular-nums text-foreground">
          {pagination.page} / {pagination.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5 text-[11px] shadow-none"
          disabled={disabled || pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
