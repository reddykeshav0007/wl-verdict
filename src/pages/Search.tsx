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
    <div className="space-y-3" aria-hidden="true">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="rounded-[8px] border border-[#222222] bg-[#080808] p-6"
        >
          <div className="h-3 w-24 rounded bg-[#141414]" />
          <div className="mt-4 h-5 w-3/5 rounded bg-[#141414]" />
          <div className="mt-2 h-4 w-full rounded bg-[#111111]" />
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
    <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex items-center gap-2 text-[12px] text-[#737373]">
        <Link to="/" className="transition-colors hover:text-white">
          W/L
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#a1a1a1]">Search</span>
      </div>

      <h1 className="mt-5 text-[clamp(2.2rem,5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
        Search W/L
      </h1>
      <p className="mt-2.5 max-w-xl text-[15px] text-[#a1a1a1]">
        Find ideas by title, pitch, category, or look up contributors.
      </p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          const next = input.trim();
          setSearchParams(next ? { q: next } : {});
        }}
        className="mt-8"
      >
        <div className="flex items-center gap-3 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-1.5 transition-colors focus-within:border-[#525252]">
          <SearchIcon
            className="size-4 shrink-0 text-[#737373]"
            aria-hidden="true"
          />
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Search ideas, categories, people..."
            aria-label="Search W/L"
            className="h-11 w-full bg-transparent text-[15px] text-white outline-none placeholder:text-[#525252]"
          />
          <Button type="submit" size="sm" className="shrink-0">
            Search
          </Button>
        </div>
      </form>

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-[#737373]">Suggestions:</span>
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => {
              setInput(suggestion);
              setSearchParams({ q: suggestion });
            }}
            className="rounded-[6px] border border-[#222222] bg-[#080808] px-2.5 py-1 text-[12px] text-[#a1a1a1] transition-colors hover:border-[#383838] hover:text-white"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {!ready ? (
        <div className="mt-10 rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-16 text-center">
          <p className="text-[18px] font-semibold text-white">
            {term ? "Type at least two characters." : "What are you looking for?"}
          </p>
          <p className="mx-auto mt-2 max-w-sm text-[14px] text-[#737373]">
            Search across idea names, pitches, descriptions, categories, and
            profiles.
          </p>
        </div>
      ) : ideas === undefined ? (
        <div className="mt-10">
          <SearchSkeleton />
        </div>
      ) : (
        <div className="mt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#181818] pb-3.5">
            <p className="text-[13px] text-[#a1a1a1]">
              Results for{" "}
              <span className="font-medium text-white">&ldquo;{term}&rdquo;</span>
            </p>
            <span className="font-mono text-[12px] tabular-nums text-[#737373]">
              {ideas.length} {ideas.length === 1 ? "idea" : "ideas"}
              {people ? ` · ${people.length} people` : ""}
            </span>
          </div>

          {ideas.length === 0 ? (
            <div className="mt-6 rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-14 text-center">
              <p className="text-[18px] font-semibold text-white">
                Nothing matches &ldquo;{term}&rdquo;.
              </p>
              <p className="mx-auto mt-2 max-w-sm text-[14px] text-[#737373]">
                No idea matches that query yet. Pitch it yourself and let the
                community decide.
              </p>
              <Button asChild size="sm" className="mt-5">
                <Link to={pitchHref}>
                  Pitch an idea
                  <ArrowUpRight className="size-3.5" />
                </Link>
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
              <div className="flex items-baseline justify-between border-b border-[#181818] pb-3">
                <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  People
                </p>
                <span className="font-mono text-[12px] tabular-nums text-[#737373]">
                  {people.length}
                </span>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {people.map((person) => (
                  <li key={person.username}>
                    <Link
                      to={`/profile/${person.username}`}
                      className="group flex items-center justify-between gap-4 rounded-[8px] border border-[#222222] bg-[#080808] p-4 transition-colors hover:border-[#383838]"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <UserAvatar
                          name={person.displayName}
                          image={person.avatarUrl}
                          size="sm"
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-medium text-white">
                            {person.displayName}
                          </span>
                          <span className="block truncate text-[12px] text-[#737373]">
                            @{person.username}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-[#525252] transition-colors group-hover:text-white" />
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
