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
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.06fr_0.94fr]">
      {/* Editorial panel */}
      <aside className="relative hidden overflow-hidden bg-ink text-ivory lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-12">
        <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-5">
          <Link to="/" aria-label="W/L — home" className="inline-flex">
            <Brand className="text-[27px] text-ivory" />
          </Link>
          <span className="text-[8.5px] font-semibold uppercase tracking-[0.22em] text-ivory/35">
            The verdict ledger
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg py-12">
          <p className="flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-ivory/40">
            <span className="size-1.5 bg-win" aria-hidden="true" />
            Members&apos; entrance
          </p>
          <h1 className="mt-5 font-display text-[clamp(3.2rem,5vw,4.8rem)] font-extrabold leading-[0.9] tracking-[-0.06em]">
            Every idea
            <br />
            gets a{" "}
            <span className="serif-accent font-normal text-ivory">verdict.</span>
          </h1>
          <p className="mt-6 max-w-sm text-[13.5px] leading-[1.8] text-ivory/50">
            Take a seat in the jury. Pitch the ideas you believe in, vote on the
            ones you don&apos;t, and change your mind when the argument earns it.
          </p>

          <div className="mt-10 grid grid-cols-2 border-y border-white/10">
            <div className="py-5 pr-5">
              <p className="font-display text-[54px] font-extrabold leading-[0.7] tracking-[-0.08em] text-win">
                W
              </p>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory/70">
                Build it
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ivory/35">
                The idea deserves a shot.
              </p>
            </div>
            <div className="border-l border-white/10 py-5 pl-5">
              <p className="font-display text-[54px] font-extrabold leading-[0.7] tracking-[-0.08em] text-lose">
                L
              </p>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory/70">
                Leave it
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-ivory/35">
                The case doesn&apos;t hold up.
              </p>
            </div>
          </div>

          <p className="mt-5 font-serif text-[15px] italic text-ivory/35">
            One person. One active vote. No scoreboard.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-[8.5px] uppercase tracking-[0.18em] text-ivory/30">
          <span>Pitch it. Let the internet decide.</span>
          <span>No. 001 — 2026</span>
        </div>

        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -right-8 font-display text-[280px] font-extrabold leading-none tracking-[-0.1em] text-white/[0.025]"
        >
          /
        </span>
      </aside>

      {/* Sign-in side */}
      <main className="flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-12 xl:px-16">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
            Back to W/L
          </Link>
          <Link to="/" className="lg:hidden" aria-label="W/L — home">
            <Brand className="text-[23px]" />
          </Link>
          <span className="hidden text-[8.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground lg:block">
            Secure email &amp; Google access
          </span>
        </div>

        <div className="flex flex-1 items-center">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[26rem] py-10"
          >
            {!isConfigured ? (
              <div
                role="status"
                className="border border-border bg-secondary/50 px-4 py-3 text-[12px] leading-relaxed text-muted-foreground"
              >
                Clerk sign-in requires{" "}
                <code className="font-mono text-foreground">
                  VITE_CLERK_PUBLISHABLE_KEY
                </code>{" "}
                to be set in the environment.
              </div>
            ) : authLoading ? (
              <div className="flex items-center gap-2.5 border border-border bg-card px-5 py-6 text-[12.5px] text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Checking your session…
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-semibold tabular-nums tracking-[0.14em] text-muted-foreground">
                      01
                    </span>
                    <span className="h-px w-7 bg-border" aria-hidden="true" />
                    <p className="eyebrow text-foreground/60">Identity</p>
                  </div>
                  <h1 className="mt-3 font-display text-[34px] font-extrabold leading-[1.02] tracking-[-0.05em] sm:text-[38px]">
                    Enter the ledger.
                  </h1>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">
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
                      colorPrimary: "#2b2824",
                      colorText: "#2b2824",
                      colorTextSecondary: "#706a60",
                      colorBackground: "#fdfbf6",
                      colorInputBackground: "#f7f3e9",
                      colorInputText: "#2b2824",
                      borderRadius: "2px",
                      fontFamily: "inherit",
                    },
                    elements: {
                      rootBox: "w-full",
                      cardBox: "w-full shadow-none border border-border rounded-[2px]",
                      card: "w-full bg-card shadow-none p-6",
                      headerTitle: "hidden",
                      headerSubtitle: "hidden",
                      socialButtonsBlockButton:
                        "border border-border bg-background hover:bg-secondary/60 shadow-none text-foreground h-11",
                      formButtonPrimary:
                        "bg-foreground text-background hover:bg-foreground/90 shadow-none h-11",
                      formFieldInput:
                        "border border-border bg-background shadow-none h-11",
                      footer: "bg-card border-t border-border/60",
                    },
                  }}
                />

                {isEmbeddedIframe && (
                  <div className="mt-5 border border-border bg-card/80 px-4 py-3 text-[11.5px] leading-relaxed text-muted-foreground">
                    <p className="font-medium text-foreground">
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
                      className="mt-2 inline-flex items-center gap-1 font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                    >
                      Open in new browser tab
                      <ArrowUpRight className="size-3" />
                    </a>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </div>

        <p className="border-t border-border pt-4 text-center text-[9.5px] leading-relaxed text-muted-foreground lg:text-left">
          By continuing you agree to keep the argument about ideas, not people.
        </p>
      </main>
    </div>
  );
}
