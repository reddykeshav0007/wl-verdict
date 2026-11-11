import { Brand } from "@/components/site/Brand";
import { SearchDialog } from "@/components/site/SearchDialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

const NAV = [
  { href: "/trending", label: "Trending", index: "01" },
  { href: "/new", label: "New", index: "02" },
  { href: "/featured", label: "Featured", index: "03" },
  { href: "/top-w", label: "Top W", index: "04" },
  { href: "/top-l", label: "Top L", index: "05" },
];

function Avatar({
  name,
  image,
  size = "sm",
}: {
  name: string;
  image?: string;
  size?: "sm" | "md";
}) {
  const dimension = size === "sm" ? "size-8 text-[10px]" : "size-10 text-xs";
  if (image) {
    return (
      <img
        src={image}
        alt=""
        className={cn(
          "rounded-full border border-border object-cover",
          dimension,
        )}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid place-items-center rounded-full border border-border bg-secondary font-semibold tracking-[0.04em] text-secondary-foreground",
        dimension,
      )}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function SiteHeader() {
  const { isAuthenticated, user, signOut, isLoading } = useAuth();
  const { profile } = useProfile();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut();
      toast("Signed out.");
      navigate("/");
    } catch {
      toast.error("Could not sign out. Try again.");
    }
  };

  const submitHref = isAuthenticated ? "/submit" : "/auth?returnTo=%2Fsubmit";
  const displayName = profile?.displayName ?? user?.name ?? "Your account";
  const avatarUrl = profile?.avatarUrl ?? user?.image ?? undefined;
  const isAdmin = user?.role === "admin";

  return (
    <>
      <div className="border-b border-border/70 bg-paper-deep/65">
        <div className="mx-auto flex h-7 w-full max-w-[1240px] items-center justify-between px-5 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground sm:px-8">
          <span>The verdict ledger</span>
          <span className="hidden sm:block">Pitch it. Let the internet decide.</span>
          <span>Vol. I · 2026</span>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center gap-6 px-5 sm:px-8">
          <Link
            to="/"
            className="group -ml-1 flex shrink-0 items-center gap-3 px-1 py-2"
            aria-label="W/L — home"
          >
            <Brand className="text-[26px]" />
            <span className="hidden h-7 w-px bg-border xl:block" aria-hidden="true" />
            <span className="hidden max-w-[7.5rem] text-[9px] font-semibold uppercase leading-[1.5] tracking-[0.18em] text-muted-foreground xl:block">
              The internet&apos;s
              <br />
              verdict on ideas
            </span>
          </Link>

          <nav
            className="ml-auto hidden items-center gap-0.5 lg:flex"
            aria-label="Primary"
          >
            {NAV.map((item) => {
              const active = location.pathname.startsWith(item.href);
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "relative px-3 py-2 text-[12px] font-medium tracking-[-0.01em] transition-colors duration-200",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="absolute inset-x-3 -bottom-[15px] h-[2px] bg-win"
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 lg:ml-4 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 items-center gap-2 px-2 text-[12px] text-muted-foreground transition-colors hover:text-foreground sm:flex"
              aria-label="Search W/L"
            >
              <Search className="size-4" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden border border-border px-1.5 py-0.5 text-[9px] leading-none text-muted-foreground xl:inline">
                /
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-9 place-items-center text-muted-foreground transition-colors hover:text-foreground sm:hidden"
              aria-label="Search W/L"
            >
              <Search className="size-4" />
            </button>

            <Button
              asChild
              size="sm"
              className="hidden h-9 gap-1.5 px-3.5 sm:inline-flex"
            >
              <Link to={submitHref}>
                Pitch an idea
                <ArrowUpRight className="size-3.5" />
              </Link>
            </Button>

            {isLoading ? (
              <div className="size-8 animate-pulse rounded-full bg-muted" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="ml-0.5 rounded-full ring-offset-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label="Account menu"
                  >
                    <Avatar name={displayName} image={avatarUrl} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  sideOffset={10}
                  className="w-60 rounded-[3px] border-border bg-card p-1 shadow-none"
                >
                  <DropdownMenuLabel className="px-2 py-2 font-normal">
                    <span className="block truncate text-[13px] font-semibold">
                      {displayName}
                    </span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                      {profile ? `@${profile.username}` : user?.email}
                    </span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {profile && (
                    <DropdownMenuItem asChild>
                      <Link to={`/profile/${profile.username}`}>
                        <User className="size-4" />
                        Profile
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">
                      <LayoutDashboard className="size-4" />
                      Your ledger
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/admin">
                        <Shield className="size-4" />
                        Moderation
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={handleSignOut}>
                    <LogOut className="size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 text-muted-foreground hover:text-foreground"
              >
                <Link
                  to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
                >
                  Sign in
                </Link>
              </Button>
            )}

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="grid size-9 place-items-center text-muted-foreground transition-colors hover:text-foreground lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full border-l border-white/10 bg-ink p-0 text-ivory shadow-none sm:max-w-md"
              >
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-6">
                  <Link
                    to="/"
                    aria-label="W/L — home"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex"
                  >
                    <Brand className="text-[28px]" />
                  </Link>
                  <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-ivory/45">
                    The verdict ledger
                  </span>
                </div>

                <nav
                  className="flex flex-col px-6 py-4"
                  aria-label="Mobile"
                  onClick={() => setMobileOpen(false)}
                >
                  <AnimatePresence initial={false}>
                    {NAV.map((item, index) => (
                      <motion.div
                        key={item.href}
                        initial={reduceMotion ? false : { opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: 0.04 * index,
                          duration: 0.3,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      >
                        <NavLink
                          to={item.href}
                          className={({ isActive }) =>
                            cn(
                              "group flex items-baseline justify-between border-b border-white/10 py-4 transition-colors",
                              isActive ? "text-ivory" : "text-ivory/65 hover:text-ivory",
                            )
                          }
                        >
                          <span className="flex items-baseline gap-3">
                            <span className="text-[9px] font-semibold tabular-nums tracking-[0.16em] text-ivory/35">
                              {item.index}
                            </span>
                            <span className="font-display text-[30px] font-semibold tracking-[-0.04em]">
                              {item.label}
                            </span>
                          </span>
                          <ArrowUpRight className="size-4 text-ivory/30 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ivory" />
                        </NavLink>
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  <div className="mt-6 grid gap-2">
                    <Button
                      asChild
                      size="lg"
                      className="h-12 w-full justify-between border-ivory bg-ivory px-4 text-ink hover:border-ivory hover:bg-ivory/90"
                    >
                      <Link to={submitHref}>
                        Pitch your idea
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        setSearchOpen(true);
                      }}
                      className="flex h-11 items-center justify-between border border-white/15 px-4 text-[12px] font-medium text-ivory/75 transition-colors hover:border-white/30 hover:text-ivory"
                    >
                      Search the ledger
                      <Search className="size-4" />
                    </button>
                  </div>

                  <div className="mt-8 border-t border-white/10 pt-5">
                    {isAuthenticated ? (
                      <div className="grid gap-1">
                        {profile && (
                          <Link
                            to={`/profile/${profile.username}`}
                            className="flex items-center gap-2 px-1 py-2.5 text-[12px] text-ivory/65 hover:text-ivory"
                          >
                            <User className="size-3.5" />
                            @{profile.username}
                          </Link>
                        )}
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 px-1 py-2.5 text-[12px] text-ivory/65 hover:text-ivory"
                        >
                          <LayoutDashboard className="size-3.5" />
                          Your ledger
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2 px-1 py-2.5 text-[12px] text-ivory/65 hover:text-ivory"
                          >
                            <Shield className="size-3.5" />
                            Moderation
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 px-1 py-2.5 text-left text-[12px] text-ivory/65 hover:text-ivory"
                        >
                          <LogOut className="size-3.5" />
                          Sign out
                        </button>
                      </div>
                    ) : (
                      <Link
                        to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
                        className="flex items-center justify-between px-1 py-2.5 text-[12px] text-ivory/65 hover:text-ivory"
                      >
                        Sign in to vote and pitch
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                    )}
                  </div>
                </nav>

                <div className="mt-auto flex items-center justify-between border-t border-white/10 px-6 py-5 text-[9px] uppercase tracking-[0.16em] text-ivory/35">
                  <span className="flex items-center gap-2">
                    <span className="size-1.5 bg-win" aria-hidden="true" />
                    W — build it
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="size-1.5 bg-lose" aria-hidden="true" />
                    L — leave it
                  </span>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
