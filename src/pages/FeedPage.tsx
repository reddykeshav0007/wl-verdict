import { IdeaFeed } from "@/components/idea/IdeaFeed";
import type { FeedSort } from "@/lib/categories";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { Link } from "react-router";

const COPY: Record<
  FeedSort,
  {
    number: string;
    eyebrow: string;
    title: string;
    description: string;
    footnote: string;
    meta: string;
  }
> = {
  trending: {
    number: "01",
    eyebrow: "Right now",
    title: "Trending",
    description:
      "The ideas gathering votes and arguments at this moment, weighted toward recent activity. Old threads fade; new ones earn their place.",
    footnote: "Ranked by recent votes, discussion and time decay.",
    meta: "The startup ideas the internet is debating right now. Ranked by recent votes, comments and time decay.",
  },
  new: {
    number: "02",
    eyebrow: "Latest dispatches",
    title: "New",
    description:
      "The most recent pitches, straight from the people who thought of them. No popularity filter — just what arrived.",
    footnote: "Filed in chronological order, newest first.",
    meta: "The latest startup ideas pitched on W/L, in chronological order.",
  },
  featured: {
    number: "03",
    eyebrow: "The editors' shelf",
    title: "Featured",
    description:
      "A small, hand-picked selection of pitches worth slowing down for. Chosen by the editors, judged by everyone else.",
    footnote: "Curated by the W/L editors. The verdict remains the community's.",
    meta: "Hand-picked startup ideas featured by the W/L editors, each with its community verdict.",
  },
  topW: {
    number: "04",
    eyebrow: "The winners",
    title: "Top W",
    description:
      "Ideas the internet has backed. Ranked by the strength and volume of W votes — the cases people want to see built.",
    footnote: "Ranked by W share and vote volume.",
    meta: "The startup ideas with the strongest W verdicts on W/L, ranked by community support.",
  },
  topL: {
    number: "05",
    eyebrow: "The rejected",
    title: "Top L",
    description:
      "Ideas the internet has turned down. A useful archive of what not to build, and a reminder that every verdict is an argument.",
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

  const accent =
    sort === "topW" ? "bg-win" : sort === "topL" ? "bg-lose" : "bg-foreground";

  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-[1120px] px-5 pb-10 pt-8 sm:px-8 sm:pb-12 sm:pt-10">
          <div className="flex items-center justify-between border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            <div className="flex items-center gap-2">
              <Link to="/" className="transition-colors hover:text-foreground">
                The ledger
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground">{copy.title}</span>
            </div>
            <span className="tabular-nums">Section {copy.number}</span>
          </div>

          <div className="mt-9 grid items-end gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)] lg:gap-14">
            <div>
              <div className="flex items-center gap-3">
                <span className={cn("h-[2px] w-8", accent)} aria-hidden="true" />
                <span className="eyebrow text-foreground/60">{copy.eyebrow}</span>
              </div>
              <h1 className="mt-4 font-display text-[clamp(3.2rem,9vw,6.5rem)] font-extrabold leading-[0.86] tracking-[-0.06em]">
                {copy.title}
              </h1>
            </div>

            <div className="lg:border-l lg:border-border lg:pl-8">
              <p className="max-w-md text-[14px] leading-[1.75] text-muted-foreground">
                {copy.description}
              </p>
              <p className="mt-4 flex items-center gap-2 text-[9px] font-medium uppercase tracking-[0.16em] text-muted-foreground/80">
                <span className="size-1 bg-border" aria-hidden="true" />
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
