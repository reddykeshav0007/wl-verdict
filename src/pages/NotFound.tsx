import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/lib/seo";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  usePageMeta({
    title: "Page not found — W/L",
    description: "This page does not exist on W/L.",
    path: "/404",
  });

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-16 sm:px-8 sm:py-24">
      <p className="text-[13px] font-medium tabular-nums text-[#737373]">404</p>
      <h1 className="mt-3 max-w-xl font-display text-[clamp(2.1rem,5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-white">
        Page not found.
      </h1>
      <p className="mt-3 max-w-md text-[15px] leading-[1.6] text-[#a1a1a1]">
        The page you requested does not exist.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild size="lg">
          <Link to="/trending">
            Browse ideas
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link to="/submit">Submit idea</Link>
        </Button>
      </div>
    </div>
  );
}
