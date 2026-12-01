import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { IdeaListItem } from "@/components/idea/IdeaCard";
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

/**
 * Featured entries use a clean light neutral surface with subtle hairline
 * boundaries and clear typographic focus.
 */
export function FeaturedIdeaCard({
  idea,
  className,
}: {
  idea: IdeaListItem;
  className?: string;
}) {
  const href = `/idea/${idea.slug}`;
  const { w, l, total } = splitPercentages(idea.wVotes, idea.lVotes);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-xl border border-border bg-surface-subtle transition-colors duration-150 hover:border-foreground/20",
        className,
      )}
    >
      <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
        <div className="p-6 sm:p-9 lg:p-10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted-foreground">
            <span className="font-semibold text-ochre">Featured</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-foreground/80">
              {idea.category}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={new Date(idea._creationTime).toISOString()}>
              {relativeTime(idea._creationTime)}
            </time>
          </div>

          <h3 className="mt-4 font-display text-[clamp(1.5rem,3vw,2.15rem)] font-semibold leading-[1.18] tracking-[-0.025em] text-foreground">
            <Link
              to={href}
              className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring"
            >
              {idea.title}
            </Link>
          </h3>

          <p className="mt-3 line-clamp-3 max-w-xl text-[15px] leading-[1.65] text-muted-foreground">
            {idea.shortDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
            <Link
              to={`/profile/${idea.author.username}`}
              className="relative z-10 flex items-center gap-2.5 transition-opacity hover:opacity-75"
            >
              {idea.author.avatarUrl ? (
                <img
                  src={idea.author.avatarUrl}
                  alt=""
                  className="size-7 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="grid size-7 place-items-center rounded-full border border-border bg-background text-[10px] font-medium text-foreground">
                  {initials(idea.author.displayName)}
                </span>
              )}
              <span className="text-[13px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  {idea.author.displayName}
                </span>
                <span className="mx-1.5 text-border">/</span>@
                {idea.author.username}
              </span>
            </Link>
            <Link
              to={href}
              className="relative z-10 inline-flex items-center gap-1 text-[13px] font-medium text-foreground transition-colors hover:text-muted-foreground"
            >
              Read case
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between border-t border-border bg-background p-6 sm:p-8 lg:border-l lg:border-t-0">
          <div>
            <p className="text-[12px] font-medium text-muted-foreground">
              Community verdict
            </p>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <span className="text-[12px] font-medium text-win">W</span>
                <p className="mt-0.5 font-display text-[32px] font-semibold leading-none tracking-[-0.03em] text-win tabular-nums">
                  {total > 0 ? `${w}%` : "—"}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[12px] font-medium text-lose">L</span>
                <p className="mt-0.5 font-display text-[32px] font-semibold leading-none tracking-[-0.03em] text-lose tabular-nums">
                  {total > 0 ? `${l}%` : "—"}
                </p>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              showLabels={false}
              size="lg"
              className="mt-3"
            />
            <p className="mt-2.5 text-[12px] tabular-nums text-muted-foreground">
              {total > 0
                ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"} counted`
                : "Awaiting the first vote"}
            </p>
          </div>

          <div className="mt-7">
            <VoteButtons
              ideaId={idea._id}
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              compact
            />
            <div className="mt-4 flex items-center justify-between text-[12px] text-muted-foreground">
              <Link
                to={`${href}#discussion`}
                className="relative z-10 inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                <MessageSquare className="size-3.5" aria-hidden="true" />
                {formatCount(idea.commentCount)}{" "}
                {pluralize(idea.commentCount, "comment")}
              </Link>
              <span>Cast your vote</span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
