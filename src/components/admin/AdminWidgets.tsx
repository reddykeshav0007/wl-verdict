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
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize",
        tone === "win" && "border-win-border bg-win-soft text-win",
        tone === "lose" && "border-lose-border bg-lose-soft text-lose",
        tone === "ochre" && "border-ochre/25 bg-ochre-soft text-ochre",
        tone === "neutral" && "border-border bg-surface-subtle text-muted-foreground",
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
      className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-lose-border bg-lose-soft px-4 py-3.5 text-[13px]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-lose" />
        <div>
          <p className="font-medium text-foreground">Unable to load records</p>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{message}</p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 bg-background px-3"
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
            <div className="h-3.5 w-48 animate-pulse rounded bg-muted" />
            <div className="h-3 w-32 animate-pulse rounded bg-muted/70" />
          </div>
          <div className="h-8 w-24 animate-pulse rounded-md bg-muted/70" />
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
      <p className="text-[16px] font-medium tracking-[-0.015em] text-foreground">
        {title}
      </p>
      <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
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
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3.5 text-[12.5px] text-muted-foreground">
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
          className="h-8 gap-1 px-2.5 text-[12px]"
          disabled={disabled || pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          <ChevronLeft className="size-3.5" />
          Prev
        </Button>
        <span className="px-2 text-[12px] tabular-nums text-foreground">
          {pagination.page} / {pagination.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5 text-[12px]"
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
