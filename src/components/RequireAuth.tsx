import { Brand } from "@/components/site/Brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ArrowRight, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

/**
 * Wraps a route that requires a signed-in user. States the block where the
 * visitor asked for it, then sends them to `/auth?returnTo=...` so sign-in
 * returns them to the same page.
 */
export function RequireAuth({
  children,
  title = "Sign in to continue",
  description = "This page is only available to signed-in users.",
  redirectImmediately = false,
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  redirectImmediately?: boolean;
}) {
  const { isLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-5 py-16 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <div className="h-64 animate-pulse bg-ink/90" />
          <div>
            <div className="h-2 w-24 animate-pulse bg-muted" />
            <div className="mt-6 h-10 w-3/4 animate-pulse bg-muted" />
            <div className="mt-3 h-3 w-full animate-pulse bg-muted/70" />
            <div className="mt-2 h-3 w-2/3 animate-pulse bg-muted/70" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const signInHref = `/auth?returnTo=${encodeURIComponent(returnTo)}`;

    if (redirectImmediately) {
      return <Navigate to={signInHref} replace />;
    }

    return (
      <div className="mx-auto flex min-h-[68vh] w-full max-w-[1000px] items-center px-5 py-14 sm:px-8">
        <div className="grid w-full border border-border lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
          <div className="relative overflow-hidden bg-ink p-6 text-ivory sm:p-8">
            <div className="flex items-center justify-between">
              <Brand className="text-[24px] text-ivory" />
              <span className="text-[8px] font-semibold uppercase tracking-[0.2em] text-ivory/30">
                Members only
              </span>
            </div>
            <p className="mt-10 font-serif text-[30px] italic leading-[1.12] text-ivory/90">
              The jury is
              <br />
              in session.
            </p>
            <p className="mt-4 max-w-xs text-[11.5px] leading-[1.75] text-ivory/40">
              One account keeps every verdict accountable. No passwords, no
              noise — just one honest vote per idea.
            </p>
            <div className="mt-8 grid grid-cols-2 border-t border-white/10 pt-5">
              <div>
                <p className="font-display text-[34px] font-extrabold leading-[0.7] tracking-[-0.07em] text-win">
                  W
                </p>
                <p className="mt-3 text-[8.5px] uppercase tracking-[0.14em] text-ivory/40">
                  Build it
                </p>
              </div>
              <div className="border-l border-white/10 pl-5">
                <p className="font-display text-[34px] font-extrabold leading-[0.7] tracking-[-0.07em] text-lose">
                  L
                </p>
                <p className="mt-3 text-[8.5px] uppercase tracking-[0.14em] text-ivory/40">
                  Leave it
                </p>
              </div>
            </div>
          </div>

          <div className="bg-background p-6 sm:p-9">
            <div className="flex size-9 items-center justify-center border border-border">
              <Lock className="size-3.5 text-muted-foreground" />
            </div>
            <h1 className="mt-5 font-display text-[30px] font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-[34px]">
              {title}
            </h1>
            <p className="mt-3 max-w-sm text-[12.5px] leading-[1.7] text-muted-foreground">
              {description}
            </p>
            <p className="mt-4 border-t border-border pt-4 text-[11.5px] leading-relaxed text-muted-foreground">
              You&apos;ll come straight back to this page once you&apos;re signed
              in.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button
                className="h-11 w-full justify-between px-4"
                onClick={() => navigate(signInHref)}
              >
                Sign in to continue
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="ghost"
                className="h-10 w-full justify-start px-4 text-muted-foreground"
                onClick={() => navigate("/")}
              >
                Back to the ledger
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
