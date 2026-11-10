import { Brand } from "@/components/site/Brand";
import { Link } from "react-router";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Link to="/" className="group inline-flex" aria-label="W/L — home">
              <Brand className="text-[20px]" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Every idea gets a verdict. Pitch it, and let the internet decide
              whether it deserves to exist.
            </p>
            <div className="mt-6 flex items-center gap-4 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-win" aria-hidden="true" />
                W — build it
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-lose" aria-hidden="true" />
                L — leave it
              </span>
            </div>
          </div>

          <nav aria-label="Platform">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Platform
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Explore
                </Link>
              </li>
              <li>
                <Link
                  to="/trending"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Trending
                </Link>
              </li>
              <li>
                <Link
                  to="/new"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  New
                </Link>
              </li>
              <li>
                <Link
                  to="/controversial"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Controversial
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Take part">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Take part
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/submit"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Pitch an idea
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Search
                </Link>
              </li>
              <li>
                <Link
                  to="/dashboard"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  Your ideas
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} W/L. Ideas are owned by the people who pitch them.</p>
          <p className="tracking-[0.14em] uppercase">Pitch it. Let the internet decide.</p>
        </div>
      </div>
    </footer>
  );
}
