import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { Id } from "@/convex/_generated/dataModel";
import type { Category } from "@/lib/categories";
import { formatCount, initials, pluralize, relativeTime, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { Link } from "react-router";

export type IdeaListItem = {
  _id: Id<"ideas">;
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
    <article className="group relative -mx-4 border-t border-border px-4 py-6 transition-colors duration-300 hover:bg-card/70 sm:-mx-5 sm:px-5 sm:py-7">
      <span
        aria-hidden="true"
        className={cn(
          "absolute bottom-0 left-0 top-0 w-[2px] origin-top scale-y-0 transition-transform duration-300 group-hover:scale-y-100",
          rankTone === "win" ? "bg-win" : "bg-lose",
        )}
      />

      <div className="flex gap-5 sm:gap-7">
        {ranked && (
          <div className="hidden w-9 shrink-0 pt-0.5 sm:block" aria-hidden="true">
            <span
              className={cn(
                "font-display text-[34px] font-extrabold leading-none tracking-[-0.06em] tabular-nums",
                rankTone === "win" ? "text-win/85" : "text-lose/85",
              )}
            >
              {String(rank).padStart(2, "0")}
            </span>
            <span className="mt-2 block h-px w-4 bg-border" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="grid gap-x-8 gap-y-3 sm:grid-cols-[minmax(0,1fr)_184px]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                {ranked && (
                  <span
                    className={cn(
                      "sm:hidden",
                      rankTone === "win" ? "text-win" : "text-lose",
                    )}
                  >
                    No. {String(rank).padStart(2, "0")}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-foreground/75">
                  <span
                    className={cn(
                      "size-1",
                      rankTone === "win" && ranked ? "bg-win" : "bg-border",
                    )}
                    aria-hidden="true"
                  />
                  {idea.category}
                </span>
                <span aria-hidden="true">·</span>
                <time dateTime={new Date(idea._creationTime).toISOString()}>
                  {relativeTime(idea._creationTime)}
                </time>
              </div>

              <h3 className="mt-3 font-display text-[21px] font-semibold leading-[1.16] tracking-[-0.035em] sm:text-[24px]">
                <Link
                  to={href}
                  className="underline decoration-transparent decoration-1 underline-offset-[5px] outline-none transition-colors duration-300 group-hover:decoration-border focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-4 after:absolute after:inset-0 after:content-['']"
                >
                  {idea.title}
                </Link>
              </h3>

              <p className="mt-2 line-clamp-2 max-w-2xl text-[13.5px] leading-[1.65] text-muted-foreground">
                {idea.shortDescription}
              </p>
            </div>

            <div className="border-t border-border/70 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="eyebrow text-[8.5px] text-win/70">W</span>
                  <p className="mt-1 font-display text-[26px] font-extrabold leading-none tracking-[-0.055em] text-win tabular-nums">
                    {total > 0 ? `${w}%` : "—"}
                  </p>
                </div>
                <div className="text-right">
                  <span className="eyebrow text-[8.5px] text-lose/70">L</span>
                  <p className="mt-1 font-display text-[26px] font-extrabold leading-none tracking-[-0.055em] text-lose tabular-nums">
                    {total > 0 ? `${l}%` : "—"}
                  </p>
                </div>
              </div>
              <VerdictBar
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                showLabels={false}
                className="mt-2.5"
              />
              <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                {total > 0
                  ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"}`
                  : "Awaiting votes"}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-border/60 pt-3.5">
            <Link
              to={`/profile/${idea.author.username}`}
              className="relative z-10 flex min-w-0 items-center gap-2 transition-opacity hover:opacity-70"
            >
              {idea.author.avatarUrl ? (
                <img
                  src={idea.author.avatarUrl}
                  alt=""
                  className="size-6 rounded-full border border-border object-cover"
                />
              ) : (
                <span className="grid size-6 place-items-center rounded-full border border-border bg-secondary text-[8px] font-semibold">
                  {initials(idea.author.displayName)}
                </span>
              )}
              <span className="truncate text-[11.5px] text-muted-foreground">
                <span className="text-foreground/80">
                  {idea.author.displayName}
                </span>
                <span className="mx-1.5 text-border">/</span>@
                {idea.author.username}
              </span>
            </Link>

            <div className="relative z-10 flex items-center gap-3">
              <VoteButtons
                ideaId={idea._id}
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                compact
              />
              <span className="h-4 w-px bg-border" aria-hidden="true" />
              <Link
                to={`${href}#discussion`}
                className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <MessageSquare className="size-3.5" aria-hidden="true" />
                {formatCount(idea.commentCount)}{" "}
                <span className="hidden sm:inline">
                  {pluralize(idea.commentCount, "comment")}
                </span>
              </Link>
              <Link
                to={href}
                className="hidden items-center gap-1 text-[11px] font-medium text-foreground/75 transition-colors hover:text-foreground sm:inline-flex"
              >
                Read the case
                <ArrowUpRight className="size-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
