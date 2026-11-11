import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { IdeaListItem } from "@/components/idea/IdeaCard";
import { formatCount, initials, pluralize, relativeTime, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { Link } from "react-router";

/**
 * Featured entries get a full editorial treatment rather than another feed
 * row: ink paper, a curatorial label, and the verdict set as a front-page
 * figure.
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
        "group relative overflow-hidden bg-ink text-ivory transition-colors duration-500 hover:bg-[#24211c]",
        className,
      )}
    >
      <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
        <div className="p-6 sm:p-9 lg:p-11">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="inline-flex items-center gap-2 border border-ochre/40 px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.2em] text-ochre">
              <span className="size-1 bg-ochre" aria-hidden="true" />
              Featured
            </span>
            <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-ivory/40">
              {idea.category}
            </span>
            <span className="text-[9px] uppercase tracking-[0.18em] text-ivory/25">
              /
            </span>
            <time
              dateTime={new Date(idea._creationTime).toISOString()}
              className="text-[9px] uppercase tracking-[0.18em] text-ivory/40"
            >
              {relativeTime(idea._creationTime)}
            </time>
          </div>

          <h3 className="mt-6 font-display text-[clamp(1.8rem,4.1vw,2.9rem)] font-semibold leading-[1.04] tracking-[-0.045em]">
            <Link
              to={href}
              className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ivory/70"
            >
              {idea.title}
            </Link>
          </h3>

          <p className="mt-4 line-clamp-3 max-w-xl text-[14px] leading-[1.75] text-ivory/55">
            {idea.shortDescription}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <Link
              to={`/profile/${idea.author.username}`}
              className="relative z-10 flex items-center gap-2.5 transition-opacity hover:opacity-70"
            >
              {idea.author.avatarUrl ? (
                <img
                  src={idea.author.avatarUrl}
                  alt=""
                  className="size-7 rounded-full object-cover"
                />
              ) : (
                <span className="grid size-7 place-items-center rounded-full border border-white/15 bg-white/5 text-[9px] font-semibold">
                  {initials(idea.author.displayName)}
                </span>
              )}
              <span className="text-[11.5px] text-ivory/55">
                <span className="text-ivory/85">
                  {idea.author.displayName}
                </span>
                <span className="mx-1.5 text-ivory/20">/</span>@
                {idea.author.username}
              </span>
            </Link>
            <Link
              to={href}
              className="relative z-10 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ivory/60 transition-colors hover:text-ivory"
            >
              Read the full case
              <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between border-t border-white/10 p-6 sm:p-9 lg:border-l lg:border-t-0 lg:p-8">
          <div>
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-ivory/35">
              The verdict so far
            </p>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-win">
                  W
                </span>
                <p className="mt-1 font-display text-[42px] font-extrabold leading-none tracking-[-0.06em] text-win tabular-nums">
                  {total > 0 ? `${w}%` : "—"}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-lose">
                  L
                </span>
                <p className="mt-1 font-display text-[42px] font-extrabold leading-none tracking-[-0.06em] text-lose tabular-nums">
                  {total > 0 ? `${l}%` : "—"}
                </p>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              showLabels={false}
              size="lg"
              tone="dark"
              className="mt-3"
            />
            <p className="mt-2.5 text-[9.5px] uppercase tracking-[0.16em] text-ivory/35">
              {total > 0
                ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"} counted`
                : "Awaiting the first vote"}
            </p>
          </div>

          <div className="mt-8">
            <VoteButtons
              ideaId={idea._id}
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              compact
              tone="dark"
            />
            <div className="mt-4 flex items-center justify-between text-[10px] text-ivory/35">
              <Link
                to={`${href}#discussion`}
                className="relative z-10 inline-flex items-center gap-1.5 transition-colors hover:text-ivory"
              >
                <MessageSquare className="size-3" aria-hidden="true" />
                {formatCount(idea.commentCount)}{" "}
                {pluralize(idea.commentCount, "comment")}
              </Link>
              <span className="uppercase tracking-[0.14em]">
                Cast your verdict
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
