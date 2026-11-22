import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { CATEGORIES, type Category } from "@/lib/categories";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, ShieldAlert } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { z } from "zod";
import { apiJson, notifyLedgerChanged } from "@/lib/api";

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give the idea a name of at least 3 characters.")
    .max(100, "Idea names are limited to 100 characters."),
  shortDescription: z
    .string()
    .trim()
    .min(10, "The short pitch needs at least 10 characters.")
    .max(200, "Short pitches are limited to 200 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Make the case in at least 20 characters.")
    .max(2500, "Descriptions are limited to 2,500 characters."),
  category: z.enum(CATEGORIES),
  websiteUrl: z
    .string()
    .trim()
    .max(300, "Keep the URL under 300 characters.")
    .refine(
      (val) => val === "" || /^https?:\/\/.+/i.test(val),
      "Website URL must start with http:// or https://.",
    )
    .optional(),
});

type Values = z.infer<typeof schema>;

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span
      className={cn(
        "text-[10px] tabular-nums text-muted-foreground",
        value.length > max && "text-destructive",
      )}
    >
      {value.length}/{max}
    </span>
  );
}

function FieldLabel({
  number,
  htmlFor,
  children,
  optional,
}: {
  number: string;
  htmlFor?: string;
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2.5">
      <label
        htmlFor={htmlFor}
        className="flex items-baseline gap-2 text-[11px] font-semibold tracking-[-0.01em]"
      >
        <span className="text-[9px] font-medium tabular-nums tracking-[0.12em] text-muted-foreground">
          {number}
        </span>
        {children}
        {optional && (
          <span className="text-[10px] font-normal text-muted-foreground">
            optional
          </span>
        )}
      </label>
    </div>
  );
}

