import { IdeaFeed } from "@/components/idea/IdeaFeed";
import type { FeedSort } from "@/lib/categories";
import { usePageMeta } from "@/lib/seo";
import { Link } from "react-router";

const COPY: Record<
  "trending" | "new" | "controversial",
  { title: string; eyebrow: string; description: string; meta: string }
> = {
  trending: {
    eyebrow: "Right now",
    title: "Trending",
    description:
      "The ideas gathering votes and arguments at this moment, weighted toward recent activity. Old threads fade; new ones earn their place.",
    meta: "The startup ideas the internet is debating right now. Ranked by recent votes, comments and time decay.",
  },
  new: {
    eyebrow: "Latest",
    title: "New",
    description:
      "The most recent pitches, straight from the people who thought of them. No popularity filter — just what arrived.",
    meta: "The latest startup ideas pitched on W/L, in chronological order.",
  },
  controversial: {
    eyebrow: "No consensus",
    title: "Controversial",
    description:
      "Ideas the internet cannot agree on. Near-even W/L splits, with enough votes behind them to mean something.",
    meta: "Startup ideas the internet is split on. Near-even W/L verdicts with a meaningful number of votes.",
  },
};

export default function FeedPage({ sort }: { sort: FeedSort }) {
  const key = sort as "trending" | "new" | "controversial";
  const copy = COPY[key] ?? COPY.trending;

  usePageMeta({
    title: `${copy.title} — W/L`,
    description: copy.meta,
    path: `/${key}`,
  });

  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-5 pb-10 pt-12 sm:px-8 sm:pb-12 sm:pt-16">
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            <Link to="/" className="transition-colors hover:text-foreground">
              Explore
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{copy.title}</span>
          </div>
          <h1 className="mt-5 font-display text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.95] tracking-[-0.02em]">
            {copy.title}
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            {copy.description}
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-8 sm:py-12">
        <IdeaFeed initialSort={sort} showTabs={false} pageSize={12} />
      </section>
    </>
  );
}
