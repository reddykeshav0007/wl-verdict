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
        className="top-[12%] max-h-[calc(100dvh-4rem)] translate-y-0 gap-0 overflow-hidden rounded-xl border-border bg-background p-0 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.12)] sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search W/L</DialogTitle>
        <DialogDescription className="sr-only">
          Search ideas by name, pitch, description or category, and find people.
        </DialogDescription>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (term.trim().length > 0) {
              go(`/search?q=${encodeURIComponent(term.trim())}`);
            }
          }}
          className="flex items-center gap-3 border-b border-border px-4"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search ideas, categories, or people..."
            aria-label="Search W/L"
            className="h-14 w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/70"
          />
          {ready && (
            <span className="hidden shrink-0 text-[12px] text-muted-foreground sm:block">
              {ideas === undefined || people === undefined
                ? "Searching..."
                : `${ideas.length + people.length} results`}
            </span>
          )}
          <kbd className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground">
            esc
          </kbd>
        </form>

        <div className="max-h-[58vh] overflow-y-auto">
          {!ready ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13.5px] text-muted-foreground">
                Type at least two characters to search ideas and people.
              </p>
            </div>
          ) : ideas === undefined || people === undefined ? (
            <div className="flex items-center justify-center py-14">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : ideas.length === 0 && people.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13.5px] text-muted-foreground">
                Nothing matches “{debounced.trim()}”.
              </p>
            </div>
          ) : (
            <div>
              {ideas.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pb-1.5 pt-3.5">
                    <p className="text-[11.5px] font-medium text-muted-foreground">
                      Ideas
                    </p>
                    <span className="text-[11.5px] tabular-nums text-muted-foreground">
                      {ideas.length}
                    </span>
                  </div>
                  <ul>
                    {ideas.map((idea) => (
                      <li key={idea._id}>
                        <button
                          type="button"
                          onClick={() => go(`/idea/${idea.slug}`)}
                          className="group flex w-full items-center justify-between gap-4 border-t border-border/60 px-4 py-3 text-left transition-colors hover:bg-surface-subtle"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[14px] font-medium text-foreground">
                              {idea.title}
                            </span>
                            <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
                              {idea.category} · {idea.wVotes + idea.lVotes} votes
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 text-[12px] font-medium tabular-nums">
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
                            <ArrowUpRight className="size-3.5 text-muted-foreground transition-colors group-hover:text-foreground" />
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {people.length > 0 && (
                <div className="pb-2">
                  <div className="flex items-center justify-between px-4 pb-1.5 pt-3.5">
                    <p className="text-[11.5px] font-medium text-muted-foreground">
                      People
                    </p>
                    <span className="text-[11.5px] tabular-nums text-muted-foreground">
                      {people.length}
                    </span>
                  </div>
                  <ul>
                    {people.map((person) => (
                      <li key={person.username}>
                        <button
                          type="button"
                          onClick={() => go(`/profile/${person.username}`)}
                          className="group flex w-full items-center justify-between gap-4 border-t border-border/60 px-4 py-3 text-left transition-colors hover:bg-surface-subtle"
                        >
                          <span className="truncate text-[13.5px]">
                            <span className="font-medium text-foreground">
                              {person.displayName}
                            </span>
                            <span className="ml-2 text-[12px] text-muted-foreground">
                              @{person.username}
                            </span>
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-subtle px-4 py-2.5 text-[11.5px] text-muted-foreground">
          <span>Press Enter for all results</span>
          <span className="hidden sm:block">One person. One vote.</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
