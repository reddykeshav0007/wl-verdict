import { useAuth } from "@/hooks/use-auth";
import { AuthenticateWithRedirectCallback } from "@clerk/clerk-react";
import { Loader2 } from "lucide-react";
import { Navigate, useSearchParams } from "react-router";

function resolveReturnTo(raw: string | null): string {
  if (raw?.startsWith("/") && !raw.startsWith("//")) {
    return raw;
  }
  return "/dashboard";
}

export default function SsoCallback() {
  const { isConfigured, isAuthenticated, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const returnTo = resolveReturnTo(searchParams.get("returnTo"));

  if (!isConfigured) {
    return <Navigate to="/auth" replace />;
  }

  if (!isLoading && isAuthenticated) {
    return <Navigate to={returnTo} replace />;
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-background px-6 text-center">
      <Loader2 className="size-5 animate-spin text-muted-foreground" />
      <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground">
        Completing sign-in
      </p>
      <div id="clerk-captcha" />
      <AuthenticateWithRedirectCallback
        signInUrl="/auth"
        signUpUrl="/auth"
        continueSignUpUrl="/auth"
        signInFallbackRedirectUrl={returnTo}
        signUpFallbackRedirectUrl={returnTo}
      />
    </div>
  );
}