export default function SubmitIdea() {
  usePageMeta({
    title: "Pitch an idea — W/L",
    description:
      "Put your startup idea in front of the internet. Every idea gets a verdict.",
    path: "/submit",
  });

  const navigate = useNavigate();
  const { user, getToken } = useAuth();
  const { profile } = useProfile() as { profile: { username: string } | null };
  const isSuspended = user?.status === "suspended";

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    mode: "onBlur",
    defaultValues: {
      title: "",
      shortDescription: "",
      description: "",
      category: "AI & Technology",
      websiteUrl: "",
    },
  });

  const values = watch();

  const onSubmit = async (formValues: Values) => {
    try {
      const created = await apiJson<{ id: string; slug: string }>(
        "/api/ideas",
        {
          method: "POST",
          getToken,
          body: formValues,
        },
      );
      if (!created?.id || !created?.slug) {
        throw new Error(
          "Your idea could not be verified after submission. Please try again.",
        );
      }
      notifyLedgerChanged();
      toast.success("Your idea is live.");
      navigate(`/idea/${encodeURIComponent(created.slug)}`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit your idea.",
      );
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14">
      {isSuspended && (
        <div className="mb-8 flex items-start gap-3 border border-lose/35 bg-lose-soft/60 px-4 py-3 text-[12.5px] text-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-lose" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-muted-foreground">
              {user?.suspendedReason ||
                "Your account is suspended and cannot submit new ideas, vote, or comment."}
            </p>
          </div>
        </div>
      )}
      <header className="grid gap-6 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="flex items-center gap-2.5 text-[9px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
            <span className="size-1.5 bg-win" aria-hidden="true" />
            New entry · The ledger
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.7rem,6vw,4.6rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
            Put your idea
            <br />
            to the test.
          </h1>
        </div>
        <div className="max-w-xs pb-1 lg:border-l lg:border-border lg:pl-6">
          <p className="text-[12px] leading-[1.7] text-muted-foreground">
            No deck, no traction metrics, no pitch theatre. Just the idea and the
            case for it. The internet supplies the verdict.
          </p>
          {profile && (
            <p className="mt-3 text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
              Publishing as{" "}
              <Link
                to={`/profile/${profile.username}`}
                className="text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
              >
                @{profile.username}
              </Link>
              {user?.email ? ` · ${user.email}` : ""}
            </p>
          )}
        </div>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="font-serif text-[clamp(1.9rem,3.4vw,2.4rem)] italic leading-[1.12] tracking-[-0.015em]">
            The pitch is
            <br />
            the product.
          </p>
          <p className="mt-4 max-w-sm text-[13px] leading-[1.75] text-muted-foreground">
            Write like the person who has to build it tomorrow. Specifics beat
            adjectives; an honest weakness beats an invented strength.
          </p>

          <div className="mt-8 border-t border-border">
            {[
              "Be specific about who it's for and why it works.",
              "No fake traction, invented users or undisclosed ads.",
              "Argue the idea, never the person behind it.",
            ].map((rule, index) => (
              <div
                key={rule}
                className="flex gap-3.5 border-b border-border py-4 text-[12px] leading-relaxed text-muted-foreground"
              >
                <span className="shrink-0 text-[9px] tabular-nums tracking-[0.12em] text-muted-foreground/60">
                  0{index + 1}
                </span>
                {rule}
              </div>
            ))}
          </div>

          <div className="mt-8 hidden bg-ink p-5 text-ivory sm:block">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-[44px] font-extrabold leading-[0.7] tracking-[-0.08em] text-win">
                  W
                </p>
                <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-ivory/45">
                  Build it
                </p>
              </div>
              <span className="font-display text-[28px] font-light text-ivory/20">
                /
              </span>
              <div className="text-right">
                <p className="font-display text-[44px] font-extrabold leading-[0.7] tracking-[-0.08em] text-lose">
                  L
                </p>
                <p className="mt-3 text-[9px] uppercase tracking-[0.14em] text-ivory/45">
                  Leave it
                </p>
              </div>
            </div>
            <p className="mt-5 border-t border-white/10 pt-3 text-[10.5px] leading-relaxed text-ivory/35">
              One idea. Two possible verdicts. No neutral ground.
            </p>
          </div>
        </aside>

        <form onSubmit={handleSubmit(onSubmit)} className="min-w-0" noValidate>
          <section>
            <FieldLabel number="01" htmlFor="title">
              Idea name
            </FieldLabel>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <p className="text-[10px] text-muted-foreground">
                A name worth remembering.
              </p>
              <Counter value={values.title ?? ""} max={100} />
            </div>
            <Input
              id="title"
              {...register("title")}
              maxLength={100}
              placeholder="A name worth remembering"
              aria-invalid={Boolean(errors.title)}
              className="mt-3 h-12 border-border bg-card px-3.5 text-[16px] font-medium tracking-[-0.01em] shadow-none"
            />
            {errors.title && (
              <p className="mt-1.5 text-[11px] text-destructive">
                {errors.title.message}
              </p>
            )}
          </section>

          <section className="mt-8">
            <FieldLabel number="02" htmlFor="shortDescription">
              Short pitch
            </FieldLabel>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <p className="text-[10px] text-muted-foreground">
                One or two sentences. This is what the feed shows.
              </p>
              <Counter value={values.shortDescription ?? ""} max={200} />
            </div>
            <Textarea
              id="shortDescription"
              {...register("shortDescription")}
              maxLength={200}
              rows={2}
              placeholder="The one-line version of why this should exist."
              aria-invalid={Boolean(errors.shortDescription)}
              className="mt-3 min-h-[5rem] resize-none border-border bg-card px-3.5 py-3 text-[14.5px] leading-relaxed"
            />
            {errors.shortDescription && (
              <p className="mt-1.5 text-[11px] text-destructive">
                {errors.shortDescription.message}
              </p>
            )}
          </section>

          <section className="mt-8">
            <FieldLabel number="03" htmlFor="description">
              The full case
            </FieldLabel>
            <div className="mt-2 flex items-baseline justify-between gap-4">
              <p className="text-[10px] text-muted-foreground">
                The problem, who has it, why now, and why this works.
              </p>
              <Counter value={values.description ?? ""} max={2500} />
            </div>
            <Textarea
              id="description"
              {...register("description")}
              maxLength={2500}
              rows={10}
              placeholder="Make the argument a stranger could follow — and a sceptic could test."
              aria-invalid={Boolean(errors.description)}
              className="mt-3 min-h-56 resize-y border-border bg-card px-3.5 py-3 text-[14.5px] leading-[1.75]"
            />
            {errors.description && (
              <p className="mt-1.5 text-[11px] text-destructive">
                {errors.description.message}
              </p>
            )}
            <p className="mt-2 text-[10px] text-muted-foreground">
              Blank lines become paragraphs on the idea page.
            </p>
          </section>

          <section className="mt-8">
            <FieldLabel number="04">Category</FieldLabel>
            <p className="mt-2 text-[10px] text-muted-foreground">
              Where should this sit in the ledger?
            </p>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <div
                  className="mt-3 flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Category"
                >
                  {CATEGORIES.map((category) => {
                    const active = field.value === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={active}
                        onClick={() => field.onChange(category as Category)}
                        className={cn(
                          "border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] transition-colors duration-200",
                          active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </section>

          <section className="mt-8">
            <FieldLabel number="05" htmlFor="websiteUrl" optional>
              Website
            </FieldLabel>
            <Input
              id="websiteUrl"
              {...register("websiteUrl")}
              placeholder="https://"
              inputMode="url"
              aria-invalid={Boolean(errors.websiteUrl)}
              className="mt-3 h-11 border-border bg-card px-3.5 text-[14px]"
            />
            {errors.websiteUrl && (
              <p className="mt-1.5 text-[11px] text-destructive">
                {errors.websiteUrl.message}
              </p>
            )}
            <p className="mt-2 text-[10px] text-muted-foreground">
              A landing page or waitlist, if one exists. Skip it if not.
            </p>
          </section>

          <div className="mt-10 flex flex-col-reverse items-start justify-between gap-4 border-t border-border pt-5 sm:flex-row sm:items-center">
            <p className="max-w-[16rem] text-[10.5px] leading-relaxed text-muted-foreground">
              Published ideas are public and can be voted on immediately. You can
              edit the text later.
            </p>
            <Button
              type="submit"
              size="lg"
              className="h-12 w-full justify-between gap-3 px-4 sm:w-auto"
              disabled={isSubmitting}
            >
              <span className="flex items-center gap-2">
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Put it to a vote
              </span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
