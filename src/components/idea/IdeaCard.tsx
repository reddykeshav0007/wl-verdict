import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { Category } from "@/lib/categories";
import {
  formatCount,
  initials,
  pluralize,
  relativeTime,
  splitPercentages,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { Link } from "react-router";

export type IdeaListItem = {
  _id: string;
  _creationTime: number;
  title: string;
  slug: string;
  shortDescription: string;
  category: Category;
  wVotes: number;
  lVotes: number;
  commentCount: number;
  author: {
    username: string;
    displayName: string;
    avatarUrl?: string;
  };
};

export function IdeaCard({
  idea,
  rank,
  rankTone = "win",
}: {
  idea: IdeaListItem;
  rank?: number;
  rankTone?: "win" | "lose";
}) {
  const href = `/idea/${idea.slug}`;
  const { w, l, total } = splitPercentages(idea.wVotes, idea.lVotes);
  const ranked = typeof rank === "number";

  return (
    <article className="group relative -mx-4 border-t border-border px-4 py-6 transition-colors duration-150 hover:bg-surface-subtle/70 sm:-mx-5 sm:px-5 sm:py-7">
      <div className="flex gap-5 sm:gap-7">
        {ranked && (
          <div className="hidden w-8 shrink-0 pt-0.5 sm:block" aria-hidden="true">
            <span
              className={cn(
                "text-[20px] font-semibold tracking-[-0.02em] tabular-nums",
                rankTone === "win" ? "text-win" : "text-lose",
              )}
            >
              {String(rank).padStart(2, "0")}
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="grid gap-x-8 gap-y-4 sm:grid-cols-[minmax(0,1fr)_188px]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-muted-foreground">
                {ranked && (
                  <span
                    className={cn(
                      "font-semibold tabular-nums sm:hidden",
                      rankTone === "win" ? "text-win" : "text-lose",
                    )}
                  >
                    #{rank}
                  </span>
                )}
                <span className="font-medium text-foreground/80">
                  {idea.category}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={new Date(idea._creationTime).toISOString()}>
                  {relativeTime(idea._creationTime)}
                </time>
              </div>

              <h3 className="mt-2 font-display text-[19px] font-semibold leading-[1.25] tracking-[-0.02em] text-foreground sm:text-[21px]">
                <Link
                  to={href}
                  className="outline-none transition-colors duration-150 group-hover:text-foreground/80 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-4 after:absolute after:inset-0 after:content-['']"
                >
                  {idea.title}
                </Link>
              </h3>

              <p className="mt-2 line-clamp-2 max-w-2xl text-[14px] leading-[1.6] text-muted-foreground">
                {idea.shortDescription}
              </p>
            </div>

            <div className="border-t border-border/70 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1">
                  <span className="text-[11px] font-medium text-win/80">W</span>
                  <span className="text-[20px] font-semibold leading-none tracking-[-0.02em] text-win tabular-nums">
                    {total > 0 ? `${w}%` : "—"}
                  </span>
                </div>
                <div className="flex items-baseline gap-1 text-right">
                  <span className="text-[20px] font-semibold leading-none tracking-[-0.02em] text-lose tabular-nums">
                    {total > 0 ? `${l}%` : "—"}
                  </span>
                  <span className="text-[11px] font-medium text-lose/80">L</span>
                </div>
              </div>
              <VerdictBar
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                showLabels={false}
                className="mt-2.5"
              />
              <p className="mt-2 text-[12px] tabular-nums text-muted-foreground">
                {total > 0
                  ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"}`
                  : "Awaiting votes"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pt-1">
            <Link
              to={`/profile/${idea.author.username}`}
              className="relative z-10 flex min-w-0 items-center gap-2 transition-opacity hover:opacity-75"
            >
              {idea.author.avatarUrl ? (
                <img
                  src={idea.author.avatarUrl}
                  alt=""
                  className="size-6 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="grid size-6 place-items-center rounded-full border border-border bg-secondary text-[9px] font-medium text-foreground">
                  {initials(idea.author.displayName)}
                </span>
              )}
              <span className="truncate text-[12.5px] text-muted-foreground">
                <span className="font-medium text-foreground/85">
                  {idea.author.displayName}
                </span>
                <span className="mx-1.5 text-border">/</span>@
                {idea.author.username}
              </span>
            </Link>

            <div className="relative z-10 flex items-center gap-3.5">
              <VoteButtons
                ideaId={idea._id}
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                compact
              />
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <Link
                to={`${href}#discussion`}
                className="inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <MessageSquare className="size-3.5" aria-hidden="true" />
                <span className="tabular-nums">{formatCount(idea.commentCount)}</span>
                <span className="hidden sm:inline">
                  {pluralize(idea.commentCount, "comment")}
                </span>
              </Link>
              <Link
                to={href}
                className="hidden items-center gap-1 text-[12.5px] font-medium text-foreground/75 transition-colors hover:text-foreground sm:inline-flex"
              >
                Read
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
