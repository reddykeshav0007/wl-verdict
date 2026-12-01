import { IdeaFeed } from "@/components/idea/IdeaFeed";
import type { FeedSort } from "@/lib/categories";
import { usePageMeta } from "@/lib/seo";
import { Link } from "react-router";

const COPY: Record<
  FeedSort,
  {
    title: string;
    description: string;
    footnote: string;
    meta: string;
  }
> = {
  trending: {
    title: "Trending",
    description:
      "The ideas gathering votes and arguments right now, weighted toward recent activity.",
    footnote: "Ranked by recent votes, discussion, and time decay.",
    meta: "The startup ideas the internet is debating right now. Ranked by recent votes, comments and time decay.",
  },
  new: {
    title: "New",
    description:
      "The most recent pitches, straight from the people who submitted them.",
    footnote: "Sorted chronologically, newest first.",
    meta: "The latest startup ideas pitched on W/L, in chronological order.",
  },
  featured: {
    title: "Featured",
    description:
      "A hand-picked selection of pitches worth reading closely. Curated by editors, judged by everyone.",
    footnote: "Curated selection. Community votes remain independent.",
    meta: "Hand-picked startup ideas featured by the W/L editors, each with its community verdict.",
  },
  topW: {
    title: "Top W",
    description:
      "Ideas the community has backed — ranked by the strength and volume of W votes.",
    footnote: "Ranked by W share and vote volume.",
    meta: "The startup ideas with the strongest W verdicts on W/L, ranked by community support.",
  },
  topL: {
    title: "Top L",
    description:
      "Ideas the community has turned down — an honest archive of what not to build.",
    footnote: "Ranked by L share and vote volume.",
    meta: "The startup ideas with the strongest L verdicts on W/L, ranked by community rejection.",
  },
};

export default function FeedPage({ sort }: { sort: FeedSort }) {
  const copy = COPY[sort];

  usePageMeta({
    title: `${copy.title} — W/L`,
    description: copy.meta,
    path: `/${sort === "topW" ? "top-w" : sort === "topL" ? "top-l" : sort}`,
  });

  return (
    <>
      <section className="border-b border-border bg-background">
        <div className="mx-auto w-full max-w-[1120px] px-5 pb-10 pt-8 sm:px-8 sm:pb-12 sm:pt-10">
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <Link to="/" className="transition-colors hover:text-foreground">
              Ideas
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">{copy.title}</span>
          </div>

          <div className="mt-6 grid items-end gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)] lg:gap-14">
            <h1 className="text-[clamp(2.5rem,6vw,4rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-foreground">
              {copy.title}
            </h1>

            <div className="lg:border-l lg:border-border lg:pl-8">
              <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
                {copy.description}
              </p>
              <p className="mt-2.5 text-[12.5px] text-muted-foreground/80">
                {copy.footnote}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1000px] px-5 py-9 sm:px-8 sm:py-12">
        <IdeaFeed initialSort={sort} showTabs={false} pageSize={12} />
      </section>
    </>
  );
}
