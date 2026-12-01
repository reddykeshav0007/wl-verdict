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
import {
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
  { href: "/trending", label: "Trending" },
  { href: "/new", label: "New" },
  { href: "/featured", label: "Featured" },
  { href: "/top-w", label: "Top W" },
  { href: "/top-l", label: "Top L" },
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
        "grid place-items-center rounded-full border border-border bg-secondary font-medium text-foreground",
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
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <Link
            to="/"
            className="shrink-0 py-1 text-[22px]"
            aria-label="W/L — home"
          >
            <Brand />
          </Link>

          <nav
            className="hidden items-center gap-7 lg:flex"
            aria-label="Primary"
          >
            {NAV.map((item) => {
              const active = location.pathname.startsWith(item.href);
              return (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "relative whitespace-nowrap py-1 text-[13.5px] font-medium tracking-[-0.005em] transition-colors duration-150",
                    active
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-[1.5px] bg-foreground" />
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 items-center gap-2 rounded-md border border-border bg-surface-subtle px-3 text-[13px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground sm:flex"
              aria-label="Search W/L"
            >
              <Search className="size-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] leading-none text-muted-foreground xl:inline">
                /
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:hidden"
              aria-label="Search W/L"
            >
              <Search className="size-4" />
            </button>

            <Button
              asChild
              size="sm"
              className="hidden h-9 px-3.5 sm:inline-flex"
            >
              <Link to={submitHref}>Pitch an idea</Link>
            </Button>

            {isLoading ? (
              <div className="size-8 animate-pulse rounded-full bg-muted" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="rounded-full ring-offset-background transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    aria-label="Account menu"
                  >
                    <Avatar name={displayName} image={avatarUrl} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className="w-56">
                  <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                    <span className="block truncate text-[13px] font-semibold text-foreground">
                      {displayName}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-muted-foreground">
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
                className="h-9 px-3 text-[13px]"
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
                  className="grid size-9 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full border-l border-border bg-background p-0 text-foreground sm:max-w-sm"
              >
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex h-16 items-center border-b border-border px-6">
                  <Link
                    to="/"
                    aria-label="W/L — home"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex text-[22px]"
                  >
                    <Brand />
                  </Link>
                </div>

                <nav
                  className="flex flex-col px-6 py-5"
                  aria-label="Mobile"
                  onClick={() => setMobileOpen(false)}
                >
                  <div className="divide-y divide-border">
                    {NAV.map((item) => (
                      <NavLink
                        key={item.href}
                        to={item.href}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center justify-between py-3.5 text-[17px] font-medium tracking-[-0.015em] transition-colors",
                            isActive
                              ? "text-foreground"
                              : "text-muted-foreground hover:text-foreground",
                          )
                        }
                      >
                        {item.label}
                      </NavLink>
                    ))}
                  </div>

                  <div className="mt-6 grid gap-2.5">
                    <Button asChild size="lg" className="w-full">
                      <Link to={submitHref}>Pitch an idea</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        setMobileOpen(false);
                        setSearchOpen(true);
                      }}
                      className="w-full justify-center gap-2"
                    >
                      <Search className="size-4" />
                      Search
                    </Button>
                  </div>

                  <div className="mt-8 border-t border-border pt-5">
                    {isAuthenticated ? (
                      <div className="grid gap-1">
                        {profile && (
                          <Link
                            to={`/profile/${profile.username}`}
                            className="flex items-center gap-2.5 rounded-md px-2 py-2.5 text-[14px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <User className="size-4" />
                            @{profile.username}
                          </Link>
                        )}
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2.5 rounded-md px-2 py-2.5 text-[14px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          <LayoutDashboard className="size-4" />
                          Your ledger
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2.5 rounded-md px-2 py-2.5 text-[14px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                          >
                            <Shield className="size-4" />
                            Moderation
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-md px-2 py-2.5 text-left text-[14px] text-muted-foreground hover:bg-secondary hover:text-foreground"
                        >
                          <LogOut className="size-4" />
                          Sign out
                        </button>
                      </div>
                    ) : (
                      <Link
                        to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
                        className="flex items-center justify-between rounded-md px-2 py-2.5 text-[14px] font-medium text-foreground hover:bg-secondary"
                      >
                        Sign in to vote and pitch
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
