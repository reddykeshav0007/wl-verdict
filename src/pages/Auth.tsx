import { Brand } from "@/components/site/Brand";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/lib/seo";
import { SignIn } from "@clerk/clerk-react";
import { ArrowLeft, ArrowUpRight, Loader2 } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

function resolveRedirect(returnTo: string | null, fallback: string) {
  if (returnTo?.startsWith("/") && !returnTo.startsWith("//")) {
    return returnTo;
  }
  return fallback;
}

export default function AuthPage({
  redirectAfterAuth = "/dashboard",
}: {
  redirectAfterAuth?: string;
}) {
  const { isConfigured, isLoading: authLoading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirect(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );
  const isEmbeddedIframe =
    typeof window !== "undefined" &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  usePageMeta({
    title: "Sign in — W/L",
    description:
      "Sign in to submit ideas, vote W or L, and join the discussion.",
    path: "/auth",
  });

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  return (
    <div className="flex min-h-dvh flex-col bg-black px-5 py-6 text-white sm:px-8">
      <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] text-[#737373] transition-colors hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          Back
        </Link>
        <Link to="/" aria-label="W/L — home" className="inline-flex">
          <Brand className="text-[20px] text-white" />
        </Link>
      </div>

      <main className="flex flex-1 items-center justify-center py-10">
        <div className="w-full max-w-[26rem]">
          {!isConfigured ? (
            <div
              role="status"
              className="rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3.5 text-[13px] leading-relaxed text-[#a1a1a1]"
            >
              Clerk sign-in requires{" "}
              <code className="font-mono text-white">
                VITE_CLERK_PUBLISHABLE_KEY
              </code>{" "}
              to be set in the environment.
            </div>
          ) : authLoading ? (
            <div className="flex items-center gap-2.5 py-6 text-[13.5px] text-[#a1a1a1]">
              <Loader2 className="size-4 animate-spin text-white" />
              Checking your session…
            </div>
          ) : (
            <>
              <div className="mb-6">
                <h1 className="font-display text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-white">
                  Sign in to W/L
                </h1>
                <p className="mt-2 text-[14px] leading-[1.6] text-[#a1a1a1]">
                  Submit ideas, vote W or L, and join the discussion.
                </p>
              </div>

              <SignIn
                routing="hash"
                withSignUp
                oauthFlow="popup"
                fallbackRedirectUrl={redirect}
                signUpFallbackRedirectUrl={redirect}
                appearance={{
                  variables: {
                    colorPrimary: "#ffffff",
                    colorText: "#ffffff",
                    colorTextSecondary: "#a1a1a1",
                    colorBackground: "#080808",
                    colorInputBackground: "#000000",
                    colorInputText: "#ffffff",
                    colorDanger: "#e36d6d",
                    colorSuccess: "#4caf78",
                    colorNeutral: "#222222",
                    borderRadius: "6px",
                    fontFamily:
                      '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
                  },
                  elements: {
                    rootBox: "w-full",
                    cardBox:
                      "w-full shadow-none border border-[#222222] rounded-[8px] bg-[#080808]",
                    card: "w-full bg-[#080808] shadow-none p-6 text-white",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    socialButtonsBlockButton:
                      "border border-[#222222] bg-black hover:bg-[#111111] shadow-none text-white h-11 rounded-[6px] transition-colors",
                    socialButtonsBlockButtonText:
                      "text-white text-[13.5px] font-medium",
                    dividerLine: "bg-[#181818]",
                    dividerText: "text-[#737373] text-[12px]",
                    formFieldLabel: "text-[#a1a1a1] text-[12.5px] font-medium",
                    formFieldInput:
                      "border border-[#222222] bg-black text-white placeholder:text-[#525252] shadow-none h-11 rounded-[6px] focus:border-[#737373]",
                    formButtonPrimary:
                      "bg-white text-black hover:bg-[#e5e5e5] shadow-none h-11 rounded-[6px] font-medium",
                    footer: "bg-[#080808] border-t border-[#181818]",
                    footerActionText: "text-[#737373]",
                    footerActionLink: "text-white hover:text-[#a1a1a1]",
                    identityPreviewText: "text-white",
                    identityPreviewEditButton:
                      "text-[#a1a1a1] hover:text-white",
                    formResendCodeLink: "text-white hover:text-[#a1a1a1]",
                    otpCodeFieldInput:
                      "border border-[#222222] bg-black text-white rounded-[6px]",
                  },
                }}
              />

              {isEmbeddedIframe && (
                <div className="mt-5 border-t border-[#181818] pt-4 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                  <p className="font-medium text-white">
                    Embedded preview note
                  </p>
                  <p className="mt-1">
                    If Google sign-in is blocked in an embedded frame, use email
                    sign-in above or open this page in a new tab.
                  </p>
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-medium text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white"
                  >
                    Open in new tab
                    <ArrowUpRight className="size-3.5" />
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
