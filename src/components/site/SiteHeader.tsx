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
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  Shield,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

const NAV = [
  { href: "/", label: "Explore" },
  { href: "/trending", label: "Trending" },
  { href: "/new", label: "New" },
  { href: "/controversial", label: "Controversial" },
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
  const dimension = size === "sm" ? "size-8 text-[11px]" : "size-10 text-xs";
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
        "grid place-items-center rounded-full border border-border bg-secondary font-medium tracking-wide text-secondary-foreground",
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
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5 sm:px-8">
          <Link
            to="/"
            className="group -ml-1 shrink-0 px-1 py-2"
            aria-label="W/L — home"
          >
            <Brand className="text-[21px]" />
          </Link>

          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.map((item) => {
              const active =
                item.href === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(item.href);
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "relative rounded-md px-3 py-2 text-[13px] transition-colors",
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
                          : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="absolute inset-x-3 -bottom-[13px] h-px bg-foreground"
                    />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 items-center gap-2 rounded-md border border-transparent px-2.5 text-[13px] text-muted-foreground transition-colors hover:border-border hover:text-foreground sm:flex"
              aria-label="Search W/L"
            >
              <Search className="size-4" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="ml-1 hidden rounded border border-border px-1 py-0.5 text-[10px] leading-none text-muted-foreground lg:inline">
                /
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground sm:hidden"
              aria-label="Search W/L"
            >
              <Search className="size-4" />
            </button>

            <Button
              asChild
              size="sm"
              className="hidden h-9 gap-1.5 rounded-md px-3.5 text-[13px] shadow-none sm:inline-flex"
            >
              <Link to={submitHref}>
                <Plus className="size-3.5" />
                Pitch an idea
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
                  sideOffset={8}
                  className="w-56 shadow-none"
                >
                  <DropdownMenuLabel className="font-normal">
                    <span className="block truncate text-sm font-medium">
                      {displayName}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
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
                      Your ideas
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
                className="h-9 px-2.5 text-[13px] text-muted-foreground hover:text-foreground"
              >
                <Link to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}>
                  Sign in
                </Link>
              </Button>
            )}

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground md:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-[86%] border-border bg-background p-0 sm:max-w-xs"
              >
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex h-16 items-center border-b border-border px-5">
                  <Link
                    to="/"
                    aria-label="W/L — home"
                    onClick={() => setMobileOpen(false)}
                  >
                    <Brand className="text-[20px]" />
                  </Link>
                </div>
                <nav
                  className="flex flex-col p-3"
                  aria-label="Mobile"
                  onClick={() => setMobileOpen(false)}
                >
                  <AnimatePresence initial={false}>
                    {NAV.map((item, index) => (
                      <motion.div
                        key={item.href}
                        initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.03 * index, duration: 0.22 }}
                      >
                        <NavLink
                          to={item.href}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center justify-between rounded-md px-3 py-3 text-[15px] transition-colors",
                              isActive
                                ? "bg-secondary text-foreground"
                                : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                            )
                          }
                        >
                          {item.label}
                        </NavLink>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  <div className="mt-3 border-t border-border pt-3">
                    <Link
                      to={submitHref}
                      className="flex items-center justify-between rounded-md bg-primary px-3 py-3 text-[15px] font-medium text-primary-foreground"
                    >
                      Pitch an idea
                      <Plus className="size-4" />
                    </Link>
                    {isAuthenticated ? (
                      <>
                        {profile && (
                          <Link
                            to={`/profile/${profile.username}`}
                            className="mt-1 flex items-center gap-2 rounded-md px-3 py-3 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                          >
                            <User className="size-4" />
                            @{profile.username}
                          </Link>
                        )}
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2 rounded-md px-3 py-3 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                        >
                          <LayoutDashboard className="size-4" />
                          Your ideas
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2 rounded-md px-3 py-3 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                          >
                            <Shield className="size-4" />
                            Moderation
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-3 text-left text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                        >
                          <LogOut className="size-4" />
                          Sign out
                        </button>
                      </>
                    ) : (
                      <Link
                        to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
                        className="mt-1 flex items-center gap-2 rounded-md px-3 py-3 text-sm text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                      >
                        <User className="size-4" />
                        Sign in
                      </Link>
                    )}
                  </div>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}
