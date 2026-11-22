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
import { motion, useReducedMotion } from "framer-motion";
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
  { href: "/trending", label: "Trending" },
  { href: "/new", label: "New" },
  { href: "/featured", label: "Featured" },
  { href: "/top-w", label: "Top W" },
  { href: "/top-l", label: "Top L" },
];

function Avatar({
  name,
  image,
}: {
  name: string;
  image?: string;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt=""
        className="size-8 rounded-full border border-[#222222] object-cover"
      />
    );
  }
  return (
    <span
      className="grid size-8 place-items-center rounded-full border border-[#222222] bg-[#111111] text-[10px] font-medium tracking-wide text-[#a1a1a1]"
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
      <header className="sticky top-0 z-40 border-b border-[#181818] bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="flex shrink-0 items-center py-1 transition-opacity hover:opacity-80"
              aria-label="W/L — home"
            >
              <Brand className="text-[22px]" />
            </Link>

            <nav
              className="hidden items-center gap-1 lg:flex"
              aria-label="Primary"
            >
              {NAV.map((item) => {
                const active = location.pathname.startsWith(item.href);
                return (
                  <NavLink
                    key={item.href}
                    to={item.href}
                    className={cn(
                      "relative px-3 py-2 text-[13px] font-medium transition-colors duration-150",
                      active
                        ? "text-white"
                        : "text-[#a1a1a1] hover:text-white",
                    )}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { duration: 0.25, ease: [0.22, 1, 0.36, 1] }
                        }
                        className="absolute inset-x-3 -bottom-[14px] h-[1.5px] bg-white"
                      />
                    )}
                  </NavLink>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden h-9 items-center gap-2 rounded-[6px] border border-[#222222] bg-[#080808] px-3 text-[13px] text-[#737373] transition-colors hover:border-[#383838] hover:text-white sm:flex"
              aria-label="Search W/L"
            >
              <Search className="size-3.5" />
              <span className="hidden md:inline">Search</span>
              <kbd className="ml-1 rounded-[3px] border border-[#222222] bg-black px-1.5 py-0.5 font-mono text-[10px] leading-none text-[#737373]">
                /
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-9 place-items-center rounded-[6px] text-[#a1a1a1] transition-colors hover:bg-[#111111] hover:text-white sm:hidden"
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
              </Link>
            </Button>

            {isLoading ? (
              <div className="size-8 rounded-full border border-[#222222] bg-[#111111]" />
            ) : isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="ml-0.5 rounded-full transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                    aria-label="Account menu"
                  >
                    <Avatar name={displayName} image={avatarUrl} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className="w-56">
                  <DropdownMenuLabel className="px-2.5 py-2 font-normal">
                    <span className="block truncate text-[13px] font-medium text-white">
                      {displayName}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] text-[#737373]">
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
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={handleSignOut}
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="ghost" size="sm" className="h-9 px-3">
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
                  className="grid size-9 place-items-center rounded-[6px] text-[#a1a1a1] transition-colors hover:bg-[#111111] hover:text-white lg:hidden"
                  aria-label="Open menu"
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent side="right" className="p-0">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <div className="flex h-16 items-center border-b border-[#181818] px-6">
                  <Link
                    to="/"
                    aria-label="W/L — home"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex"
                  >
                    <Brand className="text-[22px]" />
                  </Link>
                </div>

                <nav
                  className="flex flex-1 flex-col overflow-y-auto px-6 py-5"
                  aria-label="Mobile"
                  onClick={() => setMobileOpen(false)}
                >
                  <div className="divide-y divide-[#181818] border-b border-[#181818]">
                    {NAV.map((item) => (
                      <NavLink
                        key={item.href}
                        to={item.href}
                        className={({ isActive }) =>
                          cn(
                            "flex items-center justify-between py-4 text-[18px] font-medium tracking-[-0.02em] transition-colors",
                            isActive
                              ? "text-white"
                              : "text-[#a1a1a1] hover:text-white",
                          )
                        }
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="size-4 text-[#525252]" />
                      </NavLink>
                    ))}
                  </div>

                  <div className="mt-6 grid gap-2.5">
                    <Button asChild size="lg" className="w-full justify-between">
                      <Link to={submitHref}>
                        Pitch your idea
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={() => {
                        setMobileOpen(false);
                        setSearchOpen(true);
                      }}
                      className="w-full justify-between"
                    >
                      Search ideas
                      <Search className="size-4 text-[#737373]" />
                    </Button>
                  </div>

                  <div className="mt-8 border-t border-[#181818] pt-5">
                    {isAuthenticated ? (
                      <div className="grid gap-1">
                        {profile && (
                          <Link
                            to={`/profile/${profile.username}`}
                            className="flex items-center gap-2.5 rounded-[6px] px-2 py-2.5 text-[14px] text-[#a1a1a1] hover:bg-[#111111] hover:text-white"
                          >
                            <User className="size-4" />
                            @{profile.username}
                          </Link>
                        )}
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2.5 rounded-[6px] px-2 py-2.5 text-[14px] text-[#a1a1a1] hover:bg-[#111111] hover:text-white"
                        >
                          <LayoutDashboard className="size-4" />
                          Your ledger
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            className="flex items-center gap-2.5 rounded-[6px] px-2 py-2.5 text-[14px] text-[#a1a1a1] hover:bg-[#111111] hover:text-white"
                          >
                            <Shield className="size-4" />
                            Moderation
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={handleSignOut}
                          className="flex w-full items-center gap-2.5 rounded-[6px] px-2 py-2.5 text-left text-[14px] text-[#e36d6d] hover:bg-[#261515]"
                        >
                          <LogOut className="size-4" />
                          Sign out
                        </button>
                      </div>
                    ) : (
                      <Link
                        to={`/auth?returnTo=${encodeURIComponent(location.pathname)}`}
                        className="flex items-center justify-between py-2.5 text-[14px] text-[#a1a1a1] hover:text-white"
                      >
                        Sign in to vote and pitch
                        <ArrowUpRight className="size-4" />
                      </Link>
                    )}
                  </div>
                </nav>

                <div className="flex items-center justify-between border-t border-[#181818] px-6 py-4 text-[12px] text-[#737373]">
                  <span className="text-[#4caf78]">W — Build it</span>
                  <span className="text-[#e36d6d]">L — Leave it</span>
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
