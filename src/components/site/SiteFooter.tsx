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
    <footer className="mt-24 border-t border-[#181818] bg-black text-white">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-12 md:grid-cols-[1.6fr_0.7fr_0.7fr]">
          <div>
            <Link
              to="/"
              className="inline-flex transition-opacity hover:opacity-80"
              aria-label="W/L — home"
            >
              <Brand className="text-[28px]" />
            </Link>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-[#737373]">
              Every idea gets a verdict. Pitch it, and let the internet decide
              whether it deserves to exist.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] font-medium">
              <span className="text-[#4caf78]">W — Build it</span>
              <span className="text-[#e36d6d]">L — Leave it</span>
            </div>
          </div>

          <nav aria-label="Explore">
            <p className="text-[12px] font-medium text-[#737373]">Explore</p>
            <ul className="mt-4 space-y-2.5">
              {EXPLORE.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[14px] text-[#a1a1a1] transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Participate">
            <p className="text-[12px] font-medium text-[#737373]">Participate</p>
            <ul className="mt-4 space-y-2.5">
              {TAKE_PART.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-[14px] text-[#a1a1a1] transition-colors hover:text-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-[#181818] pt-6 text-[12px] text-[#525252] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} W/L</p>
          <p>One person. One vote.</p>
        </div>
      </div>
    </footer>
  );
}
