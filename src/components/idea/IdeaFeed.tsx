import { CategoryFilter } from "@/components/idea/CategoryFilter";
import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { FEED_TABS, type Category, type FeedSort } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { ArrowDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const EMPTY_COPY: Record<
  FeedSort,
  { title: string; body: string }
> = {
  trending: {
    title: "Nothing is trending yet.",
    body: "Trending fills up as ideas collect votes and arguments. The first pitch starts the ledger.",
  },
  new: {
    title: "No ideas have been pitched yet.",
    body: "Be the first person to put an idea in front of the internet and ask for a verdict.",
  },
  featured: {
    title: "Nothing has been featured yet.",
    body: "Featured is curated by the editors. When an idea earns the selection, it appears here.",
  },
  topW: {
    title: "No top W ideas yet.",
    body: "Top W ranks ideas the community has backed. The first W opens the door.",
  },
  topL: {
    title: "No top L ideas yet.",
    body: "Top L ranks ideas the community has turned down.",
  },
};

function LoadingRows() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="grid gap-4 border-t border-border py-7 sm:grid-cols-[minmax(0,1fr)_188px] sm:gap-8"
        >
          <div>
            <div className="h-3 w-28 animate-pulse rounded bg-muted" />
            <div className="mt-4 h-5 w-4/5 animate-pulse rounded bg-muted" />
            <div className="mt-2.5 h-3.5 w-full animate-pulse rounded bg-muted/70" />
            <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-muted/70" />
            <div className="mt-5 flex items-center gap-3">
              <div className="size-6 animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-36 animate-pulse rounded bg-muted/70" />
            </div>
          </div>
          <div className="border-t border-border pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
            <div className="flex justify-between">
              <div className="h-6 w-12 animate-pulse rounded bg-muted" />
              <div className="h-6 w-12 animate-pulse rounded bg-muted/70" />
            </div>
            <div className="mt-3 h-1.5 w-full animate-pulse rounded-full bg-muted" />
            <div className="mt-2 h-3 w-20 animate-pulse rounded bg-muted/70" />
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
        <h2 className="mb-5 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[30px]">
          {heading}
        </h2>
      )}

      {showTabs && (
        <div
          className="no-scrollbar -mx-1 flex gap-6 overflow-x-auto border-b border-border px-1 sm:gap-8"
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
                  "relative whitespace-nowrap py-3 text-[13.5px] font-medium transition-colors duration-150",
                  active
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
                {active && (
                  <span
                    className={cn(
                      "absolute inset-x-0 -bottom-px h-[1.5px]",
                      underline,
                    )}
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
        {ideas === undefined ? (
          <LoadingRows />
        ) : empty ? (
          <div className="border-t border-border py-16 text-center sm:py-20">
            <p className="mx-auto max-w-md font-display text-[22px] font-semibold tracking-[-0.02em] text-foreground">
              {category ? `Nothing in ${category} yet.` : emptyCopy.title}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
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
          <div className="space-y-5">
            {ideas.map((idea) => (
              <FeaturedIdeaCard key={idea._id} idea={idea} />
            ))}
          </div>
        ) : (
          <>
            <ul className="border-b border-border">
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
                  className="gap-2 px-5"
                  onClick={() => setLimit((value) => value + pageSize)}
                >
                  Load more
                  <ArrowDown className="size-3.5" />
                </Button>
              </div>
            )}
          </>
        )}

        {ideas === undefined && (
          <p className="sr-only" role="status">
            Loading ideas
          </p>
        )}
      </div>
    </div>
  );
}
