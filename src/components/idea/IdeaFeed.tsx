import { CategoryFilter } from "@/components/idea/CategoryFilter";
import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { FEED_TABS, type Category, type FeedSort } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const EMPTY_COPY: Record<
  FeedSort,
  { kicker: string; title: string; body: string }
> = {
  trending: {
    kicker: "No activity yet",
    title: "Nothing is trending.",
    body: "Trending fills up as ideas collect votes and arguments. The first pitch starts the ledger.",
  },
  new: {
    kicker: "A blank page",
    title: "No ideas have been pitched.",
    body: "Be the first person to put an idea in front of the internet and ask for a verdict.",
  },
  featured: {
    kicker: "The editors' shelf",
    title: "Nothing has been pinned yet.",
    body: "Featured is curated by hand. When an idea earns the label, it will be given a proper editorial treatment here.",
  },
  topW: {
    kicker: "No winners yet",
    title: "Nobody has backed an idea.",
    body: "Top W ranks ideas the internet has actually backed. The first W opens the door.",
  },
  topL: {
    kicker: "No rejections yet",
    title: "Nobody has said no.",
    body: "Top L ranks ideas the internet has turned down. Someone has to go first.",
  },
};

function LoadingRows() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="grid gap-4 border-t border-border py-7 sm:grid-cols-[minmax(0,1fr)_184px] sm:gap-8"
        >
          <div>
            <div className="h-2 w-28 animate-pulse bg-muted" />
            <div className="mt-5 h-5 w-4/5 animate-pulse bg-muted" />
            <div className="mt-2.5 h-3 w-full animate-pulse bg-muted/70" />
            <div className="mt-2 h-3 w-2/3 animate-pulse bg-muted/70" />
            <div className="mt-5 flex items-center gap-3">
              <div className="size-6 animate-pulse rounded-full bg-muted" />
              <div className="h-2.5 w-36 animate-pulse bg-muted/70" />
            </div>
          </div>
          <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <div className="flex justify-between">
              <div className="h-8 w-16 animate-pulse bg-muted" />
              <div className="h-8 w-16 animate-pulse bg-muted/70" />
            </div>
            <div className="mt-3 h-[7px] w-full animate-pulse bg-muted" />
            <div className="mt-2 h-2 w-24 animate-pulse bg-muted/70" />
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

  const underline =
    sort === "topW"
      ? "bg-win"
      : sort === "topL"
        ? "bg-lose"
        : "bg-foreground";

  return (
    <div>

      {heading && (
        <h2 className="mb-5 font-display text-[30px] font-semibold leading-none tracking-[-0.04em] sm:text-[34px]">
          {heading}
        </h2>
      )}

      {showTabs && (
        <div
          className="no-scrollbar -mx-1 flex gap-5 overflow-x-auto border-b border-border sm:gap-7"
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
                  "relative whitespace-nowrap px-1 py-3 text-[11px] font-medium uppercase tracking-[0.13em] transition-colors duration-200",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="feed-tab-active"
                    className={cn("absolute inset-x-0 -bottom-px h-[2px]", underline)}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                    }
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className={cn(showTabs ? "mt-4" : "mt-0")}>
        <CategoryFilter value={category} onChange={selectCategory} />
      </div>

      <div className="mt-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${sort}:${category ?? "all"}`}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            {ideas === undefined ? (
              <LoadingRows />
            ) : empty ? (
              <div className="border-t border-border py-16 text-center sm:py-20">
                <span className="mx-auto grid size-10 place-items-center border border-border">
                  <span className="font-serif text-[19px] italic leading-none text-muted-foreground">
                    {featured ? "F" : "0"}
                  </span>
                </span>
                <p className="eyebrow mt-5">{emptyCopy.kicker}</p>
                <p className="mx-auto mt-3 max-w-md font-display text-[27px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[31px]">
                  {category ? `Nothing in ${category} yet.` : emptyCopy.title}
                </p>
                <p className="mx-auto mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
                  {category
                    ? "Be the first to put an idea in this category up for a verdict."
                    : emptyCopy.body}
                </p>
                <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
                  <Button asChild className="h-9 gap-1.5">
                    <Link to={pitchHref}>
                      <PenLine className="size-3.5" />
                      Pitch an idea
                    </Link>
                  </Button>
                  {category && (
                    <Button
                      variant="ghost"
                      className="h-9 text-muted-foreground"
                      onClick={() => selectCategory(null)}
                    >
                      Clear filter
                    </Button>
                  )}
                </div>
              </div>
            ) : featured ? (
              <div className="space-y-4">
                {ideas.map((idea, index) => (
                  <motion.div
                    key={idea._id}
                    initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: reduceMotion ? 0 : Math.min(index, 5) * 0.06,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <FeaturedIdeaCard idea={idea} />
                  </motion.div>
                ))}
                {ideas.length > 0 && ideas.length < limit && (
                  <p className="flex items-center justify-center gap-3 pt-6 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                    <span className="h-px w-7 bg-border" />
                    End of the editors&apos; shelf
                    <span className="h-px w-7 bg-border" />
                  </p>
                )}
              </div>
            ) : (
              <>
                <ul className="border-b border-border">
                  {ideas.map((idea, index) => (
                    <motion.li
                      key={idea._id}
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.36,
                        delay: reduceMotion ? 0 : Math.min(index, 7) * 0.045,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    >
                      <IdeaCard
                        idea={idea}
                        rank={ranked ? index + 1 : undefined}
                        rankTone={sort === "topL" ? "lose" : "win"}
                      />
                    </motion.li>
                  ))}
                </ul>

                {ideas.length >= limit && limit < 50 && (
                  <div className="mt-7 flex justify-center">
                    <Button
                      variant="outline"
                      className="h-9 gap-2 px-5"
                      onClick={() => setLimit((value) => value + pageSize)}
                    >
                      Next entries
                      <ArrowDown className="size-3.5" />
                    </Button>
                  </div>
                )}
                {ideas.length > 0 && ideas.length < limit && (
                  <p className="flex items-center justify-center gap-3 pt-7 text-[9px] uppercase tracking-[0.2em] text-muted-foreground">
                    <span className="h-px w-7 bg-border" />
                    End of the ledger
                    <span className="h-px w-7 bg-border" />
                  </p>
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
