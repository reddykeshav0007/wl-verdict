import { Brand } from "@/components/site/Brand";
import { Link } from "react-router";

const EXPLORE = [
  { to: "/trending", label: "Trending" },
  { to: "/new", label: "New" },
  { to: "/featured", label: "Featured" },
  { to: "/top-w", label: "Top W" },
  { to: "/top-l", label: "Top L" },
];

const TAKE_PART = [
  { to: "/submit", label: "Pitch an idea" },
  { to: "/search", label: "Search" },
  { to: "/dashboard", label: "Your ledger" },
];

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-white/10 bg-ink text-ivory">
      <div className="mx-auto w-full max-w-[1240px] px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.6fr_0.7fr_0.7fr]">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/40">
              The verdict ledger
            </p>
            <Link
              to="/"
              className="group mt-6 inline-flex"
              aria-label="W/L — home"
            >
              <Brand className="text-[64px] text-ivory sm:text-[82px]" />
            </Link>
            <p className="mt-6 max-w-sm text-[14px] leading-relaxed text-ivory/55">
              Every idea gets a verdict. Pitch it, and let the internet decide
              whether it deserves to exist.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] font-semibold uppercase tracking-[0.16em]">
              <span className="flex items-center gap-2 text-ivory/65">
                <span className="h-3 w-1 bg-win" aria-hidden="true" />
                W — build it
              </span>
              <span className="flex items-center gap-2 text-ivory/65">
                <span className="h-3 w-1 bg-lose" aria-hidden="true" />
                L — leave it
              </span>
            </div>
          </div>

          <nav aria-label="Explore">
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/35">
              Explore
            </p>
            <ul className="mt-5 space-y-3">
              {EXPLORE.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-2 text-[13px] text-ivory/65 transition-colors hover:text-ivory"
                  >
                    <span className="h-px w-0 bg-win transition-[width] duration-300 group-hover:w-4" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Take part">
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/35">
              Take part
            </p>
            <ul className="mt-5 space-y-3">
              {TAKE_PART.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="group inline-flex items-center gap-2 text-[13px] text-ivory/65 transition-colors hover:text-ivory"
                  >
                    <span className="h-px w-0 bg-lose transition-[width] duration-300 group-hover:w-4" />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-[10px] text-ivory/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} W/L. Ideas belong to the people who pitch them.</p>
          <p className="tracking-[0.16em] uppercase">
            One person. One vote. No scoreboard.
          </p>
        </div>
      </div>
    </footer>
  );
}
