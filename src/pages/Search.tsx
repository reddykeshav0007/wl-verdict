import { IdeaCard } from "@/components/idea/IdeaCard";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/lib/seo";
import { useQuery } from "convex/react";
import { ArrowUpRight, Loader2, Search as SearchIcon } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const term = (searchParams.get("q") ?? "").trim();
  const [input, setInput] = useState(term);
  const [syncedTerm, setSyncedTerm] = useState(term);
  const { isAuthenticated } = useAuth();
  const ready = term.length >= 2;

  // Keep the field in sync with browser back/forward navigation without an
  // effect; React adjusts derived state during render instead.
  if (term !== syncedTerm) {
    setSyncedTerm(term);
    setInput(term);
  }

  const ideas = useQuery(
    api.ideas.search,
    ready ? { term, limit: 24 } : "skip",
  );
  const people = useQuery(
    api.profiles.searchByUsername,
    ready ? { term } : "skip",
  );

  usePageMeta({
    title: term ? `Search: ${term} — W/L` : "Search — W/L",
    description: "Search startup ideas, categories and people on W/L.",
    path: term ? `/search?q=${encodeURIComponent(term)}` : "/search",
  });

  const pitchHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Search
      </p>
      <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.6rem)] leading-[0.98] tracking-[-0.02em]">
        Find an idea worth arguing about.
      </h1>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const next = input.trim();
          setSearchParams(next ? { q: next } : {});
        }}
        className="mt-7 flex items-center gap-2 border-b border-foreground/25 pb-2"
      >
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Search ideas, categories, people"
          aria-label="Search W/L"
          className="h-10 w-full bg-transparent text-[16px] outline-none placeholder:text-muted-foreground/70"
        />
        <Button type="submit" size="sm" className="h-8 px-3 shadow-none">
          Search
        </Button>
      </form>

      {!ready ? (
        <div className="mt-10 border border-dashed border-border bg-card/40 px-6 py-12 text-center">
          <p className="font-display text-[24px] leading-tight">
            {term ? "One more character." : "What are you looking for?"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-muted-foreground">
            Search across idea names, pitches, descriptions and categories. Try
            “AI”, “marketplace” or “climate”.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {["AI", "SaaS", "marketplace", "climate"].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  setInput(suggestion);
                  setSearchParams({ q: suggestion });
                }}
                className="rounded-full border border-border px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : ideas === undefined ? (
        <div className="mt-12 flex items-center justify-center">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="mt-10">
          <div className="flex items-baseline justify-between border-b border-border pb-3">
            <p className="text-[12px] text-muted-foreground">
              Results for{" "}
              <span className="text-foreground">&ldquo;{term}&rdquo;</span>
            </p>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
            </span>
          </div>

          {ideas.length === 0 ? (
            <div className="mt-8 border border-dashed border-border bg-card/40 px-6 py-12 text-center">
              <p className="font-display text-[24px] leading-tight">
                Nothing matches “{term}”.
              </p>
              <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                Be the first to pitch it. A gap in the feed is an opportunity.
              </p>
              <Button asChild size="sm" className="mt-5 h-9 px-4 shadow-none">
                <Link to={pitchHref}>Pitch an idea</Link>
              </Button>
            </div>
          ) : (
            <ul className="mt-5 space-y-3">
              {ideas.map((idea) => (
                <li key={idea._id}>
                  <IdeaCard idea={idea} />
                </li>
              ))}
            </ul>
          )}

          {people && people.length > 0 && (
            <div className="mt-12">
              <p className="border-b border-border pb-3 text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                People
              </p>
              <ul>
                {people.map((person) => (
                  <li key={person.username}>
                    <Link
                      to={`/profile/${person.username}`}
                      className="group flex items-center justify-between gap-4 border-b border-border py-3.5"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          name={person.displayName}
                          image={person.avatarUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[13.5px] font-medium">
                            {person.displayName}
                          </span>
                          <span className="block truncate text-[11.5px] text-muted-foreground">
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
