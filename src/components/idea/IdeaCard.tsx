import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import type { Category } from "@/lib/categories";
import { formatCount, pluralize, relativeTime } from "@/lib/format";
import type { Id } from "@/convex/_generated/dataModel";
import { MessageSquare } from "lucide-react";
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

export function IdeaCard({ idea }: { idea: IdeaListItem }) {
  const href = `/idea/${idea.slug}`;

  return (
    <article className="group relative border border-border bg-card p-5 transition-colors duration-300 hover:border-foreground/20 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>{idea.category}</span>
        <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
        <Link
          to={`/profile/${idea.author.username}`}
          className="relative z-10 text-[11.5px] normal-case tracking-normal transition-colors hover:text-foreground"
        >
          @{idea.author.username}
        </Link>
        <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
        <time
          dateTime={new Date(idea._creationTime).toISOString()}
          className="text-[11.5px] normal-case tracking-normal"
        >
          {relativeTime(idea._creationTime)}
        </time>
      </div>

      <h3 className="mt-3 text-[19px] font-semibold leading-[1.3] tracking-[-0.015em] sm:text-[21px]">
        <Link
          to={href}
          className="outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-offset-2"
        >
          {idea.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-muted-foreground">
        {idea.shortDescription}
      </p>

      <VerdictBar
        className="mt-5"
        wVotes={idea.wVotes}
        lVotes={idea.lVotes}
      />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
        <div className="relative z-10">
          <VoteButtons
            ideaId={idea._id}
            wVotes={idea.wVotes}
            lVotes={idea.lVotes}
          />
        </div>
        <Link
          to={`${href}#discussion`}
          className="relative z-10 inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <MessageSquare className="size-3.5" aria-hidden="true" />
          {formatCount(idea.commentCount)}{" "}
          {pluralize(idea.commentCount, "comment")}
        </Link>
      </div>
    </article>
  );
}
