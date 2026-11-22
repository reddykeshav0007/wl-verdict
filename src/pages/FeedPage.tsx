import { IdeaFeed } from "@/components/idea/IdeaFeed";
import type { FeedSort } from "@/lib/categories";
import { usePageMeta } from "@/lib/seo";
import { Link } from "react-router";

const COPY: Record<
  FeedSort,
  {
    eyebrow: string;
    title: string;
    description: string;
    meta: string;
  }
> = {
  trending: {
    eyebrow: "Feed · Trending",
    title: "Trending",
    description:
      "Ideas gathering votes and discussion right now, weighted toward recent momentum.",
    meta: "The startup ideas the internet is debating right now.",
  },
  new: {
    eyebrow: "Feed · Chronological",
    title: "New",
    description:
      "The latest startup pitches straight from the founders who submitted them.",
    meta: "The latest startup ideas pitched on W/L, in chronological order.",
  },
  featured: {
    eyebrow: "Feed · Curated",
    title: "Featured",
    description:
      "A hand-picked shelf of pitches worth reading closely. The verdict stays with the community.",
    meta: "Hand-picked startup ideas featured on W/L.",
  },
  topW: {
    eyebrow: "Feed · Most Backed",
    title: "Top W",
    description:
      "Ideas the internet wants to see built, ranked by W share and vote volume.",
    meta: "The startup ideas with the strongest W verdicts on W/L.",
  },
  topL: {
    eyebrow: "Feed · Turned Down",
    title: "Top L",
    description:
      "Ideas the internet turned down, ranked by L share and vote volume.",
    meta: "The startup ideas with the strongest L verdicts on W/L.",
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
    <div className="bg-black text-white">
      <section className="border-b border-[#181818]">
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-10 pt-8 sm:px-8 sm:pb-12 sm:pt-12">
          <div className="flex items-center gap-2 text-[12px] text-[#737373]">
            <Link to="/" className="transition-colors hover:text-white">
              W/L
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#a1a1a1]">{copy.title}</span>
          </div>

          <h1 className="mt-5 text-[clamp(2.25rem,5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
            {copy.title}
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-[#a1a1a1]">
            {copy.description}
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-10">
        <IdeaFeed initialSort={sort} showTabs={false} pageSize={12} />
      </section>
    </div>
  );
}
