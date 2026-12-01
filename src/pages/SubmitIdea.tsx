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
        "text-[12px] tabular-nums text-muted-foreground",
        value.length > max && "text-destructive",
      )}
    >
      {value.length}/{max}
    </span>
  );
}

function FieldLabel({
  htmlFor,
  children,
  optional,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  optional?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex items-baseline gap-2 text-[14px] font-medium text-foreground"
    >
      {children}
      {optional && (
        <span className="text-[12.5px] font-normal text-muted-foreground">
          (optional)
        </span>
      )}
    </label>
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
    <div className="mx-auto w-full max-w-[1040px] px-5 py-10 sm:px-8 sm:py-14">
      {isSuspended && (
        <div className="mb-8 flex items-start gap-3 rounded-lg border border-lose-border bg-lose-soft px-4 py-3 text-[13px] text-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-lose" />
          <div>
            <p className="font-medium">Account suspended</p>
            <p className="mt-0.5 text-muted-foreground">
              {user?.suspendedReason ||
                "Your account is suspended and cannot submit new ideas, vote, or comment."}
            </p>
          </div>
        </div>
      )}

      <header className="border-b border-border pb-8">
        <h1 className="text-[clamp(2.1rem,5vw,3.25rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground">
          Pitch an idea
        </h1>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-4">
          <p className="max-w-lg text-[16px] leading-relaxed text-muted-foreground">
            No deck or pitch theatre. Share the idea clearly and let the
            community vote W or L.
          </p>
          {profile && (
            <p className="text-[13px] text-muted-foreground">
              Publishing as{" "}
              <Link
                to={`/profile/${profile.username}`}
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                @{profile.username}
              </Link>
            </p>
          )}
        </div>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1.28fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[18px] font-semibold tracking-[-0.02em] text-foreground">
            The pitch is the product.
          </p>
          <p className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
            Write like the person who has to build it tomorrow. Specifics beat
            adjectives; an honest weakness beats an invented strength.
          </p>

          <div className="mt-7 divide-y divide-border border-t border-border">
            {[
              "Be specific about who it's for and why it works.",
              "No fake traction, invented users, or undisclosed ads.",
              "Argue the idea, never the person behind it.",
            ].map((rule, index) => (
              <div
                key={rule}
                className="flex gap-3.5 py-3.5 text-[13px] leading-relaxed text-muted-foreground"
              >
                <span className="shrink-0 text-[12px] font-medium tabular-nums text-muted-foreground/70">
                  0{index + 1}
                </span>
                {rule}
              </div>
            ))}
          </div>

          <div className="mt-7 hidden rounded-xl border border-border bg-surface-subtle p-5 sm:block">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-win">
                  W
                </p>
                <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                  Worth building
                </p>
              </div>
              <span className="text-[20px] font-light text-border">/</span>
              <div className="text-right">
                <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-lose">
                  L
                </p>
                <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                  Leave it
                </p>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-3 text-[12px] text-muted-foreground">
              One idea. Two possible verdicts.
            </p>
          </div>
        </aside>

        <form onSubmit={handleSubmit(onSubmit)} className="min-w-0 space-y-7" noValidate>
          <section>
            <div className="flex items-baseline justify-between gap-4">
              <FieldLabel htmlFor="title">Idea name</FieldLabel>
              <Counter value={values.title ?? ""} max={100} />
            </div>
            <Input
              id="title"
              {...register("title")}
              maxLength={100}
              placeholder="A clear, memorable name"
              aria-invalid={Boolean(errors.title)}
              className="mt-2 h-11 text-[15px]"
            />
            {errors.title && (
              <p className="mt-1.5 text-[12px] text-destructive">
                {errors.title.message}
              </p>
            )}
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-4">
              <FieldLabel htmlFor="shortDescription">Short pitch</FieldLabel>
              <Counter value={values.shortDescription ?? ""} max={200} />
            </div>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              One or two sentences shown in the feed.
            </p>
            <Textarea
              id="shortDescription"
              {...register("shortDescription")}
              maxLength={200}
              rows={2}
              placeholder="The one-line version of why this should exist."
              aria-invalid={Boolean(errors.shortDescription)}
              className="mt-2 min-h-[5rem] resize-none text-[14.5px] leading-relaxed"
            />
            {errors.shortDescription && (
              <p className="mt-1.5 text-[12px] text-destructive">
                {errors.shortDescription.message}
              </p>
            )}
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-4">
              <FieldLabel htmlFor="description">The full case</FieldLabel>
              <Counter value={values.description ?? ""} max={2500} />
            </div>
            <p className="mt-1 text-[12.5px] text-muted-foreground">
              The problem, who has it, why now, and why this works.
            </p>
            <Textarea
              id="description"
              {...register("description")}
              maxLength={2500}
              rows={10}
              placeholder="Make the argument a stranger could follow — and a sceptic could test."
              aria-invalid={Boolean(errors.description)}
              className="mt-2 min-h-56 resize-y text-[14.5px] leading-[1.7]"
            />
            {errors.description && (
              <p className="mt-1.5 text-[12px] text-destructive">
                {errors.description.message}
              </p>
            )}
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              Blank lines become paragraphs on the idea page.
            </p>
          </section>

          <section>
            <FieldLabel>Category</FieldLabel>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <div
                  className="mt-2.5 flex flex-wrap gap-1.5"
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
                          "rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                          active
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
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

          <section>
            <FieldLabel htmlFor="websiteUrl" optional>
              Website
            </FieldLabel>
            <Input
              id="websiteUrl"
              {...register("websiteUrl")}
              placeholder="https://"
              inputMode="url"
              aria-invalid={Boolean(errors.websiteUrl)}
              className="mt-2 h-11 text-[14px]"
            />
            {errors.websiteUrl && (
              <p className="mt-1.5 text-[12px] text-destructive">
                {errors.websiteUrl.message}
              </p>
            )}
            <p className="mt-1.5 text-[12px] text-muted-foreground">
              A landing page or prototype link, if one exists.
            </p>
          </section>

          <div className="flex flex-col-reverse items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
            <p className="max-w-xs text-[12.5px] leading-relaxed text-muted-foreground">
              Published ideas are public and open for voting immediately. You
              can edit the text later.
            </p>
            <Button
              type="submit"
              size="lg"
              className="h-11 w-full justify-between gap-3 px-5 sm:w-auto"
              disabled={isSubmitting}
            >
              <span className="flex items-center gap-2">
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Publish idea
              </span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
