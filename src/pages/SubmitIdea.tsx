import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { CATEGORIES, type Category } from "@/lib/categories";
import { errorMessage } from "@/lib/errors";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "convex/react";
import { ArrowRight, Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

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
    .optional(),
});

type Values = z.infer<typeof schema>;

function Counter({ value, max }: { value: string; max: number }) {
  return (
    <span
      className={cn(
        "text-[11px] tabular-nums text-muted-foreground",
        value.length > max && "text-destructive",
      )}
    >
      {value.length}/{max}
    </span>
  );
}

export default function SubmitIdea() {
  usePageMeta({
    title: "Pitch an idea — W/L",
    description:
      "Put your startup idea in front of the internet. Every idea gets a verdict.",
    path: "/submit",
  });

  const { user } = useAuth();
  const { profile } = useProfile();
  const navigate = useNavigate();
  const createIdea = useMutation(api.ideas.create);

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

  const onSubmit = async (data: Values) => {
    try {
      const { slug } = await createIdea({
        title: data.title,
        shortDescription: data.shortDescription,
        description: data.description,
        category: data.category,
        websiteUrl: data.websiteUrl?.trim() || undefined,
      });
      toast("Your idea is live. Let the internet decide.");
      navigate(`/idea/${slug}`);
    } catch (error) {
      toast.error(errorMessage(error, "Your idea could not be published."));
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Submit an idea
          </p>
          <h1 className="mt-4 max-w-md font-display text-[clamp(2.6rem,5vw,3.9rem)] leading-[0.98] tracking-[-0.02em]">
            Put your idea to the test.
          </h1>
          <p className="mt-5 max-w-sm text-[14.5px] leading-relaxed text-muted-foreground">
            No deck, no traction metrics, no pitch theatre. Just the idea and the
            case for it. The internet supplies the verdict.
          </p>

          <div className="mt-10 max-w-sm border-t border-border">
            {[
              "Be specific about who it's for and why it works.",
              "No fake traction, invented users or undisclosed ads.",
              "Argue the idea, never the person behind it.",
            ].map((rule, index) => (
              <div
                key={rule}
                className="flex gap-4 border-b border-border py-4 text-[12.5px] leading-relaxed text-muted-foreground"
              >
                <span className="tabular-nums text-[10.5px] tracking-[0.12em] text-muted-foreground/70">
                  0{index + 1}
                </span>
                {rule}
              </div>
            ))}
          </div>

          {profile && (
            <p className="mt-6 text-[11.5px] text-muted-foreground">
              Publishing as{" "}
              <Link
                to={`/profile/${profile.username}`}
                className="text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                @{profile.username}
              </Link>
              {user?.email ? ` · ${user.email}` : ""}
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="min-w-0" noValidate>
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="title"
                className="text-[12px] font-medium tracking-wide"
              >
                Idea name
              </label>
              <Counter value={values.title ?? ""} max={100} />
            </div>
            <Input
              id="title"
              {...register("title")}
              maxLength={100}
              placeholder="A name worth remembering"
              aria-invalid={Boolean(errors.title)}
              className="mt-2 h-11 border-border bg-card text-[15px] shadow-none focus-visible:border-foreground/30 focus-visible:ring-0"
            />
            {errors.title && (
              <p className="mt-1.5 text-[11.5px] text-destructive">
                {errors.title.message}
              </p>
            )}
          </div>

          <div className="mt-7">
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="shortDescription"
                className="text-[12px] font-medium tracking-wide"
              >
                Short pitch
              </label>
              <Counter value={values.shortDescription ?? ""} max={200} />
            </div>
            <Textarea
              id="shortDescription"
              {...register("shortDescription")}
              maxLength={200}
              rows={2}
              placeholder="One or two sentences. This is what the feed shows."
              aria-invalid={Boolean(errors.shortDescription)}
              className="mt-2 min-h-20 resize-none border-border bg-card text-[14.5px] leading-relaxed shadow-none focus-visible:border-foreground/30 focus-visible:ring-0"
            />
            {errors.shortDescription && (
              <p className="mt-1.5 text-[11.5px] text-destructive">
                {errors.shortDescription.message}
              </p>
            )}
          </div>

          <div className="mt-7">
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="description"
                className="text-[12px] font-medium tracking-wide"
              >
                Full description
              </label>
              <Counter value={values.description ?? ""} max={2500} />
            </div>
            <Textarea
              id="description"
              {...register("description")}
              maxLength={2500}
              rows={9}
              placeholder="The case for it: the problem, who has it, why now, and why this works."
              aria-invalid={Boolean(errors.description)}
              className="mt-2 min-h-48 resize-y border-border bg-card text-[14.5px] leading-relaxed shadow-none focus-visible:border-foreground/30 focus-visible:ring-0"
            />
            {errors.description && (
              <p className="mt-1.5 text-[11.5px] text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="mt-7">
            <span className="text-[12px] font-medium tracking-wide">
              Category
            </span>
            <Controller
              control={control}
              name="category"
              render={({ field }) => (
                <div
                  className="mt-2 flex flex-wrap gap-1.5"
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
                          "rounded-full border px-3 py-1.5 text-[12px] transition-colors duration-200",
                          active
                            ? "border-foreground/25 bg-foreground text-background"
                            : "border-border bg-card text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                        )}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </div>

          <div className="mt-7">
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="websiteUrl"
                className="text-[12px] font-medium tracking-wide"
              >
                Website <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
            </div>
            <Input
              id="websiteUrl"
              {...register("websiteUrl")}
              placeholder="https://"
              inputMode="url"
              aria-invalid={Boolean(errors.websiteUrl)}
              className="mt-2 h-11 border-border bg-card text-[14px] shadow-none focus-visible:border-foreground/30 focus-visible:ring-0"
            />
            {errors.websiteUrl && (
              <p className="mt-1.5 text-[11.5px] text-destructive">
                {errors.websiteUrl.message}
              </p>
            )}
            <p className="mt-2 text-[11.5px] text-muted-foreground">
              A landing page or waitlist, if one exists. Skip it if not.
            </p>
          </div>

          <div className="mt-9 flex flex-col-reverse items-start justify-between gap-4 border-t border-border pt-6 sm:flex-row sm:items-center">
            <p className="max-w-[15rem] text-[11px] leading-relaxed text-muted-foreground">
              Published ideas are public and can be voted on immediately.
            </p>
            <Button
              type="submit"
              size="lg"
              className="h-11 w-full gap-1.5 px-5 shadow-none sm:w-auto"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ArrowRight className="size-4" />
              )}
              Put it to a vote
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
