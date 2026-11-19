import { Comments } from "@/components/comments/Comments";
import type { IdeaListItem } from "@/components/idea/IdeaCard";
import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import type { Category } from "@/lib/categories";
import {
  formatCount,
  formatDate,
  relativeTime,
  splitPercentages,
  verdictLabel,
} from "@/lib/format";
import { SITE_URL, usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowUpRight,
  EyeOff,
  Link2,
  PenLine,
  ShieldAlert,
  Twitter,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";

function DetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1120px] px-5 py-10 sm:px-8"
      aria-hidden="true"
    >
      <div className="h-2 w-28 animate-pulse bg-muted" />
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <div className="h-2 w-20 animate-pulse bg-muted" />
          <div className="mt-6 h-12 w-full animate-pulse bg-muted" />
          <div className="mt-3 h-12 w-4/5 animate-pulse bg-muted" />
          <div className="mt-8 h-4 w-full animate-pulse bg-muted/70" />
          <div className="mt-2 h-4 w-2/3 animate-pulse bg-muted/70" />
          <div className="mt-12 space-y-3">
            {[0, 1, 2, 3].map((line) => (
              <div
                key={line}
                className="h-3 w-full animate-pulse bg-muted/60"
              />
            ))}
          </div>
        </div>
        <div className="h-80 animate-pulse bg-ink/90" />
      </div>
    </div>
  );
}

type IdeaDetailData = {
  idea: {
    _id: string;
    _creationTime: number;
    title: string;
    slug: string;
    shortDescription: string;
    description: string;
    category: Category;
    websiteUrl?: string;
    status: "published" | "hidden";
    wVotes: number;
    lVotes: number;
  };
  author: {
    clerkUserId?: string;
    username: string;
    displayName: string;
    avatarUrl?: string;
    bio?: string;
    ideasCount?: number;
  };
  isOwner: boolean;
  viewerIsAdmin: boolean;
  related?: IdeaListItem[];
};

