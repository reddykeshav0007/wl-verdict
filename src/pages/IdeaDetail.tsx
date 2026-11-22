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
  Share2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";

function DetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8"
      aria-hidden="true"
    >
      <div className="h-4 w-28 rounded bg-[#141414]" />
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div>
          <div className="h-4 w-24 rounded bg-[#141414]" />
          <div className="mt-5 h-10 w-4/5 rounded bg-[#141414]" />
          <div className="mt-4 h-5 w-full rounded bg-[#111111]" />
          <div className="mt-2 h-5 w-2/3 rounded bg-[#111111]" />
          <div className="mt-10 space-y-3">
            {[0, 1, 2, 3].map((line) => (
              <div key={line} className="h-4 w-full rounded bg-[#111111]" />
            ))}
          </div>
        </div>
        <div className="h-80 rounded-[8px] border border-[#222222] bg-[#080808]" />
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
      <div className="mx-auto w-full max-w-[1200px] px-5 py-20 sm:px-8">
        <p className="font-mono text-[13px] text-[#737373]">404</p>
        <h1 className="mt-3 max-w-2xl text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
          This idea does not exist or was removed.
        </h1>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#a1a1a1]">
          Ideas hidden by moderation are only visible to their author.
        </p>
        <Button asChild className="mt-7">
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
        // Fall through to clipboard copy.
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
    <article className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/trending"
          className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a1a1] transition-colors hover:text-white"
        >
          <ArrowLeft className="size-3.5" />
          Back to feed
        </Link>
        {hidden && (
          <span className="rounded-[4px] border border-[#222222] bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#d4a359]">
            Hidden from public feeds
          </span>
        )}
      </div>

      {hidden && (
        <div className="mt-6 flex items-start gap-3 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3.5">
          <EyeOff className="mt-0.5 size-4 shrink-0 text-[#a1a1a1]" />
          <p className="text-[13px] leading-relaxed text-[#a1a1a1]">
            This idea is hidden from public feeds while moderation reviews it.
            {isOwner ? " Only you and moderators can see this page." : ""}
          </p>
        </div>
      )}

      <header className="mt-8 border-b border-[#181818] pb-8">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[#737373]">
          <span className="font-medium text-[#a1a1a1]">{idea.category}</span>
          <span aria-hidden="true">·</span>
          <time dateTime={new Date(idea._creationTime).toISOString()}>
            {formatDate(idea._creationTime)}
          </time>
        </div>

        <h1 className="mt-4 max-w-4xl text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
          {idea.title}
        </h1>

        <p className="mt-4 max-w-[68ch] text-[17px] leading-[1.6] text-[#a1a1a1] sm:text-[19px]">
          {idea.shortDescription}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link
            to={`/profile/${data.author.username}`}
            className="flex items-center gap-2.5 transition-opacity hover:opacity-80"
          >
            <UserAvatar
              name={data.author.displayName}
              image={data.author.avatarUrl}
              size="sm"
            />
            <span className="text-[13px]">
              <span className="font-medium text-white">
                {data.author.displayName}
              </span>
              <span className="ml-1.5 text-[#737373]">
                @{data.author.username}
              </span>
            </span>
          </Link>

          {idea.websiteUrl && (
            <a
              href={idea.websiteUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-1.5 text-[13px] text-[#a1a1a1] underline decoration-[#383838] underline-offset-4 transition-colors hover:text-white hover:decoration-white"
            >
              {idea.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              <ArrowUpRight className="size-3.5" />
            </a>
          )}
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
        <aside className="order-first min-w-0 lg:order-none lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-6">
            <div className="flex items-center justify-between border-b border-[#181818] pb-3.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Community verdict
              </p>
              <span className="font-mono text-[11px] tabular-nums text-[#737373]">
                {formatCount(total)} {total === 1 ? "vote" : "votes"}
              </span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3 font-mono tabular-nums">
              <div>
                <span className="text-[11px] font-medium text-[#4caf78]">W</span>
                <p className="mt-1 text-[38px] font-semibold leading-none tracking-[-0.03em] text-[#4caf78]">
                  {total === 0 ? "—" : `${split.w}%`}
                </p>
                <span className="mt-1.5 block font-sans text-[11px] text-[#737373]">
                  Build it
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] font-medium text-[#e36d6d]">L</span>
                <p className="mt-1 text-[38px] font-semibold leading-none tracking-[-0.03em] text-[#e36d6d]">
                  {total === 0 ? "—" : `${split.l}%`}
                </p>
                <span className="mt-1.5 block font-sans text-[11px] text-[#737373]">
                  Leave it
                </span>
              </div>
            </div>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              size="lg"
              showLabels={false}
              className="mt-4"
            />

            <p className="mt-3 text-[12.5px] text-[#a1a1a1]">
              {total === 0
                ? "No votes yet. Cast the first verdict."
                : verdictLabel(idea.wVotes, idea.lVotes)}
            </p>

            <div className="mt-5 border-t border-[#181818] pt-5">
              <VoteButtons
                ideaId={idea._id}
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                layout="stack"
              />
              <p className="mt-3 text-[11.5px] leading-relaxed text-[#737373]">
                One active vote per person. Click again to clear or switch.
              </p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3">
            <button
              type="button"
              onClick={share}
              className="inline-flex items-center gap-1.5 text-[12px] text-[#a1a1a1] transition-colors hover:text-white"
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              Copy link
            </button>
            <a
              href={xIntent}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[12px] text-[#a1a1a1] transition-colors hover:text-white"
            >
              <Share2 className="size-3.5" aria-hidden="true" />
              Share
            </a>
            {!isOwner && user && (
              <ReportDialog targetType="idea" targetId={idea._id} />
            )}
          </div>

          <div className="mt-4 rounded-[8px] border border-[#222222] bg-[#080808] p-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
              Author
            </p>
            <div className="mt-3 flex items-center gap-3">
              <UserAvatar
                name={data.author.displayName}
                image={data.author.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[14px] font-medium text-white hover:underline"
                >
                  {data.author.displayName}
                </Link>
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[12px] text-[#737373] hover:text-white"
                >
                  @{data.author.username}
                </Link>
              </div>
            </div>

            {authorProfile?.profile.bio && (
              <p className="mt-3 text-[13px] leading-relaxed text-[#a1a1a1]">
                {authorProfile.profile.bio}
              </p>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-[#181818] pt-3 text-[12px] text-[#737373]">
              <span>
                {authorProfile
                  ? `${formatCount(authorProfile.stats.ideas)} ${authorProfile.stats.ideas === 1 ? "idea" : "ideas"} pitched`
                  : "Pitched this idea"}
              </span>
              <Link
                to={`/profile/${data.author.username}`}
                className="inline-flex items-center gap-1 text-[#a1a1a1] transition-colors hover:text-white"
              >
                Profile
                <ArrowUpRight className="size-3" />
              </Link>
            </div>
          </div>

          {data.viewerIsAdmin && (
            <Link
              to="/admin"
              className="mt-3 flex items-center gap-2 rounded-[8px] border border-[#222222] bg-[#080808] px-4 py-3 text-[12.5px] text-[#a1a1a1] transition-colors hover:border-[#383838] hover:text-white"
            >
              <ShieldAlert className="size-4" />
              Moderate in Admin Panel
            </Link>
          )}
        </aside>

        <div className="order-2 min-w-0 lg:order-none lg:col-start-1 lg:row-start-1">
          <section aria-labelledby="pitch-heading">
            <h2
              id="pitch-heading"
              className="border-b border-[#181818] pb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]"
            >
              The pitch
            </h2>

            <div className="idea-prose mt-6 max-w-[68ch] text-[16px] leading-[1.75]">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </section>

          {isOwner && !hidden && (
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[#181818] pt-5">
              <Button asChild variant="outline" size="sm">
                <Link to="/dashboard">
                  <PenLine className="size-3.5" />
                  Manage in your ledger
                </Link>
              </Button>
              <span className="text-[12px] text-[#737373]">
                Your idea. You can edit it from your dashboard.
              </span>
            </div>
          )}

          <div className="mt-14 border-t border-[#181818] pt-10">
            <Comments ideaId={idea._id} />
          </div>
        </div>
      </div>

      {relatedIdeas.length > 0 && (
        <section className="mt-16 border-t border-[#181818] pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-white sm:text-[26px]">
              More in {idea.category}
            </h2>
            <Link
              to="/trending"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
            >
              All ideas
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {relatedIdeas.map((entry) => {
              const entrySplit = splitPercentages(entry.wVotes, entry.lVotes);
              return (
                <article
                  key={entry._id}
                  className="group relative rounded-[8px] border border-[#222222] bg-[#080808] p-5 transition-colors hover:border-[#383838]"
                >
                  <div className="flex items-center justify-between text-[11px] text-[#737373]">
                    <span>{entry.category}</span>
                    <time
                      dateTime={new Date(entry._creationTime).toISOString()}
                    >
                      {relativeTime(entry._creationTime)}
                    </time>
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug text-white">
                    <Link
                      to={`/idea/${entry.slug}`}
                      className="outline-none after:absolute after:inset-0 after:content-['']"
                    >
                      {entry.title}
                    </Link>
                  </h3>
                  <div className="mt-4">
                    <div className="flex items-center justify-between font-mono text-[12px] font-semibold tabular-nums">
                      <span
                        className={cn(
                          entrySplit.total > 0
                            ? "text-[#4caf78]"
                            : "text-[#737373]",
                        )}
                      >
                        W {entrySplit.total > 0 ? `${entrySplit.w}%` : "—"}
                      </span>
                      <span
                        className={cn(
                          entrySplit.total > 0
                            ? "text-[#e36d6d]"
                            : "text-[#737373]",
                        )}
                      >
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
