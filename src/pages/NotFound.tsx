import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/lib/seo";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";

const LINKS = [
  { to: "/trending", label: "Trending" },
  { to: "/new", label: "New" },
  { to: "/featured", label: "Featured" },
  { to: "/top-w", label: "Top W" },
  { to: "/top-l", label: "Top L" },
];

export default function NotFound() {
  usePageMeta({
    title: "Not found — W/L",
    description: "That page isn't part of W/L.",
    path: "/404",
  });

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 py-16 sm:px-8 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1fr)] lg:items-end">
        <div>
          <p
            className="font-serif text-[clamp(7rem,16vw,12rem)] italic leading-[0.65] tracking-[-0.06em] text-border"
            aria-hidden="true"
          >
            404
          </p>
          <p className="eyebrow mt-8 text-foreground/55">Page not found</p>
        </div>
        <div className="lg:border-l lg:border-border lg:pl-10">
          <h1 className="font-display text-[clamp(2.6rem,6vw,4.4rem)] font-extrabold leading-[0.95] tracking-[-0.055em]">
            This one&apos;s
            <br />
            an <span className="text-lose">L</span>.
          </h1>
          <p className="mt-5 max-w-md text-[13.5px] leading-[1.75] text-muted-foreground">
            The page doesn&apos;t exist. The ideas do, though. Start with a feed
            or put a better idea in front of the internet.
          </p>
          <div className="mt-7 flex flex-wrap gap-2.5">
            <Button asChild className="h-10 gap-1.5">
              <Link to="/trending">
                Explore ideas
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10">
              <Link to="/submit">Pitch an idea</Link>
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-14 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Try a desk
          </span>
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
