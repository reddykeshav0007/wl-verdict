import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaFeed } from "@/components/idea/IdeaFeed";
import { type IdeaListItem } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const DESKS = [
  { to: "/trending", title: "Trending" },
  { to: "/new", title: "New" },
  { to: "/featured", title: "Featured" },
  { to: "/top-w", title: "Top W" },
  { to: "/top-l", title: "Top L" },
];

function Stat({
  value,
  label,
  loading,
}: {
  value: number;
  label: string;
  loading: boolean;
}) {
  return (
    <div className="border-t border-border pt-5 sm:border-l sm:border-t-0 sm:pl-8 sm:pt-0">
      {loading ? (
        <div className="h-9 w-16 animate-pulse rounded bg-muted" />
      ) : (
        <p className="text-[clamp(2rem,3.6vw,2.75rem)] font-semibold leading-none tracking-[-0.03em] text-foreground tabular-nums">
          {formatCount(value)}
        </p>
      )}
      <p className="mt-2 text-[13px] text-muted-foreground">{label}</p>
    </div>
  );
}

export default function Landing() {
  usePageMeta({
    title: "W/L — Every idea gets a verdict.",
    description:
      "Pitch a startup idea. The internet votes W or L. Every idea gets a verdict.",
    path: "/",
  });

  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState<
    { ideas: number; votes: number; comments: number } | undefined
  >(undefined);
  const [featured, setFeatured] = useState<IdeaListItem[] | undefined>(
    undefined,
  );
  const pitchHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";
  const featuredIdea = featured?.[0];
  const emptyLedger = stats !== undefined && stats.ideas === 0;

  useEffect(() => {
    let active = true;
    const fetchLanding = async () => {
      try {
        const [nextStats, nextFeatured] = await Promise.all([
          apiJson<{ ideas: number; votes: number; comments: number }>(
            "/api/stats",
          ),
          apiJson<IdeaListItem[]>("/api/ideas?sort=featured&limit=1"),
        ]);
        if (active) {
          setStats(nextStats);
          setFeatured(nextFeatured);
        }
      } catch {
        if (active) {
          setStats({ ideas: 0, votes: 0, comments: 0 });
          setFeatured([]);
        }
      }
    };
    void fetchLanding();
    const onChange = () => {
      void fetchLanding();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, []);

  return (
    <>
      {/* Hero */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto w-full max-w-[1120px] px-5 pb-16 pt-14 sm:px-8 sm:pb-24 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:gap-16">
            <div>
              <h1 className="text-[clamp(2.85rem,6.5vw,4.75rem)] font-semibold leading-[1.03] tracking-[-0.035em] text-foreground">
                Every idea
                <br />
                gets a verdict.
              </h1>

              <p className="mt-6 max-w-lg text-[17px] leading-[1.6] text-muted-foreground sm:text-[19px]">
                Pitch a startup idea in two minutes. Builders, sceptics, and
                strangers vote{" "}
                <span className="font-semibold text-win">W</span> or{" "}
                <span className="font-semibold text-lose">L</span> and debate
                whether it should exist.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg" className="h-11 px-5">
                  <Link to={pitchHref}>Pitch your idea</Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 gap-1.5 px-5"
                >
                  <Link to="/trending">
                    Explore ideas
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-border pt-5 text-[13px] text-muted-foreground">
                <span>
                  <strong className="font-semibold text-win">W</strong> — Worth
                  building
                </span>
                <span>
                  <strong className="font-semibold text-lose">L</strong> — Leave
                  it
                </span>
                <span className="hidden sm:inline">One active vote each</span>
              </div>
            </div>

            {/* Minimal W / L choice visual */}
            <div>
              <Link
                to="/trending"
                className="group block overflow-hidden rounded-xl border border-border bg-background transition-colors hover:border-foreground/25"
                aria-label="Explore live verdicts"
              >
                <div className="grid grid-cols-2">
                  <div className="bg-win-soft/70 p-6 transition-colors group-hover:bg-win-soft sm:p-8">
                    <p className="text-[clamp(3.25rem,6vw,4.75rem)] font-semibold leading-none tracking-[-0.04em] text-win">
                      W
                    </p>
                    <p className="mt-7 text-[15px] font-semibold text-win">
                      Build it
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-win/80">
                      Real problem, clear wedge, worth shipping.
                    </p>
                  </div>

                  <div className="border-l border-border bg-lose-soft/60 p-6 transition-colors group-hover:bg-lose-soft sm:p-8">
                    <p className="text-[clamp(3.25rem,6vw,4.75rem)] font-semibold leading-none tracking-[-0.04em] text-lose">
                      L
                    </p>
                    <p className="mt-7 text-[15px] font-semibold text-lose">
                      Leave it
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-lose/80">
                      Weak demand, crowded market, or flawed premise.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border bg-background px-5 py-3 text-[12.5px] text-muted-foreground">
                  <span>One person, one active vote</span>
                  <span className="inline-flex items-center gap-1 font-medium text-foreground">
                    Live verdicts
                    <ArrowUpRight className="size-3.5" />
                  </span>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Community numbers */}
      <section className="border-b border-border bg-surface-subtle">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-8 sm:py-12">
          <div className="grid gap-6 sm:grid-cols-3 sm:gap-0">
            <div className="sm:pr-8">
              {stats === undefined ? (
                <div className="h-9 w-16 animate-pulse rounded bg-muted" />
              ) : (
                <p className="text-[clamp(2rem,3.6vw,2.75rem)] font-semibold leading-none tracking-[-0.03em] text-foreground tabular-nums">
                  {formatCount(stats.ideas)}
                </p>
              )}
              <p className="mt-2 text-[13px] text-muted-foreground">
                Ideas pitched
              </p>
            </div>
            <Stat
              value={stats?.votes ?? 0}
              label="Verdicts cast"
              loading={stats === undefined}
            />
            <Stat
              value={stats?.comments ?? 0}
              label="Arguments filed"
              loading={stats === undefined}
            />
          </div>

          {emptyLedger && (
            <p className="mt-6 max-w-xl text-[13px] text-muted-foreground">
              Every count reflects real community submissions and votes.
            </p>
          )}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto w-full max-w-[1120px] px-5 pb-4 pt-14 sm:px-8 sm:pt-16">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border pb-4">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-foreground sm:text-[32px]">
            Featured
          </h2>
          <Link
            to="/featured"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            All featured
            <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="mt-6">
          {featured === undefined ? (
            <div
              className="h-64 animate-pulse rounded-xl bg-muted"
              aria-hidden="true"
            />
          ) : featuredIdea ? (
            <FeaturedIdeaCard idea={featuredIdea} />
          ) : (
            <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-surface-subtle px-6 py-8 sm:flex-row sm:items-center sm:px-8">
              <div>
                <p className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                  No featured idea pinned right now.
                </p>
                <p className="mt-1.5 max-w-md text-[14px] leading-relaxed text-muted-foreground">
                  Featured highlights hand-picked pitches worth reading closely.
                  Browse the active feed in the meantime.
                </p>
              </div>
              <Button asChild variant="outline" className="shrink-0 gap-1.5 bg-background">
                <Link to="/trending">
                  Browse trending
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Feed */}
      <section id="feed" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-[1000px] px-5 py-14 sm:px-8 sm:py-16">
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-6 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-foreground sm:text-[34px]">
                What the internet is deciding
              </h2>
              <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-muted-foreground">
                Read the cases, cast your vote, and change it if someone makes a
                stronger argument.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
              {DESKS.map((desk) => (
                <Link
                  key={desk.to}
                  to={desk.to}
                  className="transition-colors hover:text-foreground"
                >
                  {desk.title}
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-2">
            <IdeaFeed initialSort="trending" pageSize={6} />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-border bg-surface-subtle">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div>
              <h2 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[34px]">
                Pitch it. Vote it. Live with it.
              </h2>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-muted-foreground">
                W/L is a public argument about what deserves to exist — stripped
                of pitch theatre.
              </p>
              <Link
                to={pitchHref}
                className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-foreground transition-colors hover:text-muted-foreground"
              >
                Put your idea up
                <ArrowUpRight className="size-4" />
              </Link>
            </div>

            <div className="divide-y divide-border">
              {[
                {
                  number: "01",
                  title: "Pitch the case",
                  body: "A title, a short pitch, and the full reasoning. Two minutes, no deck required.",
                },
                {
                  number: "02",
                  title: "The community votes",
                  body: "W means build it. L means leave it. One active vote per person, editable anytime.",
                },
                {
                  number: "03",
                  title: "The verdict stands",
                  body: "Percentages update in real time while comments test the core assumptions.",
                },
              ].map((step) => (
                <div
                  key={step.number}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 py-6 first:pt-0 last:pb-0 sm:gap-6"
                >
                  <span className="text-[13px] font-medium tabular-nums text-muted-foreground">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-border bg-background">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl">
            <h2 className="text-[clamp(2.1rem,4.5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground">
              Think you have a <span className="text-win">W</span> in you?
            </h2>
            <p className="mt-4 text-[16px] leading-relaxed text-muted-foreground">
              Put your idea up for honest judgment from builders and sceptics.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-11 px-5">
                <Link to={pitchHref}>Pitch your idea</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 gap-1.5 px-5"
              >
                <Link to="/new">
                  Browse newest
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
