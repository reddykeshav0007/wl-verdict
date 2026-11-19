import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaFeed } from "@/components/idea/IdeaFeed";
import { type IdeaListItem } from "@/components/idea/IdeaCard";
import { Brand } from "@/components/site/Brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const EASE = [0.22, 1, 0.36, 1] as const;

const DESKS = [
  {
    to: "/trending",
    number: "01",
    title: "Trending",
    note: "What the internet is arguing about right now.",
  },
  {
    to: "/new",
    number: "02",
    title: "New",
    note: "The latest pitches, before the crowd arrives.",
  },
  {
    to: "/featured",
    number: "03",
    title: "Featured",
    note: "A small shelf, chosen by the editors.",
  },
  {
    to: "/top-w",
    number: "04",
    title: "Top W",
    note: "The ideas people want to see built.",
  },
  {
    to: "/top-l",
    number: "05",
    title: "Top L",
    note: "The ideas the internet turned down.",
  },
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
    <div className="border-t border-white/15 pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
      {loading ? (
        <div className="h-10 w-16 animate-pulse bg-white/10" />
      ) : (
        <p className="font-display text-[clamp(2.25rem,4vw,3.4rem)] font-extrabold leading-none tracking-[-0.06em] tabular-nums">
          {formatCount(value)}
        </p>
      )}
      <p className="mt-2 text-[9px] font-medium uppercase tracking-[0.18em] text-ivory/40">
        {label}
      </p>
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
  const reduceMotion = useReducedMotion();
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

  const reveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 16 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-60px" },
          transition: { duration: 0.6, delay, ease: EASE },
        };

  return (
    <>
      {/* Front page */}
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-12 pt-10 sm:px-8 sm:pb-16 sm:pt-14 lg:pb-20 lg:pt-16">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)] lg:gap-16">
            <div>
              <motion.p
                {...reveal(0)}
                animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                className="flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground"
              >
                <span className="h-px w-8 bg-foreground/35" aria-hidden="true" />
                The internet&apos;s verdict on startup ideas
              </motion.p>

              <motion.h1
                {...reveal(0.06)}
                animate={reduceMotion ? undefined : { opacity: 1, y: 0 }}
                className="mt-6 font-display text-[clamp(3.4rem,8.4vw,7.2rem)] font-extrabold leading-[0.88] tracking-[-0.06em]"
              >
                Every idea
                <br />
                gets a{" "}
                <span className="serif-accent font-normal tracking-[-0.03em] text-foreground">
                  verdict.
                </span>
              </motion.h1>

              <motion.div {...reveal(0.12)} className="mt-8 max-w-xl">
                <p className="font-display text-[19px] font-medium leading-snug tracking-[-0.02em] sm:text-[22px]">
                  Pitch it. Let the internet decide.
                </p>
                <p className="mt-3 max-w-md text-[14px] leading-[1.75] text-muted-foreground">
                  No deck. No gatekeepers. Put the idea up, make the case, and
                  watch a community of builders, sceptics and strangers decide
                  whether it is a W or an L.
                </p>
              </motion.div>

              <motion.div
                {...reveal(0.18)}
                className="mt-8 flex flex-wrap items-center gap-2.5"
              >
                <Button asChild size="lg" className="h-12 gap-2 px-5">
                  <Link to={pitchHref}>
                    <PenLine className="size-4" />
                    Pitch Your Idea
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-12 gap-2 px-5"
                >
                  <Link to="/trending">
                    Explore Ideas
                    <ArrowUpRight className="size-4" />
                  </Link>
                </Button>
              </motion.div>

              <motion.div
                {...reveal(0.24)}
                className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-5 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
              >
                <span className="flex items-center gap-2">
                  <span className="size-1.5 bg-win" aria-hidden="true" />
                  W — build it
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-1.5 bg-lose" aria-hidden="true" />
                  L — leave it
                </span>
                <span className="hidden sm:inline">One active vote each</span>
              </motion.div>
            </div>

            {/* The verdict form: the W/L idea expressed as a ballot, not fake data. */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.14, ease: EASE }}
              className="relative"
            >
              <div className="border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <span className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    The verdict form
                  </span>
                  <span className="text-[8.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
                    No. 001
                  </span>
                </div>

                <Link
                  to="/trending"
                  className="group grid grid-cols-2"
                  aria-label="Explore live verdicts"
                >
                  <div className="relative bg-win-soft/75 p-5 transition-colors duration-500 group-hover:bg-win-soft sm:p-6">
                    <div className="flex items-start justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-win/70">
                        Verdict 01
                      </span>
                      <ArrowUpRight className="size-3.5 text-win/50 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-7 font-display text-[clamp(4.5rem,9vw,7.5rem)] font-extrabold leading-[0.7] tracking-[-0.08em] text-win sm:mt-9">
                      W
                    </p>
                    <p className="mt-8 text-[12px] font-semibold text-win">
                      It&apos;s a W.
                    </p>
                    <p className="mt-1 max-w-[10rem] text-[11.5px] leading-[1.5] text-win/75">
                      I believe in this. I would build it.
                    </p>
                  </div>

                  <div className="relative border-l border-border bg-lose-soft/65 p-5 transition-colors duration-500 group-hover:bg-lose-soft sm:p-6">
                    <div className="flex items-start justify-between">
                      <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-lose/70">
                        Verdict 02
                      </span>
                      <ArrowUpRight className="size-3.5 text-lose/50 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    </div>
                    <p className="mt-7 font-display text-[clamp(4.5rem,9vw,7.5rem)] font-extrabold leading-[0.7] tracking-[-0.08em] text-lose sm:mt-9">
                      L
                    </p>
                    <p className="mt-8 text-[12px] font-semibold text-lose">
                      It&apos;s an L.
                    </p>
                    <p className="mt-1 max-w-[10rem] text-[11.5px] leading-[1.5] text-lose/75">
                      I would not build this. Here is why.
                    </p>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-3">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
                    One person. One active vote.
                  </p>
                  <Link
                    to="/trending"
                    className="inline-flex items-center gap-1.5 text-[10px] font-medium text-foreground/70 transition-colors hover:text-foreground"
                  >
                    See live verdicts
                    <ArrowRight className="size-3" />
                  </Link>
                </div>
              </div>

              <p className="mt-3 text-right font-serif text-[13px] italic text-muted-foreground">
                The whole product, in two letters.
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Real community numbers */}
      <section className="bg-ink text-ivory">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-9 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
            <p className="flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/45">
              <span className="size-1.5 bg-win" aria-hidden="true" />
              The ledger so far
            </p>
            <p className="text-[9px] uppercase tracking-[0.16em] text-ivory/30">
              Live counts · no estimates
            </p>
          </div>

          <div className="grid gap-6 pt-6 sm:grid-cols-3 sm:gap-0">
            <Stat
              value={stats?.ideas ?? 0}
              label="Ideas pitched"
              loading={stats === undefined}
            />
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
            <p className="mt-6 max-w-xl text-[12px] leading-relaxed text-ivory/40">
              The ledger is open and the first page is blank. Every number here
              is a real vote, never a placeholder.
            </p>
          )}
        </div>
      </section>

      {/* Editors' shelf */}
      <section className="mx-auto w-full max-w-[1120px] px-5 pb-4 pt-14 sm:px-8 sm:pt-20">
        <motion.div
          {...reveal(0)}
          className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4"
        >
          <div>
            <p className="eyebrow text-foreground/55">The editors&apos; shelf</p>
            <h2 className="mt-2 font-display text-[36px] font-extrabold leading-none tracking-[-0.05em] sm:text-[44px]">
              Featured
            </h2>
          </div>
          <Link
            to="/featured"
            className="group inline-flex items-center gap-1.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors hover:text-foreground"
          >
            All featured
            <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <div className="mt-6">
          {featured === undefined ? (
            <div className="h-72 animate-pulse bg-muted" aria-hidden="true" />
          ) : featuredIdea ? (
            <motion.div {...reveal(0.05)}>
              <FeaturedIdeaCard idea={featuredIdea} />
            </motion.div>
          ) : (
            <motion.div
              {...reveal(0.05)}
              className="grid gap-8 border-y border-border bg-card/35 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center"
            >
              <span
                className="font-serif text-[84px] italic leading-[0.7] text-border"
                aria-hidden="true"
              >
                F
              </span>
              <div>
                <p className="eyebrow">Nothing pinned yet</p>
                <p className="mt-2 max-w-lg font-display text-[25px] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-[29px]">
                  The editors haven&apos;t chosen this week&apos;s entry.
                </p>
                <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
                  Featured is a hand-curated shelf, not a popularity contest.
                  Until then, the feed is where the arguments are.
                </p>
              </div>
              <Button asChild variant="outline" className="w-fit gap-1.5">
                <Link to="/trending">
                  Read the feed
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </motion.div>
          )}
        </div>
      </section>

      {/* Feed */}
      <section id="feed" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-[1000px] px-5 py-14 sm:px-8 sm:py-20">
          <motion.div
            {...reveal(0)}
            className="grid gap-6 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.62fr)] lg:items-end lg:gap-12"
          >
            <div>
              <p className="eyebrow">The feed</p>
              <h2 className="mt-3 font-display text-[clamp(2.1rem,5vw,3.25rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
                What the internet
                <br />
                is deciding.
              </h2>
            </div>
            <div className="lg:border-l lg:border-border lg:pl-7">
              <p className="max-w-sm text-[13.5px] leading-[1.75] text-muted-foreground">
                Five ways in, one question out. Read the cases, cast your vote,
                and change it if someone makes a better argument.
              </p>
              <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[9px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                {DESKS.map((desk, index) => (
                  <span key={desk.to} className="inline-flex items-center gap-2">
                    <Link
                      to={desk.to}
                      className="transition-colors hover:text-foreground"
                    >
                      {desk.title}
                    </Link>
                    {index < DESKS.length - 1 && (
                      <span className="text-border" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div {...reveal(0.06)} className="mt-2">
            <IdeaFeed initialSort="trending" pageSize={6} />
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-card/35">
        <div className="mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-8 sm:py-20">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
            <motion.div {...reveal(0)}>
              <p className="eyebrow">The loop</p>
              <h2 className="mt-3 font-display text-[clamp(2.2rem,4.2vw,3.3rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
                Pitch it.
                <br />
                Vote it.
                <br />
                <span className="serif-accent font-normal">Live with it.</span>
              </h2>
              <p className="mt-5 max-w-sm text-[13.5px] leading-[1.75] text-muted-foreground">
                W/L is not a pitch competition or a scoreboard for founders. It
                is a public argument about what deserves to exist.
              </p>
              <Link
                to={pitchHref}
                className="group mt-7 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
              >
                Put your idea up
                <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </motion.div>

            <div>
              {[
                {
                  number: "01",
                  title: "Pitch the case",
                  body: "A title, a short description, and the full argument. Two minutes and no deck. The pitch is the product here.",
                  meta: "Pitch",
                },
                {
                  number: "02",
                  title: "The internet votes",
                  body: "W means build it. L means leave it. One active verdict per person, changeable whenever a better argument lands.",
                  meta: "W / L",
                },
                {
                  number: "03",
                  title: "The verdict stands",
                  body: "Percentages move in real time. Comments test the reasoning. The strongest cases climb; the weakest get an honest archive.",
                  meta: "Verdict",
                },
              ].map((step, index) => (
                <motion.div
                  key={step.number}
                  {...reveal(index * 0.07)}
                  className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-4 border-t border-border py-6 first:border-t-0 first:pt-0 sm:grid-cols-[3.25rem_minmax(0,1fr)_5.5rem] sm:gap-6 sm:py-7"
                >
                  <span className="font-display text-[12px] font-semibold tabular-nums tracking-[0.08em] text-muted-foreground">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="font-display text-[20px] font-semibold leading-tight tracking-[-0.035em] sm:text-[22px]">
                      {step.title}
                    </h3>
                    <p className="mt-2 max-w-md text-[13px] leading-[1.7] text-muted-foreground">
                      {step.body}
                    </p>
                  </div>
                  <span className="hidden self-start justify-self-end border border-border px-2 py-1 text-[8.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground sm:block">
                    {step.meta}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="relative overflow-hidden bg-ink text-ivory">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 hidden -translate-y-1/2 opacity-[0.055] lg:block"
        >
          <Brand className="text-[300px]" />
        </div>

        <div className="relative mx-auto w-full max-w-[1120px] px-5 py-16 sm:px-8 sm:py-20">
          <motion.div {...reveal(0)} className="max-w-2xl">
            <p className="flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/40">
              <span className="size-1.5 bg-lose" aria-hidden="true" />
              Your turn
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.7rem,6vw,4.8rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
              Think you have
              <br />
              a <span className="text-win">W</span> in you?
            </h2>
            <p className="mt-5 max-w-md text-[14px] leading-[1.75] text-ivory/50">
              Put the idea up for judgment. The internet is honest, occasionally
              brutal, and surprisingly good at spotting what matters.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-2.5">
              <Button
                asChild
                size="lg"
                className="h-12 gap-1.5 border-ivory bg-ivory px-5 text-ink hover:border-ivory hover:bg-ivory/90"
              >
                <Link to={pitchHref}>
                  Pitch Your Idea
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-12 gap-1.5 border-white/20 bg-transparent px-5 text-ivory hover:border-white/40 hover:bg-white/5 hover:text-ivory"
              >
                <Link to="/new">
                  Explore Ideas
                  <ArrowDownRight className="size-4" />
                </Link>
              </Button>
            </div>
            <p className="mt-6 text-[10px] uppercase tracking-[0.16em] text-ivory/30">
              No deck. No gatekeepers. Just a verdict.
            </p>
          </motion.div>
        </div>
      </section>
    </>
  );
}
