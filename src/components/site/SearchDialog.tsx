import { api } from "@/convex/_generated/api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useQuery } from "convex/react";
import { ArrowUpRight, Loader2, Search } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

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
  const ready = debounced.trim().length >= 2;

  const ideas = useQuery(
    api.ideas.search,
    ready ? { term: debounced.trim(), limit: 6 } : "skip",
  );
  const people = useQuery(
    api.profiles.searchByUsername,
    ready ? { term: debounced.trim() } : "skip",
  );

  // Clear the query whenever the dialog closes so it opens fresh.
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
        className="top-[12%] max-h-[calc(100dvh-6rem)] translate-y-0 gap-0 overflow-hidden border-border bg-card p-0 shadow-none sm:max-w-xl"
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
            placeholder="Search ideas, categories, people"
            aria-label="Search W/L"
            className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/80"
          />
          <kbd className="hidden rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
            esc
          </kbd>
        </form>

        <div className="max-h-[52vh] overflow-y-auto p-2">
          {!ready ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Type at least two characters to search.
            </p>
          ) : ideas === undefined || people === undefined ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : ideas.length === 0 && people.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Nothing matches “{debounced.trim()}” yet.
            </p>
          ) : (
            <div className="space-y-4">
              {ideas.length > 0 && (
                <div>
                  <p className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    Ideas
                  </p>
                  <ul>
                    {ideas.map((idea) => (
                      <li key={idea._id}>
                        <button
                          type="button"
                          onClick={() => go(`/idea/${idea.slug}`)}
                          className="group flex w-full items-center justify-between gap-4 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">
                              {idea.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                              {idea.category} · {idea.wVotes + idea.lVotes} votes
                            </span>
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {people.length > 0 && (
                <div>
                  <p className="px-3 py-2 text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                    People
                  </p>
                  <ul>
                    {people.map((person) => (
                      <li key={person.username}>
                        <button
                          type="button"
                          onClick={() => go(`/profile/${person.username}`)}
                          className="flex w-full items-center justify-between gap-4 rounded-md px-3 py-2.5 text-left transition-colors hover:bg-accent"
                        >
                          <span className="truncate text-sm">
                            {person.displayName}
                            <span className="ml-2 text-xs text-muted-foreground">
                              @{person.username}
                            </span>
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground">
          <span>Press enter for all results</span>
          <span className="hidden sm:block">W/L search</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
