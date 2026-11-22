import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { IdeaListItem } from "@/components/idea/IdeaCard";
import { UserAvatar } from "@/components/site/UserAvatar";
import { formatCount, pluralize, relativeTime, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MessageSquare } from "lucide-react";
import { Link } from "react-router";

/**
 * Featured editorial highlight card in pure black minimalism.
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
        "group relative overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808] text-white transition-colors duration-150 hover:border-[#383838]",
        className,
      )}
    >
      <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.55fr)]">
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-[12px]">
            <span className="rounded-[4px] border border-[#222222] bg-[#111111] px-2 py-0.5 text-[11px] font-medium text-white">
              Featured
            </span>
            <span className="font-medium text-[#a1a1a1]">{idea.category}</span>
            <span aria-hidden="true" className="text-[#383838]">
              ·
            </span>
            <time
              dateTime={new Date(idea._creationTime).toISOString()}
              className="text-[#737373]"
            >
              {relativeTime(idea._creationTime)}
            </time>
          </div>

          <h3 className="mt-5 text-[clamp(1.6rem,3.4vw,2.35rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
            <Link
              to={href}
              className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-white/40"
            >
              {idea.title}
            </Link>
          </h3>

          <p className="mt-3.5 line-clamp-3 max-w-xl text-[15px] leading-[1.65] text-[#a1a1a1]">
            {idea.shortDescription}
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#181818] pt-5">
            <Link
              to={`/profile/${idea.author.username}`}
              className="relative z-10 flex items-center gap-2.5 transition-opacity hover:opacity-80"
            >
              <UserAvatar
                name={idea.author.displayName}
                image={idea.author.avatarUrl}
                size="xs"
              />
              <span className="text-[12.5px] text-[#737373]">
                <span className="font-medium text-[#a1a1a1]">
                  {idea.author.displayName}
                </span>{" "}
                @{idea.author.username}
              </span>
            </Link>
            <Link
              to={href}
              className="relative z-10 inline-flex items-center gap-1 text-[12.5px] font-medium text-[#a1a1a1] transition-colors group-hover:text-white"
            >
              Read case
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-between border-t border-[#181818] bg-black/50 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
              Community verdict
            </p>

            <div className="mt-5 flex items-end justify-between gap-3 font-mono tabular-nums">
              <div>
                <span className="text-[11px] font-medium text-[#4caf78]">W</span>
                <p className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.03em] text-[#4caf78]">
                  {total > 0 ? `${w}%` : "—"}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-[#e36d6d]">L</span>
                <p className="mt-1 text-[34px] font-semibold leading-none tracking-[-0.03em] text-[#e36d6d]">
                  {total > 0 ? `${l}%` : "—"}
                </p>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              showLabels={false}
              size="lg"
              className="mt-4"
            />
            <p className="mt-2.5 font-mono text-[11px] tabular-nums text-[#737373]">
              {total > 0
                ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"}`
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
            <div className="mt-4 flex items-center justify-between text-[12px] text-[#737373]">
              <Link
                to={`${href}#discussion`}
                className="relative z-10 inline-flex items-center gap-1.5 transition-colors hover:text-white"
              >
                <MessageSquare className="size-3.5" aria-hidden="true" />
                {formatCount(idea.commentCount)}{" "}
                {pluralize(idea.commentCount, "comment")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
