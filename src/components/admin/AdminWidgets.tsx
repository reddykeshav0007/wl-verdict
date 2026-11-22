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
        "inline-flex shrink-0 items-center whitespace-nowrap rounded-[4px] border px-2 py-0.5 text-[11px] font-medium capitalize tracking-[0.01em]",
        tone === "win" && "border-[#4caf78]/35 bg-[#102219] text-[#4caf78]",
        tone === "lose" && "border-[#e36d6d]/35 bg-[#261515] text-[#e36d6d]",
        tone === "ochre" && "border-[#d4a359]/35 bg-[#261e12] text-[#d4a359]",
        tone === "neutral" && "border-[#222222] bg-[#111111] text-[#a1a1a1]",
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
      className="my-5 flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#e36d6d]/35 bg-[#261515]/70 px-4 py-4 text-[13px]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-[#e36d6d]" />
        <div>
          <p className="font-semibold text-white">Unable to load records</p>
          <p className="mt-0.5 text-[12.5px] text-[#a1a1a1]">{message}</p>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="h-9 gap-1.5 px-3"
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
    <div
      className="mt-4 divide-y divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]"
      aria-busy="true"
    >
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center justify-between gap-4 px-5 py-4"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-48 rounded bg-[#141414]" />
            <div className="h-2.5 w-32 rounded bg-[#111111]" />
          </div>
          <div className="h-7 w-24 rounded bg-[#141414]" />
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
    <div className="mt-4 rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-14 text-center">
      <p className="text-[18px] font-semibold tracking-[-0.02em] text-white">
        {title}
      </p>
      <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-[#737373]">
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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3 text-[12.5px] text-[#737373]">
      <span className="tabular-nums">
        Showing <strong className="font-medium text-white">{formatCount(start)}</strong>
        –<strong className="font-medium text-white">{formatCount(end)}</strong> of{" "}
        <strong className="font-medium text-white">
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
        <span className="px-2.5 font-mono text-[12px] tabular-nums text-white">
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
