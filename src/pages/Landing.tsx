import { IdeaFeed } from "@/components/idea/IdeaFeed";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { formatCount } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowDownRight, ArrowRight, ArrowUpRight, PenLine } from "lucide-react";
import { Link } from "react-router";

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Landing() {
  usePageMeta({
    title: "W/L — Every idea gets a verdict.",
    description:
      "Pitch a startup idea. The internet votes W or L. Every idea gets a verdict.",
    path: "/",
  });

  const { isAuthenticated } = useAuth();
  const stats = useQuery(api.ideas.communityStats);
  const reduceMotion = useReducedMotion();
  const pitchHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";

  const reveal = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: EASE },
        };

  return (
    <>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-5 pb-14 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:pb-24 lg:pt-24">
          <div className="grid items-end gap-12 lg:grid-cols-[1.45fr_0.55fr] lg:gap-16">
            <div>
              <motion.p
                {...reveal(0)}
                className="flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground"
              >
                <span className="h-px w-7 bg-foreground/30" aria-hidden="true" />
                The internet&apos;s verdict on startup ideas
              </motion.p>

              <motion.h1
                {...reveal(0.06)}
                className="mt-6 font-display text-[clamp(3.1rem,8vw,6.25rem)] leading-[0.92] tracking-[-0.02em] text-foreground"
              >
                Every idea
                <br />
                gets a verdict.
              </motion.h1>

              <motion.p
                {...reveal(0.12)}
                className="mt-7 max-w-lg text-[16px] leading-relaxed text-muted-foreground sm:text-[17px]"
              >
                The internet decides whether your next big idea is a W or an L.
                Pitch it, and find out if anyone would actually build it.
              </motion.p>

              <motion.div {...reveal(0.18)} className="mt-9 flex flex-wrap gap-2.5">
                <Button
                  asChild
                  size="lg"
                  className="h-11 gap-1.5 px-5 shadow-none"
                >
                  <Link to={pitchHref}>
                    <PenLine className="size-4" />
                    Pitch an idea
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="h-11 gap-1.5 border-border bg-transparent px-5 shadow-none hover:bg-secondary"
                >
                  <a href="#feed">
                    Explore ideas
                    <ArrowDownRight className="size-4" />
                  </a>
                </Button>
              </motion.div>

              <motion.p
                {...reveal(0.24)}
                className="mt-6 text-[11.5px] tabular-nums text-muted-foreground"
              >
                {stats === undefined ? (
                  <span className="inline-block h-3 w-40 animate-pulse rounded-full bg-muted" />
                ) : stats.ideas > 0 ? (
                  <>
                    {formatCount(stats.ideas)}{" "}
                    {stats.ideas === 1 ? "idea" : "ideas"} ·{" "}
                    {formatCount(stats.votes)}{" "}
                    {stats.votes === 1 ? "verdict" : "verdicts"} cast
                  </>
                ) : (
                  "A new home for honest verdicts. Be early."
                )}
              </motion.p>
            </div>

            <motion.aside
              {...reveal(0.16)}
              className="border border-border bg-card p-6"
              aria-label="How a verdict works"
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                How a verdict works
              </p>

              <div className="mt-5 space-y-4">
                <div className="flex gap-3.5">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded border border-win/30 bg-win-soft text-[13px] font-semibold text-win">
                    W
                  </span>
                  <div>
                    <p className="text-[14px] font-medium leading-none">
                      It&apos;s a W.
                    </p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                      I believe in this. I&apos;d build it.
                    </p>
                  </div>
                </div>

                <div className="h-px bg-border" aria-hidden="true" />

                <div className="flex gap-3.5">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded border border-lose/25 bg-lose-soft text-[13px] font-semibold text-lose">
                    L
                  </span>
                  <div>
                    <p className="text-[14px] font-medium leading-none">
                      It&apos;s an L.
                    </p>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
                      I don&apos;t think this will work.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-[11px] text-muted-foreground">
                <span>One vote each.</span>
                <span>Change it anytime.</span>
              </div>
            </motion.aside>
          </div>
        </div>
      </section>

      {/* Explore feed */}
      <section id="feed" className="scroll-mt-20">
        <div className="mx-auto w-full max-w-4xl px-5 py-14 sm:px-8 sm:py-20">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                The feed
              </p>
              <h2 className="mt-2 font-display text-[34px] leading-none tracking-[-0.015em] sm:text-[40px]">
                Ideas awaiting a verdict
              </h2>
            </div>
            <Link
              to="/new"
              className="group inline-flex items-center gap-1.5 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Latest pitches
              <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <IdeaFeed initialSort="trending" />
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-border bg-card/40">
        <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <div className="max-w-xl">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              The loop
            </p>
            <h2 className="mt-2 font-display text-[34px] leading-[1.05] tracking-[-0.015em] sm:text-[40px]">
              Pitch. Vote. Discover what survives.
            </h2>
          </div>

          <div className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {[
              {
                step: "01",
                title: "Pitch it",
                body: "A name, a short pitch, and the full case. Two minutes, no deck required.",
              },
              {
                step: "02",
                title: "The internet votes",
                body: "W means build it. L means leave it. One active verdict per person, changeable.",
              },
              {
                step: "03",
                title: "The verdict lands",
                body: "Percentages update live. The comments decide whether the argument holds up.",
              },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.5, delay: index * 0.08, ease: EASE }}
                className="border-t border-border pt-5"
              >
                <span className="text-[11px] tabular-nums tracking-[0.16em] text-muted-foreground">
                  {item.step}
                </span>
                <h3 className="mt-3 text-[16px] font-medium tracking-tight">
                  {item.title}
                </h3>
                <p className="mt-2 max-w-xs text-[13.5px] leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section>
        <div className="mx-auto w-full max-w-6xl px-5 pt-16 sm:px-8 sm:pt-20">
          <div className="flex flex-col items-start justify-between gap-8 border border-border bg-card px-6 py-10 sm:px-10 sm:py-12 lg:flex-row lg:items-center">
            <div>
              <h2 className="max-w-lg font-display text-[34px] leading-[1.05] tracking-[-0.015em] sm:text-[42px]">
                Think you have a W in you?
              </h2>
              <p className="mt-3 max-w-md text-[14px] leading-relaxed text-muted-foreground">
                Put the idea up for judgment. The internet is honest, occasionally
                brutal, and surprisingly good at spotting what matters.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3">
              <Button asChild size="lg" className="h-11 gap-1.5 px-5 shadow-none">
                <Link to={pitchHref}>
                  Pitch an idea
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>
              <Link
                to="/new"
                className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
              >
                or read what others are pitching
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
