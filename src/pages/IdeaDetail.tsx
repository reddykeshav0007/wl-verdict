import { Comments } from "@/components/comments/Comments";
import { VerdictBar } from "@/components/idea/VerdictBar";
import { VoteButtons } from "@/components/idea/VoteButtons";
import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { useAuth } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/errors";
import {
  formatCount,
  formatDate,
  splitPercentages,
  verdictLabel,
} from "@/lib/format";
import { SITE_URL, usePageMeta } from "@/lib/seo";
import { useQuery } from "convex/react";
import {
  ArrowLeft,
  ArrowUpRight,
  EyeOff,
  Link2,
  Loader2,
  PenLine,
  ShieldAlert,
  Twitter,
} from "lucide-react";
import { useEffect } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

export default function IdeaDetail() {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const data = useQuery(api.ideas.getBySlug, { slug });

  const idea = data?.idea;
  const total = idea ? idea.wVotes + idea.lVotes : 0;
  const split = splitPercentages(idea?.wVotes ?? 0, idea?.lVotes ?? 0);

  usePageMeta({
    title: idea ? `${idea.title} — W/L` : "Idea — W/L",
    description: idea?.shortDescription ?? "A startup idea on W/L.",
    path: `/idea/${slug}`,
    type: "article",
  });

  const authorProfile = useQuery(
    api.profiles.byUsername,
    data ? { username: data.author.username } : "skip",
  );

  const ideaId = data?.idea._id;
  useEffect(() => {
    if (ideaId && window.location.hash === "#discussion") {
      document.getElementById("discussion")?.scrollIntoView({ block: "start" });
    }
  }, [ideaId]);

  if (data === undefined) {
    return (
      <div className="mx-auto flex min-h-[60vh] w-full max-w-6xl items-center justify-center px-5">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (data === null || !idea) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          404
        </p>
        <h1 className="mt-4 max-w-xl font-display text-[clamp(2.5rem,6vw,4rem)] leading-[0.98] tracking-[-0.02em]">
          This idea doesn&apos;t exist — or it&apos;s been taken down.
        </h1>
        <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
          Ideas hidden by moderation are only visible to their author. The rest of
          the feed is still worth a look.
        </p>
        <Button asChild className="mt-8 h-10 gap-1.5 shadow-none">
          <Link to="/">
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
    <article className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12">
      <Link
        to="/"
        className="group inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-0.5" />
        Back to the feed
      </Link>

      {hidden && (
        <div className="mt-6 flex items-start gap-3 border border-border bg-secondary/60 px-4 py-3">
          <EyeOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">
            This idea is hidden from public feeds while moderation reviews it.
            {isOwner ? " Only you and moderators can see this page." : ""}
          </p>
        </div>
      )}

      <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>{idea.category}</span>
            <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
            <time
              dateTime={new Date(idea._creationTime).toISOString()}
              className="normal-case tracking-normal"
            >
              {formatDate(idea._creationTime)}
            </time>
            <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
            <Link
              to={`/profile/${data.author.username}`}
              className="normal-case tracking-normal transition-colors hover:text-foreground"
            >
              @{data.author.username}
            </Link>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.4rem,5.5vw,4rem)] leading-[1.02] tracking-[-0.02em]">
            {idea.title}
          </h1>

          <p className="mt-6 border-l-2 border-foreground/15 pl-4 text-[17px] leading-relaxed text-foreground/80 sm:text-[18px]">
            {idea.shortDescription}
          </p>

          {idea.websiteUrl && (
            <a
              href={idea.websiteUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-5 inline-flex items-center gap-1.5 border-b border-border pb-0.5 text-[12.5px] text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
            >
              {idea.websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              <ArrowUpRight className="size-3" />
            </a>
          )}

          <div className="mt-10 border-t border-border pt-8">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              The pitch
            </p>
            <div className="idea-prose mt-4 max-w-[62ch] whitespace-pre-line text-[15.5px] text-foreground/90">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </div>

          {isOwner && !hidden && (
            <div className="mt-8 flex items-center gap-3 border-t border-border pt-5">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 border-border shadow-none"
              >
                <Link to="/dashboard">
                  <PenLine className="size-3.5" />
                  Edit this idea
                </Link>
              </Button>
              <span className="text-[11.5px] text-muted-foreground">
                Your idea. You can still vote on it.
              </span>
            </div>
          )}

          <div className="mt-14 border-t border-border pt-10">
            <Comments ideaId={idea._id} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="border border-border bg-card p-5 sm:p-6">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Community verdict
            </p>

            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="font-display text-[46px] leading-none tabular-nums text-win">
                  {total === 0 ? "—" : split.w}
                  <span className="ml-0.5 align-top font-sans text-[17px] font-medium">
                    {total === 0 ? "" : "%"}
                  </span>
                </p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-win">
                  Win
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-[46px] leading-none tabular-nums text-lose">
                  {total === 0 ? "—" : split.l}
                  <span className="ml-0.5 align-top font-sans text-[17px] font-medium">
                    {total === 0 ? "" : "%"}
                  </span>
                </p>
                <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-lose">
                  Lose
                </p>
              </div>
            </div>

            <p className="mt-3 text-[12.5px] text-muted-foreground">
              {total === 0
                ? "No votes yet. Cast the first verdict."
                : `${verdictLabel(idea.wVotes, idea.lVotes)} · ${formatCount(total)} ${total === 1 ? "vote" : "votes"}`}
            </p>

            <VerdictBar
              wVotes={idea.wVotes}
              lVotes={idea.lVotes}
              size="lg"
              showLabels={false}
              className="mt-4"
            />

            <div className="mt-5">
              <VoteButtons
                ideaId={idea._id}
                wVotes={idea.wVotes}
                lVotes={idea.lVotes}
                layout="stack"
              />
            </div>

            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              One verdict per person. Change it anytime.
            </p>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
              <button
                type="button"
                onClick={share}
                className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <Link2 className="size-3.5" aria-hidden="true" />
                Copy link
              </button>
              <a
                href={xIntent}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <Twitter className="size-3.5" aria-hidden="true" />
                Share on X
              </a>
              {!isOwner && user && (
                <ReportDialog targetType="idea" targetId={idea._id} />
              )}
            </div>
          </div>

          <div className="mt-4 border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <UserAvatar
                name={data.author.displayName}
                image={data.author.avatarUrl}
                size="md"
              />
              <div className="min-w-0">
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[13.5px] font-medium transition-colors hover:text-foreground/70"
                >
                  {data.author.displayName}
                </Link>
                <Link
                  to={`/profile/${data.author.username}`}
                  className="block truncate text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  @{data.author.username}
                </Link>
              </div>
            </div>

            {authorProfile?.profile.bio && (
              <p className="mt-4 text-[12.5px] leading-relaxed text-muted-foreground">
                {authorProfile.profile.bio}
              </p>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
              <span>
                {authorProfile
                  ? `${formatCount(authorProfile.stats.ideas)} ${authorProfile.stats.ideas === 1 ? "idea" : "ideas"}`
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
              className="mt-4 flex items-center gap-2 border border-border bg-card px-4 py-3 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              <ShieldAlert className="size-3.5" />
              Moderate in the admin panel
            </Link>
          )}
        </aside>
      </div>
    </article>
  );
}
