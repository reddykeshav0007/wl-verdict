import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Loader2, Lock } from "lucide-react";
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
      <div className="mx-auto flex min-h-[65vh] max-w-6xl items-center justify-center px-5">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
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
      <div className="mx-auto flex min-h-[68vh] w-full max-w-6xl items-center justify-center px-5 py-16 sm:px-8">
        <div className="w-full max-w-md border border-border bg-card p-8 sm:p-10">
          <div className="flex size-10 items-center justify-center rounded-full border border-border bg-secondary">
            <Lock className="size-4 text-muted-foreground" />
          </div>
          <h1 className="mt-6 font-display text-[32px] leading-tight tracking-[-0.01em]">
            {title}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
          <p className="mt-5 border-t border-border pt-5 text-sm text-muted-foreground">
            You'll come straight back to this page once you're signed in.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button
              className="h-10 w-full shadow-none"
              onClick={() => navigate(signInHref)}
            >
              Sign in
            </Button>
            <Button
              variant="ghost"
              className="h-10 w-full text-muted-foreground shadow-none"
              onClick={() => navigate("/")}
            >
              Back to explore
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
