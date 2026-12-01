import { Brand } from "@/components/site/Brand";
import { Link } from "react-router";

const EXPLORE = [
  { to: "/trending", label: "Trending" },
  { to: "/new", label: "New" },
  { to: "/featured", label: "Featured" },
  { to: "/top-w", label: "Top W" },
  { to: "/top-l", label: "Top L" },
];

const PARTICIPATE = [
  { to: "/submit", label: "Pitch an idea" },
  { to: "/search", label: "Search" },
  { to: "/dashboard", label: "Your ledger" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface-subtle text-foreground">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.6fr_0.7fr_0.7fr]">
          <div>
            <Link
              to="/"
              className="inline-flex text-[28px]"
              aria-label="W/L — home"
            >
              <Brand />
            </Link>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-muted-foreground">
              Every idea gets a verdict. Pitch it, and let the internet decide
              whether it deserves to exist.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-muted-foreground">
              <span>
                <span className="font-semibold text-win">W</span> — build it
              </span>
              <span>
                <span className="font-semibold text-lose">L</span> — leave it
              </span>
            </div>
          </div>

          <nav aria-label="Explore">
            <p className="text-[12px] font-semibold text-foreground">Explore</p>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Take part">
            <p className="text-[12px] font-semibold text-foreground">
              Take part
            </p>
            <ul className="mt-4 space-y-2.5">
              {PARTICIPATE.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-[12px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} W/L. Ideas belong to the people who pitch them.</p>
          <p>One person. One vote.</p>
        </div>
      </div>
    </footer>
  );
}
