import { FeaturedIdeaCard } from "@/components/idea/FeaturedIdeaCard";
import { IdeaFeed } from "@/components/idea/IdeaFeed";
import { type IdeaListItem } from "@/components/idea/IdeaCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { formatCount } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";

const EASE = [0.22, 1, 0.36, 1] as const;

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
    <div className="px-6 py-6 sm:py-7">
      {loading ? (
        <div className="h-9 w-16 rounded bg-[#141414]" />
      ) : (
        <p className="font-mono text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
          {formatCount(value)}
        </p>
      )}
      <p className="mt-2.5 text-[13px] text-[#737373]">{label}</p>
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
          initial: { opacity: 0, y: 12 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-50px" },
          transition: { duration: 0.45, delay, ease: EASE },
        };

  return (
    <div className="bg-black text-white">
      {/* Hero */}
      <section className="border-b border-[#181818]">
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:gap-16">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Startup idea verdicts
              </p>

              <h1 className="mt-4 text-[clamp(2.75rem,6.5vw,4.75rem)] font-bold leading-[1.03] tracking-[-0.04em] text-white">
                Every idea gets a verdict.
              </h1>

              <p className="mt-5 max-w-xl text-[18px] font-medium leading-snug tracking-[-0.015em] text-[#e5e5e5] sm:text-[21px]">
                Pitch it. Let the internet decide.
              </p>

              <p className="mt-3 max-w-lg text-[15px] leading-[1.65] text-[#a1a1a1]">
                No deck. No gatekeepers. Share a startup idea, make the case,
                and see whether the community votes W to build it or L to leave
                it.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link to={pitchHref}>Pitch Your Idea</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/trending">
                    Explore Ideas
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* Minimal Verdict Preview Panel */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
            >
              <Link
                to="/trending"
                className="group block overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808] transition-colors duration-150 hover:border-[#383838]"
                aria-label="Explore live verdicts"
              >
                <div className="flex items-center justify-between border-b border-[#181818] px-5 py-3 text-[12px] text-[#737373]">
                  <span>How verdicts work</span>
                  <ArrowUpRight className="size-3.5 text-[#525252] transition-colors group-hover:text-white" />
                </div>

                <div className="grid grid-cols-2 divide-x divide-[#181818]">
                  <div className="bg-[#102219]/60 p-6 transition-colors duration-150 group-hover:bg-[#102219]/85 sm:p-7">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#4caf78]/80">
                      Build it
                    </span>
                    <p className="mt-5 text-[clamp(3.25rem,6vw,4.5rem)] font-bold leading-none tracking-[-0.05em] text-[#4caf78]">
                      W
                    </p>
                    <p className="mt-5 text-[13px] font-medium text-white">
                      It&apos;s a W
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                      Strong wedge, real problem, worth shipping.
                    </p>
                  </div>

                  <div className="bg-[#261515]/60 p-6 transition-colors duration-150 group-hover:bg-[#261515]/85 sm:p-7">
                    <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#e36d6d]/80">
                      Leave it
                    </span>
                    <p className="mt-5 text-[clamp(3.25rem,6vw,4.5rem)] font-bold leading-none tracking-[-0.05em] text-[#e36d6d]">
                      L
                    </p>
                    <p className="mt-5 text-[13px] font-medium text-white">
                      It&apos;s an L
                    </p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                      Weak demand, crowded, or better left unbuilt.
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#181818] px-5 py-3 text-[12px] text-[#737373]">
                  <span>One person. One active vote.</span>
                  <span className="text-white/80 group-hover:text-white">
                    See live feed
                  </span>
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Real Community Stats */}
      <section className="mx-auto w-full max-w-[1200px] px-5 pt-10 sm:px-8">
        <div className="grid divide-y divide-[#181818] rounded-[8px] border border-[#222222] bg-[#080808] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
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
            label="Comments posted"
            loading={stats === undefined}
          />
        </div>
      </section>

      {/* Featured Spotlight */}
      <section className="mx-auto w-full max-w-[1200px] px-5 pt-16 sm:px-8 sm:pt-20">
        <motion.div
          {...reveal(0)}
          className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#181818] pb-4"
        >
          <div>
            <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-white sm:text-[32px]">
              Featured
            </h2>
          </div>
          <Link
            to="/featured"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
          >
            All featured
            <ArrowRight className="size-3.5" />
          </Link>
        </motion.div>

        <div className="mt-6">
          {featured === undefined ? (
            <div
              className="h-64 rounded-[8px] border border-[#222222] bg-[#080808]"
              aria-hidden="true"
            />
          ) : featuredIdea ? (
            <motion.div {...reveal(0.05)}>
              <FeaturedIdeaCard idea={featuredIdea} />
            </motion.div>
          ) : (
            <div className="flex flex-col justify-between gap-6 rounded-[8px] border border-[#222222] bg-[#080808] p-7 sm:flex-row sm:items-center sm:p-9">
              <div>
                <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Curated shelf
                </p>
                <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-white">
                  No featured idea pinned right now.
                </p>
                <p className="mt-1.5 max-w-md text-[14px] text-[#a1a1a1]">
                  Moderators highlight standout pitches here. Browse the live
                  feed below to vote on recent ideas.
                </p>
              </div>
              <Button asChild variant="outline" className="w-fit shrink-0">
                <Link to="/trending">
                  Browse trending
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Main Feed */}
      <section id="feed" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-[1200px] px-5 pt-16 sm:px-8 sm:pt-20">
          <motion.div
            {...reveal(0)}
            className="flex flex-col justify-between gap-4 pb-6 md:flex-row md:items-end"
          >
            <div>
              <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-white sm:text-[32px]">
                What the internet is deciding
              </h2>
              <p className="mt-2 max-w-xl text-[15px] text-[#a1a1a1]">
                Read the pitch, cast your vote, and change your verdict if a
                better argument shows up.
              </p>
            </div>
            <Link
              to="/trending"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
            >
              View full ledger
              <ArrowUpRight className="size-3.5" />
            </Link>
          </motion.div>

          <IdeaFeed initialSort="trending" pageSize={6} />
        </div>
      </section>

      {/* Simple Process */}
      <section className="mx-auto w-full max-w-[1200px] px-5 pt-20 sm:px-8 sm:pt-24">
        <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-7 sm:p-10">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                How it works
              </p>
              <h2 className="mt-3 text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-white sm:text-[34px]">
                Pitch it. Vote it. Live with it.
              </h2>
              <p className="mt-3 max-w-sm text-[14.5px] leading-relaxed text-[#a1a1a1]">
                W/L strips away pitch theater. Put the core argument in front of
                builders and skeptics and see where the split lands.
              </p>
            </div>

            <div className="divide-y divide-[#181818]">
              {[
                {
                  number: "01",
                  title: "Pitch the case",
                  body: "A clear title, a short pitch, and the full argument. Published in two minutes without slides.",
                },
                {
                  number: "02",
                  title: "Cast W or L",
                  body: "W means build it. L means leave it. One active vote per person, editable anytime.",
                },
                {
                  number: "03",
                  title: "Watch the verdict form",
                  body: "Vote splits update live as discussion tests the reasoning.",
                },
              ].map((step) => (
                <div
                  key={step.number}
                  className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-4 py-5 first:pt-0 last:pb-0"
                >
                  <span className="font-mono text-[12px] font-medium tabular-nums text-[#525252]">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-[17px] font-semibold text-white">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#a1a1a1]">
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
      <section className="mx-auto w-full max-w-[1200px] px-5 pt-20 sm:px-8 sm:pt-24">
        <div className="rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-12 text-center sm:px-10 sm:py-16">
          <h2 className="mx-auto max-w-xl text-[30px] font-bold leading-[1.1] tracking-[-0.03em] text-white sm:text-[42px]">
            Think you have a{" "}
            <span className="text-[#4caf78]">W</span> in you?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[#a1a1a1]">
            Put the idea up for judgment. Get an honest signal before you spend
            months building.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to={pitchHref}>Pitch Your Idea</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/new">Explore New Ideas</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
