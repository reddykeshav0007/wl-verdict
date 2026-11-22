import { Brand } from "@/components/site/Brand";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/lib/seo";
import { SignIn } from "@clerk/clerk-react";
import { motion, useReducedMotion } from "framer-motion";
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
  const reduceMotion = useReducedMotion();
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
      "Sign in to pitch ideas, vote W or L, and join the discussion.",
    path: "/auth",
  });

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(redirect, { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate, redirect]);

  return (
    <div className="grid min-h-dvh bg-black text-white lg:grid-cols-[1.04fr_0.96fr]">
      {/* Brand & Verdict Context Panel */}
      <aside className="hidden border-r border-[#181818] bg-[#080808] lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="flex items-center justify-between border-b border-[#181818] pb-5">
          <Link to="/" aria-label="W/L — home" className="inline-flex">
            <Brand className="text-[22px] text-white" />
          </Link>
          <span className="text-[12px] text-[#737373]">
            Startup idea verdicts
          </span>
        </div>

        <div className="my-auto max-w-lg py-12">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Member access
          </p>
          <h1 className="mt-4 text-[clamp(2.5rem,4.4vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.035em] text-white">
            Every idea gets a verdict.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-[1.65] text-[#a1a1a1]">
            Pitch the startup ideas you believe in, vote on the ones you
            don&apos;t, and change your verdict when the argument earns it.
          </p>

          <div className="mt-10 grid grid-cols-2 divide-x divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-black">
            <div className="bg-[#102219]/60 p-6">
              <p className="text-[40px] font-bold leading-none tracking-[-0.04em] text-[#4caf78]">
                W
              </p>
              <p className="mt-4 text-[13px] font-semibold text-white">
                Build it
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                Strong wedge, real problem, worth shipping.
              </p>
            </div>
            <div className="bg-[#261515]/60 p-6">
              <p className="text-[40px] font-bold leading-none tracking-[-0.04em] text-[#e36d6d]">
                L
              </p>
              <p className="mt-4 text-[13px] font-semibold text-white">
                Leave it
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                Weak demand, crowded, or better left unbuilt.
              </p>
            </div>
          </div>

          <p className="mt-5 text-[13px] text-[#737373]">
            One person. One active vote. Editable anytime.
          </p>
        </div>

        <div className="flex items-center justify-between border-t border-[#181818] pt-5 text-[12px] text-[#525252]">
          <span>Pitch it. Let the internet decide.</span>
          <span>W/L</span>
        </div>
      </aside>

      {/* Sign-in Column */}
      <main className="flex min-h-dvh flex-col bg-black px-5 py-6 sm:px-10 lg:px-12 xl:px-16">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-[13px] text-[#737373] transition-colors hover:text-white"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" />
            Back to W/L
          </Link>
          <Link to="/" className="lg:hidden" aria-label="W/L — home">
            <Brand className="text-[20px] text-white" />
          </Link>
          <span className="hidden text-[12px] text-[#737373] lg:block">
            Email OTP &amp; Google sign-in
          </span>
        </div>

        <div className="flex flex-1 items-center">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[26rem] py-10"
          >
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
              <div className="flex items-center gap-2.5 rounded-[8px] border border-[#222222] bg-[#080808] px-5 py-6 text-[13.5px] text-[#a1a1a1]">
                <Loader2 className="size-4 animate-spin text-white" />
                Checking your session…
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                    Account
                  </p>
                  <h1 className="mt-2 text-[32px] font-bold leading-[1.1] tracking-[-0.03em] text-white">
                    Sign in to W/L
                  </h1>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#a1a1a1]">
                    Use email OTP or Google sign-in. New accounts are created
                    automatically.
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
                      fontFamily: "inherit",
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
                  <div className="mt-5 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3.5 text-[12.5px] leading-relaxed text-[#a1a1a1]">
                    <p className="font-medium text-white">
                      Embedded preview note
                    </p>
                    <p className="mt-1">
                      Google OAuth uses popup mode here. If the preview frame or
                      Google blocks the popup context with HTTP 403, use Email
                      OTP above or open this page in its own browser tab.
                    </p>
                    <a
                      href={window.location.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 font-medium text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white"
                    >
                      Open in new browser tab
                      <ArrowUpRight className="size-3.5" />
                    </a>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </div>

        <p className="border-t border-[#181818] pt-4 text-center text-[12px] text-[#737373] lg:text-left">
          By continuing you agree to critique ideas constructively, not people.
        </p>
      </main>
    </div>
  );
}
