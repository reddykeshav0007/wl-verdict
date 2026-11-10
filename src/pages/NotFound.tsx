import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/lib/seo";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";

export default function NotFound() {
  usePageMeta({
    title: "Not found — W/L",
    description: "That page isn't part of W/L.",
    path: "/404",
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        404
      </p>
      <h1 className="mt-4 max-w-xl font-display text-[clamp(2.75rem,6vw,4.5rem)] leading-[0.98] tracking-[-0.02em]">
        This one&apos;s an L.
      </h1>
      <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
        The page doesn&apos;t exist. The ideas do, though.
      </p>
      <div className="mt-8 flex flex-wrap gap-2.5">
        <Button asChild className="h-10 gap-1.5 shadow-none">
          <Link to="/">
            Explore ideas
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-10 border-border bg-transparent shadow-none"
        >
          <Link to="/submit">Pitch an idea</Link>
        </Button>
      </div>
    </div>
  );
}
