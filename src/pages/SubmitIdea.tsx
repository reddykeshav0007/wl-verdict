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
        "font-mono text-[11px] tabular-nums text-[#737373]",
        value.length > max && "text-[#e36d6d]",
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
    <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
      {isSuspended && (
        <div className="mb-8 flex items-start gap-3 rounded-[8px] border border-[#e36d6d]/40 bg-[#261515] px-4 py-3.5 text-[13px] text-white">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#e36d6d]" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-[#a1a1a1]">
              {user?.suspendedReason ||
                "Your account is suspended and cannot submit new ideas, vote, or comment."}
            </p>
          </div>
        </div>
      )}

      <header className="border-b border-[#181818] pb-8">
        <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
          New pitch
        </p>
        <h1 className="mt-3 max-w-2xl text-[clamp(2.2rem,5vw,3.3rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
          Put your idea to the test.
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#a1a1a1]">
          Share your startup idea and let the internet decide.
        </p>
        {profile && (
          <p className="mt-4 text-[12px] text-[#737373]">
            Publishing as{" "}
            <Link
              to={`/profile/${profile.username}`}
              className="text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white"
            >
              @{profile.username}
            </Link>
          </p>
        )}
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-6">
            <h2 className="text-[16px] font-semibold text-white">
              Writing a strong pitch
            </h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#a1a1a1]">
              Specifics beat hype. Explain the concrete problem, who hits it,
              and why your approach works.
            </p>

            <div className="mt-6 divide-y divide-[#181818] border-t border-[#181818]">
              {[
                "Be clear about who it is for and why they care.",
                "Skip fake traction numbers or promotional fluff.",
                "Published ideas can be edited later from your ledger.",
              ].map((rule, index) => (
                <div
                  key={rule}
                  className="flex gap-3 py-3.5 text-[13px] leading-relaxed text-[#a1a1a1] last:pb-0"
                >
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#525252]">
                    0{index + 1}
                  </span>
                  <span>{rule}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="min-w-0 rounded-[8px] border border-[#222222] bg-[#080808] p-6 sm:p-8"
          noValidate
        >
          <div className="space-y-7">
            <section>
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="title"
                  className="text-[13px] font-medium text-white"
                >
                  Idea name
                </label>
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
                <p className="mt-1.5 text-[12px] text-[#e36d6d]">
                  {errors.title.message}
                </p>
              )}
            </section>

            <section>
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="shortDescription"
                  className="text-[13px] font-medium text-white"
                >
                  Short pitch
                </label>
                <Counter value={values.shortDescription ?? ""} max={200} />
              </div>
              <p className="mt-1 text-[12px] text-[#737373]">
                One or two sentences shown in the feed.
              </p>
              <Textarea
                id="shortDescription"
                {...register("shortDescription")}
                maxLength={200}
                rows={2}
                placeholder="The one-line version of why this should exist."
                aria-invalid={Boolean(errors.shortDescription)}
                className="mt-2 min-h-[5rem] resize-none"
              />
              {errors.shortDescription && (
                <p className="mt-1.5 text-[12px] text-[#e36d6d]">
                  {errors.shortDescription.message}
                </p>
              )}
            </section>

            <section>
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor="description"
                  className="text-[13px] font-medium text-white"
                >
                  Full description
                </label>
                <Counter value={values.description ?? ""} max={2500} />
              </div>
              <p className="mt-1 text-[12px] text-[#737373]">
                The problem, who has it, why now, and how it works.
              </p>
              <Textarea
                id="description"
                {...register("description")}
                maxLength={2500}
                rows={9}
                placeholder="Make the argument a stranger could follow and a skeptic could test."
                aria-invalid={Boolean(errors.description)}
                className="mt-2 min-h-52 resize-y leading-[1.7]"
              />
              {errors.description && (
                <p className="mt-1.5 text-[12px] text-[#e36d6d]">
                  {errors.description.message}
                </p>
              )}
            </section>

            <section>
              <span className="text-[13px] font-medium text-white">
                Category
              </span>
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
                            "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150",
                            active
                              ? "border-white bg-white text-black"
                              : "border-[#222222] bg-black text-[#a1a1a1] hover:border-[#383838] hover:text-white",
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
              <label
                htmlFor="websiteUrl"
                className="text-[13px] font-medium text-white"
              >
                Website{" "}
                <span className="font-normal text-[#737373]">(optional)</span>
              </label>
              <Input
                id="websiteUrl"
                {...register("websiteUrl")}
                placeholder="https://"
                inputMode="url"
                aria-invalid={Boolean(errors.websiteUrl)}
                className="mt-2 h-11"
              />
              {errors.websiteUrl && (
                <p className="mt-1.5 text-[12px] text-[#e36d6d]">
                  {errors.websiteUrl.message}
                </p>
              )}
            </section>
          </div>

          <div className="mt-8 flex flex-col-reverse items-start justify-between gap-4 border-t border-[#181818] pt-6 sm:flex-row sm:items-center">
            <p className="text-[12px] text-[#737373]">
              Published immediately and open for W/L voting.
            </p>
            <Button
              type="submit"
              size="lg"
              className="w-full justify-between gap-2 sm:w-auto"
              disabled={isSubmitting}
            >
              <span className="flex items-center gap-2">
                {isSubmitting && <Loader2 className="size-4 animate-spin" />}
                Put it to Vote
              </span>
              <ArrowRight className="size-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
