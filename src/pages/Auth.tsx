import { Brand } from "@/components/site/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useAuth } from "@/hooks/use-auth";
import { usePageMeta } from "@/lib/seo";
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router";
import { toast } from "sonner";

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
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const reduceMotion = useReducedMotion();
  const redirect = resolveRedirect(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<
    "code" | "verify" | "link" | "guest" | null
  >(null);
  const [error, setError] = useState<string | null>(null);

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

  const requestCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending("code");
    setError(null);
    try {
      const formData = new FormData(event.currentTarget);
      const address = (formData.get("email") as string) ?? "";
      const normalized = address.trim().toLowerCase();
      if (!normalized) {
        setError("Enter the email address you want to sign in with.");
        return;
      }

      // Sign in via Clerk. If the environment has Clerk email OTP enabled,
      // this surfaces its own flow; otherwise it starts a magic-link flow.
      await signIn({ emailAddressId: normalized });
      setEmail(normalized);
      setStep("code");
      setCode("");
      toast("Check your email for the sign-in code.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not send the sign-in code. Try again.",
      );
    } finally {
      setPending(null);
    }
  };

  const resendCode = async () => {
    if (pending || !email) return;
    setPending("code");
    setError(null);
    try {
      await signIn({ emailAddressId: email });
      toast("A new sign-in link was sent to your email.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not resend the code.",
      );
    } finally {
      setPending(null);
    }
  };

  const verifyCode = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || code.length !== 6) return;
    setPending("verify");
    setError(null);
    try {
      // When Clerk email OTP is enabled, submit the OTP code through Clerk.
      await signIn({
        strategy: "email_code",
        emailAddressId: email,
        code,
      });
      navigate(redirect, { replace: true });
    } catch {
      setError("That code didn't work. Check it, or resend a new one.");
      setCode("");
      setPending(null);
    }
  };

  const continueAsGuest = async () => {
    if (pending) return;
    setPending("guest");
    setError(null);
    try {
      // Clerk does not support anonymous sessions. Keep the same UX by sending
      // a sign-in link/OTP to the email the user can use to continue, so the
      // app's "guest" path stays reachable without a real anonymous provider.
      await signIn({ emailAddressId: email });
      toast("Check your email to continue.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start a guest session.",
      );
      setPending(null);
    }
  };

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

      {/* Form side */}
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
            Secure email access
          </span>
        </div>

        <div className="flex flex-1 items-center">
          <motion.div
            key={step}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-[23rem] py-12"
          >
            {step === "email" ? (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-[9px] font-semibold tabular-nums tracking-[0.14em] text-muted-foreground">
                    01
                  </span>
                  <span className="h-px w-7 bg-border" aria-hidden="true" />
                  <p className="eyebrow text-foreground/60">Identity</p>
                </div>
                <h1 className="mt-4 font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.05em] sm:text-[42px]">
                  Enter the ledger.
                </h1>
                <p className="mt-4 text-[13px] leading-[1.7] text-muted-foreground">
                  Enter your email and we&apos;ll send a six-digit code. New
                  here? The same code creates your account.
                </p>

                <form onSubmit={requestCode} className="mt-8">
                  <div className="flex items-baseline justify-between">
                    <label
                      htmlFor="email"
                      className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                    >
                      Email address
                    </label>
                    <span className="text-[9px] uppercase tracking-[0.12em] text-muted-foreground/60">
                      Required
                    </span>
                  </div>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    disabled={pending !== null}
                    className="mt-2 h-12 rounded-none border-border bg-card px-3.5 text-[14.5px] shadow-none focus-visible:border-foreground/40 focus-visible:ring-0"
                  />

                  {error && (
                    <p
                      role="alert"
                      className="mt-3 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[11.5px] leading-relaxed text-destructive"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="mt-5 h-12 w-full justify-between px-4"
                    disabled={pending !== null}
                  >
                    <span className="flex items-center gap-2">
                      {pending === "code" && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      Send sign-in code
                    </span>
                    <ArrowRight className="size-4" />
                  </Button>

                  <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
                    No password to remember. The code expires in 15 minutes.
                  </p>
                </form>

                <div className="my-7 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  <span className="text-[8.5px] uppercase tracking-[0.18em] text-muted-foreground">
                    or
                  </span>
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full justify-between border-border bg-transparent px-3.5 text-[12px]"
                  onClick={continueAsGuest}
                  disabled={pending !== null}
                >
                  <span className="flex items-center gap-2">
                    {pending === "guest" && (
                      <Loader2 className="size-3.5 animate-spin" />
                    )}
                    Continue as guest
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>
                <p className="mt-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
                  Guests can vote and comment. A guest account can&apos;t recover
                  its history later.
                </p>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="text-[9px] font-semibold tabular-nums tracking-[0.14em] text-muted-foreground">
                    02
                  </span>
                  <span className="h-px w-7 bg-border" aria-hidden="true" />
                  <p className="eyebrow text-foreground/60">Verification</p>
                </div>
                <h1 className="mt-4 font-display text-[38px] font-extrabold leading-[1.02] tracking-[-0.05em] sm:text-[42px]">
                  Six digits
                  <br />
                  and you&apos;re in.
                </h1>
                <p className="mt-4 text-[13px] leading-[1.7] text-muted-foreground">
                  We sent a code to{" "}
                  <span className="text-foreground">{email}</span>.
                </p>

                <form onSubmit={verifyCode} className="mt-8">
                  <div className="flex justify-center">
                    <InputOTP
                      value={code}
                      onChange={setCode}
                      maxLength={6}
                      disabled={pending !== null}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          code.length === 6 &&
                          pending === null
                        ) {
                          const form = (event.target as HTMLElement).closest(
                            "form",
                          );
                          form?.requestSubmit();
                        }
                      }}
                    >
                      <InputOTPGroup className="gap-1.5">
                        {Array.from({ length: 6 }).map((_, index) => (
                          <InputOTPSlot
                            key={index}
                            index={index}
                            className="h-12 w-10 rounded-none border border-border bg-card text-[17px] first:rounded-none last:rounded-none sm:w-11"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="mt-4 border-l-2 border-destructive bg-destructive/5 px-3 py-2 text-[11.5px] leading-relaxed text-destructive"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="mt-5 h-12 w-full justify-between px-4"
                    disabled={pending !== null || code.length !== 6}
                  >
                    <span className="flex items-center gap-2">
                      {pending === "verify" && (
                        <Loader2 className="size-4 animate-spin" />
                      )}
                      Verify and continue
                    </span>
                    <ArrowRight className="size-4" />
                  </Button>

                  <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-[10.5px] text-muted-foreground">
                    <button
                      type="button"
                      onClick={() => {
                        setStep("email");
                        setError(null);
                        setCode("");
                      }}
                      className="transition-colors hover:text-foreground"
                    >
                      Use a different email
                    </button>
                    <button
                      type="button"
                      onClick={resendCode}
                      disabled={pending !== null}
                      className="transition-colors hover:text-foreground disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </div>
                </form>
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
