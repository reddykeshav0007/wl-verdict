import { CategoryFilter } from "@/components/idea/CategoryFilter";
import { IdeaCard } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { FEED_TABS, type Category, type FeedSort } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, PenLine } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const EMPTY_COPY: Record<string, { title: string; body: string }> = {
  trending: {
    title: "Nothing is trending yet.",
    body: "Trending fills up as ideas collect votes and arguments. The first pitch starts it.",
  },
  new: {
    title: "No ideas have been pitched yet.",
    body: "Be the first person to put an idea in front of the internet.",
  },
  featured: {
    title: "No featured ideas yet.",
    body: "The editors will put the strongest cases here. Until then, the feed is the place to look.",
  },
  topW: {
    title: "No clear winners yet.",
    body: "Top W ranks ideas the internet has actually backed. The first verdict opens the door.",
  },
  topL: {
    title: "No clear losses yet.",
    body: "Top L ranks ideas the internet has turned down. Someone has to go first.",
  },
};

function LoadingRows() {
  return (
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="border border-border bg-card p-5 sm:p-6">
          <div className="h-2.5 w-40 animate-pulse rounded-full bg-muted" />
          <div className="mt-4 h-4 w-3/4 animate-pulse rounded-full bg-muted" />
          <div className="mt-2.5 h-3 w-full animate-pulse rounded-full bg-muted" />
          <div className="mt-2 h-3 w-2/3 animate-pulse rounded-full bg-muted" />
          <div className="mt-6 h-1.5 w-full animate-pulse rounded-full bg-muted" />
          <div className="mt-5 flex gap-2 border-t border-border/70 pt-4">
            <div className="h-9 w-32 animate-pulse rounded-md bg-muted" />
            <div className="h-9 w-28 animate-pulse rounded-md bg-muted" />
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

  // The server no longer ranks Controversial; keep the local state type safe
  // while the navigation is migrated.
  const querySort = sort === "controversial" ? "trending" : sort;
  const ideas = useQuery(api.ideas.feed, {
    sort: querySort,
    category: category ?? undefined,
    limit,
  });

  const empty = ideas !== undefined && ideas.length === 0;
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
        <h2 className="mb-5 font-display text-[30px] leading-none tracking-[-0.01em] sm:text-[34px]">
          {heading}
        </h2>
      )}

      {showTabs && (
        <div
          className="-mx-1 flex gap-0.5 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                  "relative whitespace-nowrap px-3 py-3 text-[13px] transition-colors duration-200",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="feed-tab-active"
                    className="absolute inset-x-2 -bottom-px h-[1.5px] bg-foreground"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4">
        <CategoryFilter value={category} onChange={selectCategory} />
      </div>

      <div className="mt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${sort}:${category ?? "all"}`}
            initial={reduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {ideas === undefined ? (
              <LoadingRows />
            ) : empty ? (
              <div className="border border-dashed border-border bg-card/40 px-6 py-14 text-center sm:py-16">
                <p className="mx-auto max-w-sm font-display text-[26px] leading-tight tracking-[-0.01em]">
                  {category
                    ? `Nothing in ${category} yet.`
                    : EMPTY_COPY[sort].title}
                </p>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {category
                    ? "Be the first to put an idea in this category up for a verdict."
                    : EMPTY_COPY[sort].body}
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <Button asChild className="h-9 gap-1.5 shadow-none">
                    <Link to={pitchHref}>
                      <PenLine className="size-3.5" />
                      Pitch an idea
                    </Link>
                  </Button>
                  {category && (
                    <Button
                      variant="ghost"
                      className="h-9 text-muted-foreground shadow-none"
                      onClick={() => selectCategory(null)}
                    >
                      Clear filter
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <>
                <ul className="space-y-3">
                  {ideas.map((idea, index) => (
                    <motion.li
                      key={idea._id}
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.34,
                        delay: reduceMotion ? 0 : Math.min(index, 7) * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <IdeaCard idea={idea} />
                    </motion.li>
                  ))}
                </ul>

                {ideas.length >= limit && limit < 50 && (
                  <div className="mt-6 flex justify-center">
                    <Button
                      variant="outline"
                      className="h-10 gap-1.5 border-border px-5 shadow-none"
                      onClick={() => setLimit((value) => value + pageSize)}
                    >
                      Load more
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                )}
                {ideas.length > 0 && ideas.length < limit && (
                  <p className="mt-6 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                    <span className="h-px w-6 bg-border" />
                    End of the feed
                    <span className="h-px w-6 bg-border" />
                  </p>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>

        {ideas === undefined && (
          <p className="sr-only" role="status">
            <Loader2 className="inline size-3 animate-spin" /> Loading ideas
          </p>
        )}
      </div>
    </div>
  );
}
