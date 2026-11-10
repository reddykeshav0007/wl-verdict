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
import { ArrowLeft, ArrowRight, Loader2, Mail, UserX } from "lucide-react";
import { useEffect, useState } from "react";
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
  const { isLoading: authLoading, isAuthenticated, signIn } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = resolveRedirect(
    searchParams.get("returnTo"),
    redirectAfterAuth,
  );

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<"code" | "verify" | "guest" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  usePageMeta({
    title: "Sign in — W/L",
    description: "Sign in to pitch ideas, vote W or L, and join the discussion.",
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
      await signIn("email-otp", formData);
      setStep("code");
      setCode("");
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
      const formData = new FormData();
      formData.set("email", email);
      await signIn("email-otp", formData);
      setCode("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resend the code.",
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
      const formData = new FormData();
      formData.set("email", email);
      formData.set("code", code);
      await signIn("email-otp", formData);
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
      await signIn("anonymous");
      navigate(redirect, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start a guest session.",
      );
      setPending(null);
    }
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between border-r border-border bg-[#1d1c18] px-12 py-10 text-[#f6f4ef] lg:flex xl:px-16">
        <Link to="/" className="group inline-flex w-fit" aria-label="W/L — home">
          <Brand className="text-[22px] text-[#f6f4ef] [&>span]:text-[#a39c8e]" />
        </Link>

        <div className="max-w-md">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#a39c8e]">
            Pitch it. Let the internet decide.
          </p>
          <p className="mt-6 font-display text-[clamp(3rem,4.4vw,4.5rem)] leading-[0.96] tracking-[-0.02em]">
            Every idea
            <br />
            gets a verdict.
          </p>

          <div className="mt-10 max-w-xs space-y-3 border-t border-white/10 pt-6">
            <div className="flex items-center gap-3 text-[12.5px] text-[#d8d2c5]">
              <span className="grid size-6 place-items-center rounded border border-white/15 text-[10px] font-semibold text-[#8fb59e]">
                W
              </span>
              It&apos;s a W. I&apos;d build it.
            </div>
            <div className="flex items-center gap-3 text-[12.5px] text-[#d8d2c5]">
              <span className="grid size-6 place-items-center rounded border border-white/15 text-[10px] font-semibold text-[#d9a294]">
                L
              </span>
              It&apos;s an L. I don&apos;t believe it.
            </div>
          </div>
        </div>

        <p className="text-[10.5px] uppercase tracking-[0.18em] text-[#8f887a]">
          One person. One verdict.
        </p>
      </div>

      {/* Form */}
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="group inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
            Back to W/L
          </Link>
          <Link to="/" className="lg:hidden" aria-label="W/L — home">
            <Brand className="text-[20px]" />
          </Link>
        </div>

        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-sm py-12">
            {step === "email" ? (
              <>
                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Sign in
                </p>
                <h1 className="mt-4 font-display text-[40px] leading-[1.02] tracking-[-0.015em]">
                  Take your seat
                  <br />
                  in the jury.
                </h1>
                <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
                  Enter your email and we&apos;ll send a six-digit code. New here?
                  The same code creates your account.
                </p>

                <form onSubmit={requestCode} className="mt-8">
                  <label
                    htmlFor="email"
                    className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    Email
                  </label>
                  <div className="relative mt-2">
                    <Mail
                      className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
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
                      className="h-11 border-border bg-card pl-9 text-[14.5px] shadow-none focus-visible:border-foreground/30 focus-visible:ring-0"
                    />
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="mt-3 border border-destructive/25 bg-destructive/5 px-3 py-2 text-[12px] leading-relaxed text-destructive"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="mt-5 h-11 w-full gap-1.5 shadow-none"
                    disabled={pending !== null}
                  >
                    {pending === "code" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ArrowRight className="size-4" />
                    )}
                    Send sign-in code
                  </Button>

                  <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    No password to remember. The code expires in 15 minutes.
                  </p>
                </form>

                <div className="my-7 flex items-center gap-3">
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    or
                  </span>
                  <span className="h-px flex-1 bg-border" aria-hidden="true" />
                </div>

                <Button
                  type="button"
                  variant="outline"
                  className="h-11 w-full gap-2 border-border bg-transparent text-[13px] shadow-none hover:bg-secondary"
                  onClick={continueAsGuest}
                  disabled={pending !== null}
                >
                  {pending === "guest" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <UserX className="size-4" />
                  )}
                  Continue as guest
                </Button>
                <p className="mt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
                  Guests can vote and comment. A guest account can&apos;t recover
                  its history later.
                </p>
              </>
            ) : (
              <>
                <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                  Check your inbox
                </p>
                <h1 className="mt-4 font-display text-[40px] leading-[1.02] tracking-[-0.015em]">
                  Six digits
                  <br />
                  and you&apos;re in.
                </h1>
                <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
                  We sent a code to{" "}
                  <span className="text-foreground">{email}</span>. It expires in
                  15 minutes.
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
                            className="h-12 w-11 rounded-md border border-border bg-card text-[16px]"
                          />
                        ))}
                      </InputOTPGroup>
                    </InputOTP>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="mt-4 border border-destructive/25 bg-destructive/5 px-3 py-2 text-[12px] leading-relaxed text-destructive"
                    >
                      {error}
                    </p>
                  )}

                  <Button
                    type="submit"
                    size="lg"
                    className="mt-5 h-11 w-full gap-1.5 shadow-none"
                    disabled={pending !== null || code.length !== 6}
                  >
                    {pending === "verify" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <ArrowRight className="size-4" />
                    )}
                    Verify and continue
                  </Button>

                  <div className="mt-4 flex items-center justify-between text-[11.5px] text-muted-foreground">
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
          </div>
        </div>

        <p className="text-center text-[10.5px] text-muted-foreground lg:text-left">
          By continuing you agree to keep the argument about ideas, not people.
        </p>
      </div>
    </div>
  );
}
