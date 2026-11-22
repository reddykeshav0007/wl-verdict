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
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3.5 bg-black px-6 text-center text-white">
      <Loader2 className="size-5 animate-spin text-[#a1a1a1]" />
      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#737373]">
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