export default function IdeaDetail() {
  const { slug = "" } = useParams();
  const { user, getToken, isAuthenticated } = useAuth();
  const [loaded, setLoaded] = useState<{
    slug: string;
    data: IdeaDetailData | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const fetchDetail = async () => {
      try {
        const result = await apiJson<IdeaDetailData>(
          `/api/ideas/${encodeURIComponent(slug)}`,
          isAuthenticated ? { getToken } : undefined,
        );
        if (active) setLoaded({ slug, data: result });
      } catch {
        if (active) setLoaded({ slug, data: null });
      }
    };
    void fetchDetail();
    const onChange = () => {
      void fetchDetail();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [slug, isAuthenticated, getToken]);

  const data = loaded?.slug === slug ? loaded.data : undefined;

  const idea = data?.idea;
  const total = idea ? idea.wVotes + idea.lVotes : 0;
  const split = splitPercentages(idea?.wVotes ?? 0, idea?.lVotes ?? 0);

  usePageMeta({
    title: idea ? `${idea.title} — W/L` : "Idea — W/L",
    description: idea?.shortDescription ?? "A startup idea on W/L.",
    path: `/idea/${slug}`,
    type: "article",
  });

  const authorProfile = data?.author
    ? {
        profile: { bio: data.author.bio },
        stats: { ideas: data.author.ideasCount ?? 1 },
      }
    : null;
  const relatedIdeas = data?.related ?? [];

  const ideaId = data?.idea._id;
  useEffect(() => {
    if (ideaId && window.location.hash === "#discussion") {
      document.getElementById("discussion")?.scrollIntoView({ block: "start" });
    }
  }, [ideaId]);

  if (data === undefined) return <DetailSkeleton />;

  if (data === null || !idea) {
    return (
      <div className="mx-auto w-full max-w-[1120px] px-5 py-20 sm:px-8">
        <p
          className="font-serif text-[88px] italic leading-none text-border"
          aria-hidden="true"
        >
          404
        </p>
        <p className="eyebrow mt-6 text-foreground/55">Case not found</p>
        <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.4rem,6vw,4rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
          This idea doesn&apos;t exist — or it&apos;s been taken down.
        </h1>
        <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted-foreground">
          Ideas hidden by moderation are only visible to their author. The rest
          of the ledger is still worth a look.
        </p>
        <Button asChild className="mt-8 h-10 gap-1.5">
          <Link to="/trending">
            Explore ideas
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
      </div>
    );
  }

  const shareUrl = `${SITE_URL}/idea/${idea.slug}`;
  const shareText = `${idea.title} — W or L?`;
  const xIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText,
  )}&url=${encodeURIComponent(shareUrl)}`;

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: shareText, url: shareUrl });
        return;
      } catch {
        // Fall through to copying the link.
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast("Link copied.");
    } catch {
      toast.error("Could not copy the link.");
    }
  };

  const paragraphs = idea.description.split(/\n{2,}/).filter(Boolean);
  const hidden = idea.status === "hidden";
  const isOwner = data.isOwner;

  return (
    <article className="mx-auto w-full max-w-[1120px] px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/trending"
          className="group inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
          Back to the ledger
        </Link>
        <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
          {hidden ? "Under review" : "The case file"}
        </span>
      </div>

      {hidden && (
        <div className="mt-6 flex items-start gap-3 border border-border bg-secondary/60 px-4 py-3">
          <EyeOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            This idea is hidden from public feeds while moderation reviews it.
            {isOwner ? " Only you and moderators can see this page." : ""}
          </p>
        </div>
      )}

      <header className="mt-8 border-b border-border pb-8 sm:mt-10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[9px] font-semibold uppercase tracking-[0.18em]">
          <span className="flex items-center gap-2 text-foreground/75">
            <span className="size-1 bg-win" aria-hidden="true" />
            {idea.category}
          </span>
          <span className="text-border" aria-hidden="true">
            /
          </span>
          <time
            dateTime={new Date(idea._creationTime).toISOString()}
            className="text-muted-foreground"
          >
            Filed {formatDate(idea._creationTime)}
          </time>
        </div>

        <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-12">
          <div className="min-w-0">
            <h1 className="max-w-4xl font-display text-[clamp(2.35rem,5.8vw,4.6rem)] font-extrabold leading-[0.98] tracking-[-0.055em]">
              {idea.title}
            </h1>

            <p className="mt-6 max-w-[62ch] border-l-2 border-foreground/20 pl-4 text-[17px] leading-[1.65] text-foreground/80 sm:pl-5 sm:text-[19px]">
              {idea.shortDescription}
            </p>

            {idea.websiteUrl && (
              <a
                href={idea.websiteUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-5 inline-flex items-center gap-1.5 border-b border-border pb-0.5 text-[11.5px] text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
              >
                {idea.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                <ArrowUpRight className="size-3" />
              </a>
            )}
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-4 border-t border-border pt-5 lg:flex-col lg:justify-end lg:gap-4 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Pitched by
              </p>
              <Link
                to={`/profile/${data.author.username}`}
                className="mt-2 flex items-center gap-2.5 transition-opacity hover:opacity-70"
              >
                <UserAvatar
                  name={data.author.displayName}
                  image={data.author.avatarUrl}
                  size="sm"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[12px] font-medium">
                    {data.author.displayName}
                  </span>
                  <span className="block truncate text-[10.5px] text-muted-foreground">
                    @{data.author.username}
                  </span>
                </span>
              </Link>
            </div>
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                The question
              </p>
              <p className="mt-2 font-serif text-[19px] italic leading-tight">
                Should this exist?
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="mt-9 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
        <aside className="order-first min-w-0 lg:order-none lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
          <div className="bg-ink p-6 text-ivory sm:p-7">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.2em] text-ivory/45">
                The verdict
              </p>
              <span className="inline-flex items-center gap-1.5 text-[8px] font-medium uppercase tracking-[0.16em] text-ivory/30">
                <span className="size-1 bg-win" aria-hidden="true" />
                Community
              </span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3">
              <div>
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-win">
                  W
                </span>
                <p className="mt-1 font-display text-[46px] font-extrabold leading-none tracking-[-0.06em] text-win tabular-nums">
                  {total === 0 ? "—" : `${split.w}%`}
                </p>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.12em] text-ivory/30">
                  Build it
                </span>
              </div>
              <div className="text-right">
                <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-lose">
                  L
                </span>
                <p className="mt-1 font-display text-[46px] font-extrabold leading-none tracking-[-0.06em] text-lose tabular-nums">
                  {total === 0 ? "—" : `${split.l}%`}
                </p>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.12em] text-ivory/30">
                  Leave it
                </span>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              size="lg"
              showLabels={false}
              tone="dark"
              className="mt-4"
            />

            <p className="mt-3 text-[11px] leading-relaxed text-ivory/45">
              {total === 0
                ? "No votes yet. Cast the first verdict."
                : `${verdictLabel(idea.wVotes, idea.lVotes)} · ${formatCount(total)} ${total === 1 ? "vote" : "votes"}`}
            </p>

            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2.5 text-[8.5px] font-semibold uppercase tracking-[0.18em] text-ivory/35">
                Cast your verdict
              </p>
              <VoteButtons
                ideaId={idea._id}
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                layout="stack"
                tone="dark"
              />
              <p className="mt-3 text-[10px] leading-relaxed text-ivory/30">
                One verdict per person. Change it whenever the argument changes.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-x border-b border-border bg-card px-3.5 py-2.5">
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Link2 className="size-3" aria-hidden="true" />
              Copy link
            </button>
            <a
              href={xIntent}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <Twitter className="size-3" aria-hidden="true" />
              Post
            </a>
            {!isOwner && user && (
              <ReportDialog targetType="idea" targetId={idea._id} />
            )}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              About the author
            </p>
            <div className="mt-2.5 flex items-center gap-2.5">
              <UserAvatar
                name={data.author.displayName}
                image={data.author.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[12.5px] font-medium transition-colors hover:text-foreground/70"
                >
                  {data.author.displayName}
                </Link>
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  @{data.author.username}
                </Link>
              </div>
            </div>

            {authorProfile?.profile.bio && (
              <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
                {authorProfile.profile.bio}
              </p>
            )}

            <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>
                {authorProfile
                  ? `${formatCount(authorProfile.stats.ideas)} ${authorProfile.stats.ideas === 1 ? "idea" : "ideas"} pitched`
                  : "Pitched this idea"}
              </span>
              <Link
                to={`/profile/${data.author.username}`}
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                Profile
                <ArrowUpRight className="size-3" />
              </Link>
            </div>
          </div>

          {data.viewerIsAdmin && (
            <Link
              to="/admin"
              className="mt-4 flex items-center gap-2 border border-dashed border-border px-3.5 py-2.5 text-[10.5px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
            >
              <ShieldAlert className="size-3.5" />
              Moderate in the admin panel
            </Link>
          )}
        </aside>

        <div className="order-2 min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
          <section aria-labelledby="pitch-heading">
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
              <h2
                id="pitch-heading"
                className="text-[9px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
              >
                The pitch
              </h2>
              <span className="font-serif text-[13px] italic text-muted-foreground">
                In the founder&apos;s words
              </span>
            </div>

            <div className="idea-prose idea-prose--dropcap mt-6 max-w-[64ch] text-[15.5px] leading-[1.8] text-foreground/90 sm:text-[16px]">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>

          {isOwner && !hidden && (
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
                <Link to="/dashboard">
                  <PenLine className="size-3.5" />
                  Edit this idea
                </Link>
              </Button>
              <span className="text-[11px] text-muted-foreground">
                Your idea. You can still vote on it.
              </span>
            </div>
          )}

          <div className="mt-14 border-t border-border pt-9">
            <Comments ideaId={idea._id} />
          </div>
        </div>
      </div>

      {relatedIdeas.length > 0 && (
        <section className="mt-16 border-t border-border pt-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Keep reading</p>
              <h2 className="mt-2 font-display text-[26px] font-extrabold leading-none tracking-[-0.05em] sm:text-[31px]">
                More in {idea.category}
              </h2>
            </div>
            <Link
              to="/trending"
              className="group inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
            >
              All ideas
              <ArrowUpRight className="size-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-3">
            {relatedIdeas.map((entry) => {
              const entrySplit = splitPercentages(entry.wVotes, entry.lVotes);
              return (
                <article
                  key={entry._id}
                  className="group relative bg-background p-5 transition-colors duration-300 hover:bg-card"
                >
                  <div className="flex items-center justify-between text-[8.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                    <span>{entry.category}</span>
                    <time
                      dateTime={new Date(entry._creationTime).toISOString()}
                    >
                      {relativeTime(entry._creationTime)}
                    </time>
                  </div>
                  <h3 className="mt-3 font-display text-[17px] font-semibold leading-[1.2] tracking-[-0.03em]">
                    <Link
                      to={`/idea/${entry.slug}`}
                      className="outline-none after:absolute after:inset-0 after:content-['']"
                    >
                      {entry.title}
                    </Link>
                  </h3>
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                      <span className={cn(entrySplit.total > 0 ? "text-win" : "text-muted-foreground")}>
                        W {entrySplit.total > 0 ? `${entrySplit.w}%` : "—"}
                      </span>
                      <span className={cn(entrySplit.total > 0 ? "text-lose" : "text-muted-foreground")}>
                        {entrySplit.total > 0 ? `${entrySplit.l}%` : "—"} L
                      </span>
                    </div>
                    <VerdictBar
                      wVotes={entry.wVotes}
                      lVotes={entry.lVotes}
                      showLabels={false}
                      className="mt-2"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}
