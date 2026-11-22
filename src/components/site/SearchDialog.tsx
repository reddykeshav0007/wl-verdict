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
        className="top-[12%] max-h-[calc(100dvh-4rem)] translate-y-0 gap-0 overflow-hidden rounded-[8px] border-[#222222] bg-[#0d0d0d] p-0 shadow-none sm:max-w-2xl"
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
          className="flex items-center gap-3 border-b border-[#222222] bg-black px-4"
        >
          <Search className="size-4 shrink-0 text-[#737373]" />
          <input
            autoFocus
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Search ideas, categories, people..."
            aria-label="Search W/L"
            className="h-14 w-full bg-transparent text-[15px] text-white outline-none placeholder:text-[#525252]"
          />
          {ready && (
            <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-[#737373] sm:block">
              {ideas === undefined || people === undefined
                ? "..."
                : `${ideas.length + people.length}`}
            </span>
          )}
          <kbd className="rounded-[4px] border border-[#222222] bg-[#0d0d0d] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#737373]">
            esc
          </kbd>
        </form>

        <div className="max-h-[58vh] overflow-y-auto">
          {!ready ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13px] text-[#737373]">
                Type at least two characters to search ideas or people.
              </p>
            </div>
          ) : ideas === undefined || people === undefined ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="size-4 animate-spin text-[#737373]" />
            </div>
          ) : ideas.length === 0 && people.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-[13px] text-[#737373]">
                No matches for &ldquo;{debounced.trim()}&rdquo;.
              </p>
            </div>
          ) : (
            <div>
              {ideas.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-4 pb-2 pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                      Ideas
                    </p>
                    <span className="font-mono text-[11px] tabular-nums text-[#525252]">
                      {ideas.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-[#181818] border-t border-[#181818]">
                    {ideas.map((idea) => {
                      const total = idea.wVotes + idea.lVotes;
                      const wPct =
                        total > 0 ? Math.round((idea.wVotes / total) * 100) : 0;
                      return (
                        <li key={idea._id}>
                          <button
                            type="button"
                            onClick={() => go(`/idea/${idea.slug}`)}
                            className="group flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#111111]"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-[14px] font-medium text-white">
                                {idea.title}
                              </span>
                              <span className="mt-0.5 block truncate text-[12px] text-[#737373]">
                                {idea.category} · {total}{" "}
                                {total === 1 ? "vote" : "votes"}
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2 font-mono text-[12px] tabular-nums">
                              <span className="text-[#4caf78]">
                                {total > 0 ? `${wPct}%` : "—"}
                              </span>
                              <span className="text-[#383838]">/</span>
                              <span className="text-[#e36d6d]">
                                {total > 0 ? `${100 - wPct}%` : "—"}
                              </span>
                              <ArrowUpRight className="size-3.5 text-[#525252] transition-colors group-hover:text-white" />
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {people.length > 0 && (
                <div className="pb-2">
                  <div className="flex items-center justify-between border-t border-[#181818] px-4 pb-2 pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                      People
                    </p>
                    <span className="font-mono text-[11px] tabular-nums text-[#525252]">
                      {people.length}
                    </span>
                  </div>
                  <ul className="divide-y divide-[#181818] border-t border-[#181818]">
                    {people.map((person) => (
                      <li key={person.username}>
                        <button
                          type="button"
                          onClick={() => go(`/profile/${person.username}`)}
                          className="group flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-[#111111]"
                        >
                          <span className="truncate text-[14px]">
                            <span className="font-medium text-white">
                              {person.displayName}
                            </span>
                            <span className="ml-2 text-[12px] text-[#737373]">
                              @{person.username}
                            </span>
                          </span>
                          <ArrowUpRight className="size-3.5 shrink-0 text-[#525252] transition-colors group-hover:text-white" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#222222] bg-black px-4 py-2.5 text-[11px] text-[#525252]">
          <span>Press Enter for full results</span>
          <span className="hidden sm:block">One person. One vote.</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
