import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson } from "@/lib/api";
import { usePageMeta } from "@/lib/seo";
import { ArrowUpRight, Search as SearchIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";

const SUGGESTIONS = ["AI", "SaaS", "marketplace", "climate"];

function SearchSkeleton() {
  return (
    <div className="divide-y divide-border" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="py-7">
          <div className="h-3 w-20 animate-pulse rounded bg-muted" />
          <div className="mt-4 h-5 w-3/5 animate-pulse rounded bg-muted" />
          <div className="mt-2.5 h-3.5 w-full animate-pulse rounded bg-muted/70" />
          <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-muted/70" />
        </div>
      ))}
    </div>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const term = (searchParams.get("q") ?? "").trim();
  const [input, setInput] = useState(term);
  const [syncedTerm, setSyncedTerm] = useState(term);
  const { isAuthenticated } = useAuth();
  const ready = term.length >= 2;
  const [loaded, setLoaded] = useState<{
    term: string;
    ideas: IdeaListItem[];
    people: Array<{ username: string; displayName: string; avatarUrl?: string }>;
  } | null>(null);

  if (term !== syncedTerm) {
    setSyncedTerm(term);
    setInput(term);
  }

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    void apiJson<{
      ideas: IdeaListItem[];
      people: Array<{ username: string; displayName: string; avatarUrl?: string }>;
    }>(`/api/search?q=${encodeURIComponent(term)}`, {
      signal: controller.signal,
    })
      .then((res) => {
        setLoaded({ term, ideas: res.ideas, people: res.people });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ term, ideas: [], people: [] });
        }
      });
    return () => controller.abort();
  }, [ready, term]);

  const ideas = !ready
    ? undefined
    : loaded?.term === term
      ? loaded.ideas
      : undefined;
  const people = !ready
    ? undefined
    : loaded?.term === term
      ? loaded.people
      : undefined;

  usePageMeta({
    title: term ? `Search: ${term} — W/L` : "Search — W/L",
    description: "Search startup ideas, categories and people on W/L.",
    path: term ? `/search?q=${encodeURIComponent(term)}` : "/search",
  });

  const pitchHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 py-9 sm:px-8 sm:py-12">
      <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Ideas
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">Search</span>
      </div>

      <div className="mt-6">
        <h1 className="text-[clamp(2.1rem,5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground">
          Search W/L
        </h1>
        <p className="mt-2 max-w-lg text-[15px] text-muted-foreground">
          Search idea titles, pitches, categories, and contributors.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const next = input.trim();
          setSearchParams(next ? { q: next } : {});
        }}
        className="mt-8"
      >
        <div className="flex items-center gap-3 rounded-lg border border-input bg-background px-4 transition-colors focus-within:border-foreground">
          <SearchIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search ideas, categories, people"
            aria-label="Search W/L"
            className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
          />
          <Button type="submit" size="sm" className="h-8 shrink-0 px-3.5">
            Search
          </Button>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-[12.5px] text-muted-foreground">Try:</span>
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => {
              setInput(suggestion);
              setSearchParams({ q: suggestion });
            }}
            className="rounded-md border border-border px-2.5 py-1 text-[12.5px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {!ready ? (
        <div className="mt-10 border-t border-border py-16 text-center">
          <p className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
            {term ? "Type at least two characters" : "What are you looking for?"}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
            Search across idea names, pitches, descriptions, and categories.
          </p>
        </div>
      ) : ideas === undefined ? (
        <div className="mt-10">
          <div className="h-3 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-5">
            <SearchSkeleton />
          </div>
        </div>
      ) : (
        <div className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-3">
            <p className="text-[13px] text-muted-foreground">
              Results for{" "}
              <span className="font-medium text-foreground">
                &ldquo;{term}&rdquo;
              </span>
            </p>
            <span className="text-[12.5px] tabular-nums text-muted-foreground">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
              {people ? ` · ${people.length} people` : ""}
            </span>
          </div>

          {ideas.length === 0 ? (
            <div className="border-b border-border py-14 text-center">
              <p className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                Nothing matches &ldquo;{term}&rdquo;
              </p>
              <p className="mx-auto mt-1.5 max-w-xs text-[14px] leading-relaxed text-muted-foreground">
                Pitch the idea yourself and let the community weigh in.
              </p>
              <Button asChild size="sm" className="mt-5 h-9 gap-1.5 px-4">
                <Link to={pitchHref}>
                  Pitch an idea
                  <ArrowUpRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          ) : (
            <ul className="border-b border-border">
              {ideas.map((idea) => (
                <li key={idea._id}>
                  <IdeaCard idea={idea} />
                </li>
              ))}
            </ul>
          )}

          {people && people.length > 0 && (
            <div className="mt-12">
              <div className="flex items-baseline justify-between border-b border-border pb-3">
                <p className="text-[13px] font-medium text-foreground">People</p>
                <span className="text-[12.5px] tabular-nums text-muted-foreground">
                  {people.length}
                </span>
              </div>
              <ul className="divide-y divide-border border-b border-border">
                {people.map((person) => (
                  <li key={person.username}>
                    <Link
                      to={`/profile/${person.username}`}
                      className="group flex items-center justify-between gap-4 py-3.5 transition-colors hover:bg-surface-subtle"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          name={person.displayName}
                          image={person.avatarUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium text-foreground">
                            {person.displayName}
                          </span>
                          <span className="block truncate text-[12.5px] text-muted-foreground">
                            @{person.username}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
