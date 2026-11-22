import { Brand } from "@/components/site/Brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ArrowRight, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";

/**
 * Wraps a route that requires a signed-in user. States the requirement cleanly,
 * then sends them to `/auth?returnTo=...` so sign-in returns them to the same page.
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
      <div className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] items-center justify-center px-5 py-16 sm:px-8">
        <div className="w-full max-w-md rounded-[8px] border border-[#222222] bg-[#080808] p-8">
          <div className="h-4 w-24 rounded bg-[#111111]" />
          <div className="mt-5 h-8 w-3/4 rounded bg-[#111111]" />
          <div className="mt-3 h-4 w-full rounded bg-[#111111]" />
          <div className="mt-6 h-10 w-full rounded bg-[#111111]" />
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
      <div className="mx-auto flex min-h-[68vh] w-full max-w-[1200px] items-center justify-center px-5 py-14 sm:px-8">
        <div className="w-full max-w-md rounded-[8px] border border-[#222222] bg-[#080808] p-7 sm:p-9">
          <div className="flex items-center justify-between border-b border-[#181818] pb-5">
            <Brand className="text-[20px]" />
            <span className="grid size-8 place-items-center rounded-[6px] border border-[#222222] bg-black text-[#737373]">
              <Lock className="size-3.5" />
            </span>
          </div>

          <h1 className="mt-6 text-[26px] font-semibold leading-tight tracking-[-0.03em] text-white">
            {title}
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-[#a1a1a1]">
            {description}
          </p>

          <div className="mt-7 flex flex-col gap-2.5">
            <Button
              size="lg"
              className="w-full justify-between"
              onClick={() => navigate(signInHref)}
            >
              Sign in to continue
              <ArrowRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full justify-center"
              onClick={() => navigate("/")}
            >
              Back to W/L
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
