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
      <div className="mx-auto w-full max-w-[960px] px-5 py-16 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)]">
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
          <div className="py-4">
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="mt-6 h-9 w-3/4 animate-pulse rounded bg-muted" />
            <div className="mt-3 h-3.5 w-full animate-pulse rounded bg-muted/70" />
            <div className="mt-2 h-3.5 w-2/3 animate-pulse rounded bg-muted/70" />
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
      <div className="mx-auto flex min-h-[68vh] w-full max-w-[960px] items-center px-5 py-14 sm:px-8">
        <div className="grid w-full overflow-hidden rounded-xl border border-border bg-background lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-between border-b border-border bg-surface-subtle p-7 sm:p-9 lg:border-b-0 lg:border-r">
            <div>
              <Brand className="text-[22px]" />
              <p className="mt-8 text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] text-foreground">
                One account keeps every verdict accountable.
              </p>
              <p className="mt-3 max-w-xs text-[14px] leading-relaxed text-muted-foreground">
                Sign in to pitch ideas, cast W or L votes, and join the
                discussion.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-2 border-t border-border pt-5">
              <div>
                <p className="text-[24px] font-semibold leading-none tracking-[-0.02em] text-win">
                  W
                </p>
                <p className="mt-1.5 text-[12px] text-muted-foreground">
                  Worth building
                </p>
              </div>
              <div className="border-l border-border pl-5">
                <p className="text-[24px] font-semibold leading-none tracking-[-0.02em] text-lose">
                  L
                </p>
                <p className="mt-1.5 text-[12px] text-muted-foreground">
                  Leave it
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center bg-background p-7 sm:p-10">
            <div className="flex size-9 items-center justify-center rounded-md border border-border bg-surface-subtle">
              <Lock className="size-4 text-muted-foreground" />
            </div>
            <h1 className="mt-5 text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-foreground">
              {title}
            </h1>
            <p className="mt-2.5 max-w-sm text-[14.5px] leading-relaxed text-muted-foreground">
              {description}
            </p>
            <p className="mt-5 border-t border-border pt-4 text-[13px] text-muted-foreground">
              You&apos;ll return to this page right after signing in.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Button
                className="h-10 w-full justify-between px-4"
                onClick={() => navigate(signInHref)}
              >
                Sign in to continue
                <ArrowRight className="size-4" />
              </Button>
              <Button
                variant="ghost"
                className="h-9 w-full justify-start px-3 text-muted-foreground"
                onClick={() => navigate("/")}
              >
                Back to ideas
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
