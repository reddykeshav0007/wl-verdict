import { CategoryFilter } from "@/components/idea/CategoryFilter";
import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { FEED_TABS, type Category, type FeedSort } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const EMPTY_COPY: Record<
  FeedSort,
  { title: string; body: string }
> = {
  trending: {
    title: "Nothing is trending yet.",
    body: "Trending fills up as ideas collect votes and arguments. Pitch the first idea to start the feed.",
  },
  new: {
    title: "No ideas have been pitched yet.",
    body: "Be the first person to put an idea in front of the internet and ask for a verdict.",
  },
  featured: {
    title: "No featured ideas yet.",
    body: "Featured is curated by moderators. When an idea is highlighted, it will appear here.",
  },
  topW: {
    title: "No W verdicts yet.",
    body: "Top W ranks the ideas the community wants to see built.",
  },
  topL: {
    title: "No L verdicts yet.",
    body: "Top L ranks the ideas the community turned down.",
  },
};

function LoadingRows() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="rounded-[8px] border border-[#222222] bg-[#080808] p-5 sm:p-6"
        >
          <div className="flex flex-col gap-5 sm:flex-row sm:justify-between">
            <div className="flex-1">
              <div className="h-3 w-32 rounded bg-[#141414]" />
              <div className="mt-3.5 h-6 w-3/4 rounded bg-[#141414]" />
              <div className="mt-2.5 h-4 w-full rounded bg-[#111111]" />
              <div className="mt-1.5 h-4 w-2/3 rounded bg-[#111111]" />
            </div>
            <div className="sm:w-[210px] sm:border-l sm:border-[#181818] sm:pl-6">
              <div className="flex justify-between">
                <div className="h-6 w-12 rounded bg-[#141414]" />
                <div className="h-6 w-12 rounded bg-[#141414]" />
              </div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-[#141414]" />
              <div className="mt-4 flex gap-1.5">
                <div className="h-8 w-10 rounded-[6px] bg-[#141414]" />
                <div className="h-8 w-10 rounded-[6px] bg-[#141414]" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function IdeaFeed({
  initialSort = "trending",
  showTabs = true,
  pageSize = 10,
  heading,
}: {
  initialSort?: FeedSort;
  showTabs?: boolean;
  pageSize?: number;
  heading?: string;
}) {
  const { isAuthenticated } = useAuth();
  const reduceMotion = useReducedMotion();
  const [sort, setSort] = useState<FeedSort>(initialSort);
  const [category, setCategory] = useState<Category | null>(null);
  const [limit, setLimit] = useState(pageSize);
  const [ideas, setIdeas] = useState<IdeaListItem[] | undefined>(undefined);

  useEffect(() => {
    let active = true;
    const fetchIdeas = async () => {
      try {
        const params = new URLSearchParams({
          sort,
          limit: String(limit),
        });
        if (category) params.set("category", category);
        const rows = await apiJson<IdeaListItem[]>(`/api/ideas?${params}`);
        if (active) setIdeas(rows);
      } catch {
        if (active) setIdeas([]);
      }
    };
    void fetchIdeas();
    const onChange = () => {
      void fetchIdeas();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [sort, category, limit]);

  const empty = ideas !== undefined && ideas.length === 0;
  const emptyCopy = EMPTY_COPY[sort];
  const featured = sort === "featured";
  const ranked = sort === "topW" || sort === "topL";
  const pitchHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";

  const selectSort = (next: FeedSort) => {
    setSort(next);
    setLimit(pageSize);
  };

  const selectCategory = (next: Category | null) => {
    setCategory(next);
    setLimit(pageSize);
  };

  return (
    <div>
      {heading && (
        <h2 className="mb-5 text-[28px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[32px]">
          {heading}
        </h2>
      )}

      {showTabs && (
        <div
          className="no-scrollbar flex gap-6 overflow-x-auto border-b border-[#181818]"
          role="tablist"
          aria-label="Feed sort"
        >
          {FEED_TABS.map((tab) => {
            const active = sort === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectSort(tab.value)}
                className={cn(
                  "relative whitespace-nowrap py-3 text-[13px] font-medium transition-colors duration-150",
                  active
                    ? "text-white"
                    : "text-[#737373] hover:text-white",
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="feed-tab-active"
                    className="absolute inset-x-0 -bottom-px h-[1.5px] bg-white"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className={cn(showTabs ? "mt-5" : "mt-0")}>
        <CategoryFilter value={category} onChange={selectCategory} />
      </div>

      <div className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${sort}:${category ?? "all"}`}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {ideas === undefined ? (
              <LoadingRows />
            ) : empty ? (
              <div className="rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-16 text-center">
                <p className="text-[20px] font-semibold tracking-[-0.02em] text-white">
                  {category ? `Nothing in ${category} yet.` : emptyCopy.title}
                </p>
                <p className="mx-auto mt-2.5 max-w-sm text-[14px] leading-relaxed text-[#737373]">
                  {category
                    ? "Be the first to put an idea in this category up for a verdict."
                    : emptyCopy.body}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                  <Button asChild>
                    <Link to={pitchHref}>Pitch an idea</Link>
                  </Button>
                  {category && (
                    <Button
                      variant="outline"
                      onClick={() => selectCategory(null)}
                    >
                      Clear filter
                    </Button>
                  )}
                </div>
              </div>
            ) : featured ? (
              <div className="space-y-4">
                {ideas.map((idea) => (
                  <FeaturedIdeaCard key={idea._id} idea={idea} />
                ))}
              </div>
            ) : (
              <>
                <ul className="space-y-3">
                  {ideas.map((idea, index) => (
                    <li key={idea._id}>
                      <IdeaCard
                        idea={idea}
                        rank={ranked ? index + 1 : undefined}
                        rankTone={sort === "topL" ? "lose" : "win"}
                      />
                    </li>
                  ))}
                </ul>

                {ideas.length >= limit && limit < 50 && (
                  <div className="mt-8 flex justify-center">
                    <Button
                      variant="outline"
                      onClick={() => setLimit((value) => value + pageSize)}
                    >
                      Load more
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {ideas === undefined && (
          <p className="sr-only" role="status">
            Loading ideas
          </p>
        )}
      </div>
    </div>
  );
}
