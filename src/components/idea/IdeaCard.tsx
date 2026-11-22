import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import { UserAvatar } from "@/components/site/UserAvatar";
import type { Category } from "@/lib/categories";
import { formatCount, pluralize, relativeTime, splitPercentages } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MessageSquare } from "lucide-react";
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
    <article className="group relative rounded-[8px] border border-[#222222] bg-[#080808] p-5 transition-colors duration-150 hover:border-[#383838] sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-7">
        <div className="flex min-w-0 flex-1 gap-4">
          {ranked && (
            <span
              aria-hidden="true"
              className={cn(
                "hidden w-7 shrink-0 pt-0.5 font-mono text-[15px] font-semibold tabular-nums sm:block",
                rankTone === "win" ? "text-[#4caf78]" : "text-[#e36d6d]",
              )}
            >
              {String(rank).padStart(2, "0")}
            </span>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#737373]">
              {ranked && (
                <span
                  className={cn(
                    "font-mono font-semibold sm:hidden",
                    rankTone === "win" ? "text-[#4caf78]" : "text-[#e36d6d]",
                  )}
                >
                  #{String(rank).padStart(2, "0")}
                </span>
              )}
              <span className="font-medium text-[#a1a1a1]">{idea.category}</span>
              <span aria-hidden="true" className="text-[#383838]">
                ·
              </span>
              <time dateTime={new Date(idea._creationTime).toISOString()}>
                {relativeTime(idea._creationTime)}
              </time>
            </div>

            <h3 className="mt-2.5 text-[19px] font-semibold leading-[1.25] tracking-[-0.02em] text-white sm:text-[21px]">
              <Link
                to={href}
                className="outline-none transition-colors group-hover:text-white/90 focus-visible:after:ring-2 focus-visible:after:ring-white/40 after:absolute after:inset-0 after:content-['']"
              >
                {idea.title}
              </Link>
            </h3>

            <p className="mt-2 line-clamp-2 max-w-2xl text-[14px] leading-[1.6] text-[#a1a1a1]">
              {idea.shortDescription}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#181818] pt-4">
              <Link
                to={`/profile/${idea.author.username}`}
                className="relative z-10 flex min-w-0 items-center gap-2 transition-opacity hover:opacity-80"
              >
                <UserAvatar
                  name={idea.author.displayName}
                  image={idea.author.avatarUrl}
                  size="xs"
                />
                <span className="truncate text-[12px] text-[#737373]">
                  <span className="font-medium text-[#a1a1a1]">
                    {idea.author.displayName}
                  </span>{" "}
                  @{idea.author.username}
                </span>
              </Link>

              <Link
                to={`${href}#discussion`}
                className="relative z-10 inline-flex items-center gap-1.5 text-[12px] text-[#737373] transition-colors hover:text-white"
              >
                <MessageSquare className="size-3.5" aria-hidden="true" />
                <span className="tabular-nums">{formatCount(idea.commentCount)}</span>
                <span className="hidden sm:inline">
                  {pluralize(idea.commentCount, "comment")}
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex shrink-0 flex-col justify-between border-t border-[#181818] pt-4 sm:w-[210px] sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
          <div>
            <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
              <div>
                <span className="text-[11px] font-medium text-[#4caf78]">W</span>
                <p className="mt-0.5 text-[22px] font-semibold leading-none text-[#4caf78]">
                  {total > 0 ? `${w}%` : "—"}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-[#e36d6d]">L</span>
                <p className="mt-0.5 text-[22px] font-semibold leading-none text-[#e36d6d]">
                  {total > 0 ? `${l}%` : "—"}
                </p>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              showLabels={false}
              className="mt-3"
            />

            <p className="mt-2 font-mono text-[11px] tabular-nums text-[#737373]">
              {total > 0
                ? `${formatCount(total)} ${total === 1 ? "vote" : "votes"}`
                : "0 votes"}
            </p>
          </div>

          <div className="mt-4">
            <VoteButtons
              ideaId={idea._id}
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              compact
            />
          </div>
        </div>
      </div>
    </article>
  );
}
