import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/lib/seo";
import { ArrowRight } from "lucide-react";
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
    <div className="mx-auto w-full max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
      <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-8 sm:p-12">
        <p className="font-mono text-[13px] font-medium text-[#737373]">404</p>
        <h1 className="mt-4 max-w-xl text-[clamp(2.25rem,5vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.035em] text-white">
          This one&apos;s an <span className="text-[#e36d6d]">L</span>.
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-[1.65] text-[#a1a1a1]">
          The page doesn&apos;t exist. The ideas do, though. Start with a live
          feed or put a better idea in front of the internet.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link to="/trending">
              Explore ideas
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/submit">Pitch an idea</Link>
          </Button>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#181818] pt-5">
          <span className="text-[12px] text-[#737373]">Browse feeds</span>
          {LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="text-[13px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
