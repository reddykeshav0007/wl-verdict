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
    <div className="space-y-0" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div key={row} className="border-t border-border py-7">
          <div className="h-2 w-20 animate-pulse bg-muted" />
          <div className="mt-4 h-5 w-3/5 animate-pulse bg-muted" />
          <div className="mt-2 h-3 w-full animate-pulse bg-muted/60" />
          <div className="mt-2 h-3 w-2/3 animate-pulse bg-muted/60" />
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
      <div className="flex items-center justify-between border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-foreground">
            The ledger
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Search</span>
        </div>
        <span>Index</span>
      </div>

      <div className="mt-9 grid gap-6 lg:grid-cols-[minmax(0,1fr)_17rem] lg:items-end lg:gap-12">
        <div>
          <p className="eyebrow text-foreground/55">Look something up</p>
          <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.4rem,5.5vw,4rem)] font-extrabold leading-[0.96] tracking-[-0.055em]">
            Find an idea worth
            <br />
            <span className="serif-accent font-normal">arguing about.</span>
          </h1>
        </div>
        <p className="text-[12px] leading-[1.75] text-muted-foreground lg:border-l lg:border-border lg:pl-6">
          Search names, pitches, descriptions and categories. Or find the person
          behind an argument.
        </p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const next = input.trim();
          setSearchParams(next ? { q: next } : {});
        }}
        className="mt-9"
      >
        <div className="flex items-center gap-3 border border-border bg-card px-4 transition-colors focus-within:border-foreground/40">
          <SearchIcon
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search ideas, categories, people"
            aria-label="Search W/L"
            className="h-14 w-full bg-transparent text-[16px] tracking-[-0.01em] outline-none placeholder:text-muted-foreground/70"
          />
          <kbd className="hidden border border-border px-1.5 py-0.5 text-[9px] text-muted-foreground sm:block">
            ↵
          </kbd>
          <Button type="submit" size="sm" className="h-9 shrink-0 px-4">
            Search
          </Button>
        </div>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Try
        </span>
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => {
              setInput(suggestion);
              setSearchParams({ q: suggestion });
            }}
            className="border border-border px-2.5 py-1 text-[10px] uppercase tracking-[0.08em] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {!ready ? (
        <div className="mt-10 border-t border-border py-16 text-center">
          <p
            className="font-serif text-[46px] italic leading-none text-border"
            aria-hidden="true"
          >
            W / L
          </p>
          <p className="mt-5 font-display text-[24px] font-semibold tracking-[-0.04em]">
            {term ? "One more character." : "What are you looking for?"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">
            Search across idea names, pitches, descriptions and categories. Try
            “AI”, “marketplace” or “climate”.
          </p>
        </div>
      ) : ideas === undefined ? (
        <div className="mt-10">
          <div className="h-2 w-40 animate-pulse bg-muted" />
          <div className="mt-6">
            <SearchSkeleton />
          </div>
        </div>
      ) : (
        <div className="mt-11">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-3">
            <p className="text-[11px] text-muted-foreground">
              Results for{" "}
              <span className="font-medium text-foreground">
                &ldquo;{term}&rdquo;
              </span>
            </p>
            <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
              {people ? ` · ${people.length} people` : ""}
            </span>
          </div>

          {ideas.length === 0 ? (
            <div className="border-b border-border py-14 text-center">
              <p className="font-display text-[26px] font-semibold tracking-[-0.04em]">
                Nothing matches “{term}”.
              </p>
              <p className="mx-auto mt-2 max-w-xs text-[12.5px] leading-relaxed text-muted-foreground">
                A gap in the ledger is an opportunity. Put the idea up and let
                the internet weigh in.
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
                <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  People
                </p>
                <span className="text-[9px] tabular-nums text-muted-foreground">
                  {people.length}
                </span>
              </div>
              <ul>
                {people.map((person) => (
                  <li key={person.username}>
                    <Link
                      to={`/profile/${person.username}`}
                      className="group flex items-center justify-between gap-4 border-b border-border py-3.5 transition-colors hover:bg-card/60"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          name={person.displayName}
                          image={person.avatarUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">
                            {person.displayName}
                          </span>
                          <span className="block truncate text-[10.5px] text-muted-foreground">
                            @{person.username}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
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
