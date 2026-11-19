import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiJson } from "@/lib/api";
import { ArrowUpRight, Loader2, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

type SearchIdeaItem = {
  _id: string;
  slug: string;
  title: string;
  category: string;
  wVotes: number;
  lVotes: number;
};

type SearchPersonItem = {
  username: string;
  displayName: string;
};

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [term, setTerm] = useState("");
  const debounced = useDebouncedValue(term, 200);
  const navigate = useNavigate();
  const trimmed = debounced.trim();
  const ready = trimmed.length >= 2;

  const [loaded, setLoaded] = useState<{
    query: string;
    ideas: SearchIdeaItem[];
    people: SearchPersonItem[];
  } | null>(null);

  useEffect(() => {
    if (!open || !ready) return;
    const controller = new AbortController();
    void apiJson<{
      ideas: SearchIdeaItem[];
      people: SearchPersonItem[];
    }>(`/api/search?q=${encodeURIComponent(trimmed)}`, {
      signal: controller.signal,
    })
      .then((res) => {
        setLoaded({ query: trimmed, ideas: res.ideas, people: res.people });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setLoaded({ query: trimmed, ideas: [], people: [] });
        }
      });
    return () => controller.abort();
  }, [open, ready, trimmed]);

  const ideas = !ready
    ? undefined
    : loaded?.query === trimmed
      ? loaded.ideas
      : undefined;
  const people = !ready
    ? undefined
    : loaded?.query === trimmed
      ? loaded.people
      : undefined;

  const handleOpenChange = (next: boolean) => {
    if (!next) setTerm("");
    onOpenChange(next);
  };

  const go = (path: string) => {
    handleOpenChange(false);
    navigate(path);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-[10%] max-h-[calc(100dvh-4rem)] translate-y-0 gap-0 overflow-hidden rounded-[3px] border-border bg-card p-0 shadow-[0_30px_90px_-50px_rgba(28,26,22,0.55)] sm:max-w-2xl"
      >
        <DialogTitle className="sr-only">Search W/L</DialogTitle>
        <DialogDescription className="sr-only">
          Search ideas by name, pitch, description or category, and find people.
        </DialogDescription>

        <div className="flex items-center justify-between border-b border-border bg-paper-deep/45 px-4 py-2">
          <span className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Search the ledger
          </span>
          <kbd className="border border-border bg-background px-1.5 py-0.5 text-[9px] leading-none text-muted-foreground">
            esc
          </kbd>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (term.trim().length > 0) {
              go(`/search?q=${encodeURIComponent(term.trim())}`);
            }
          }}
          className="flex items-center gap-3 border-b border-border px-4 focus-within:bg-background/60"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search ideas, categories, people"
            aria-label="Search W/L"
            className="h-16 w-full bg-transparent text-[16px] tracking-[-0.01em] outline-none placeholder:text-muted-foreground/70 sm:text-[17px]"
          />
          {ready && (
            <span className="hidden shrink-0 text-[9px] uppercase tracking-[0.12em] text-muted-foreground sm:block">
              {ideas === undefined || people === undefined
                ? "Searching"
                : `${ideas.length + people.length} results`}
            </span>
          )}
        </form>

        <div className="max-h-[58vh] overflow-y-auto">
          {!ready ? (
            <div className="px-4 py-12 text-center">
              <p className="font-serif text-[26px] italic text-border">W / L</p>
              <p className="mt-3 text-[12.5px] text-muted-foreground">
                Type at least two characters to search the ledger.
              </p>
            </div>
          ) : ideas === undefined || people === undefined ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : ideas.length === 0 && people.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13px] text-muted-foreground">
                Nothing matches “{debounced.trim()}” yet.
              </p>
            </div>
          ) : (
            <div>
              {ideas.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pb-1.5 pt-4">
                    <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Ideas
                    </p>
                    <span className="text-[9px] tabular-nums text-muted-foreground/70">
                      {ideas.length}
                    </span>
                  </div>
                  <ul>
                    {ideas.map((idea) => (
                      <li key={idea._id}>
                        <button
                          type="button"
                          onClick={() => go(`/idea/${idea.slug}`)}
                          className="group flex w-full items-center justify-between gap-4 border-t border-border/60 px-4 py-3 text-left transition-colors hover:bg-secondary/60"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-display text-[14px] font-semibold tracking-[-0.02em]">
                              {idea.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[10.5px] uppercase tracking-[0.1em] text-muted-foreground">
                              {idea.category} · {idea.wVotes + idea.lVotes} votes
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 text-[10.5px] font-medium tabular-nums">
                            <span className="text-win">
                              {idea.wVotes + idea.lVotes > 0
                                ? `${Math.round((idea.wVotes / (idea.wVotes + idea.lVotes)) * 100)}%`
                                : "—"}
                            </span>
                            <span className="text-border">/</span>
                            <span className="text-lose">
                              {idea.wVotes + idea.lVotes > 0
                                ? `${100 - Math.round((idea.wVotes / (idea.wVotes + idea.lVotes)) * 100)}%`
                                : "—"}
                            </span>
                            <ArrowUpRight className="size-3 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {people.length > 0 && (
                <div className="pb-2">
                  <div className="flex items-center justify-between px-4 pb-1.5 pt-4">
                    <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      People
                    </p>
                    <span className="text-[9px] tabular-nums text-muted-foreground/70">
                      {people.length}
                    </span>
                  </div>
                  <ul>
                    {people.map((person) => (
                      <li key={person.username}>
                        <button
                          type="button"
                          onClick={() => go(`/profile/${person.username}`)}
                          className="group flex w-full items-center justify-between gap-4 border-t border-border/60 px-4 py-3 text-left transition-colors hover:bg-secondary/60"
                        >
                          <span className="truncate text-[13px]">
                            <span className="font-medium">
                              {person.displayName}
                            </span>
                            <span className="ml-2 text-[11px] text-muted-foreground">
                              @{person.username}
                            </span>
                          </span>
                          <ArrowUpRight className="size-3 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-paper-deep/35 px-4 py-2.5 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
          <span>Enter for all results</span>
          <span className="hidden sm:block">One person. One vote.</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
