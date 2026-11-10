import { IdeaCard } from "@/components/idea/IdeaCard";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import { formatCount, formatDate, splitPercentages } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { useQuery } from "convex/react";
import { ArrowUpRight, Loader2, PenLine } from "lucide-react";
import { Link, useParams } from "react-router";

export default function Profile() {
  const { username = "" } = useParams();
  const data = useQuery(
    api.profiles.byUsername,
    username ? { username } : "skip",
  );

  usePageMeta({
    title: data ? `${data.profile.displayName} (@${data.profile.username}) — W/L` : "Profile — W/L",
    description: data?.profile.bio
      ? data.profile.bio
      : data
        ? `Startup ideas pitched by @${data.profile.username} on W/L.`
        : "A W/L member profile.",
    path: `/profile/${username}`,
  });

  if (data === undefined) {
    return (
      <div className="mx-auto flex min-h-[55vh] w-full max-w-6xl items-center justify-center px-5">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (data === null) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          404
        </p>
        <h1 className="mt-4 max-w-xl font-display text-[clamp(2.5rem,6vw,4rem)] leading-[0.98] tracking-[-0.02em]">
          No one goes by @{username}.
        </h1>
        <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted-foreground">
          Profiles are created the first time someone signs in. This one isn&apos;t
          here yet.
        </p>
        <Button asChild className="mt-8 h-10 shadow-none">
          <Link to="/">Back to the feed</Link>
        </Button>
      </div>
    );
  }

  const { profile, stats, isOwner } = data;
  const ideas = data.ideas.filter((idea) => idea.status === "published");
  const split = splitPercentages(stats.wVotes, stats.lVotes);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-5">
          <UserAvatar
            name={profile.displayName}
            image={profile.avatarUrl}
            size="lg"
          />
          <div className="min-w-0">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Member since {formatDate(profile._creationTime)}
            </p>
            <h1 className="mt-2 font-display text-[clamp(2.2rem,4.5vw,3.4rem)] leading-[1] tracking-[-0.02em]">
              {profile.displayName}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              @{profile.username}
            </p>
            {profile.bio && (
              <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-foreground/85">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {isOwner && (
          <div className="flex gap-2">
            <Button asChild size="sm" className="h-9 gap-1.5 px-3.5 shadow-none">
              <Link to="/submit">
                <PenLine className="size-3.5" />
                Pitch an idea
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-9 border-border shadow-none"
            >
              <Link to="/dashboard#profile">Edit profile</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="mt-10 grid grid-cols-2 border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-border">
        <div className="px-5 py-4 sm:px-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Ideas
          </p>
          <p className="mt-2 font-display text-[28px] leading-none tabular-nums">
            {formatCount(stats.ideas)}
          </p>
        </div>
        <div className="border-l border-border px-5 py-4 sm:border-l-0 sm:px-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Votes received
          </p>
          <p className="mt-2 font-display text-[28px] leading-none tabular-nums">
            {formatCount(stats.votesReceived)}
          </p>
        </div>
        <div className="border-t border-border px-5 py-4 sm:border-t-0 sm:px-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Record
          </p>
          <p className="mt-2 font-display text-[28px] leading-none tabular-nums">
            {stats.votesReceived === 0 ? (
              "—"
            ) : (
              <>
                <span className="text-win">{split.w}</span>
                <span className="mx-1.5 text-[14px] text-muted-foreground">
                  /
                </span>
                <span className="text-lose">{split.l}</span>
              </>
            )}
          </p>
          <p className="mt-1.5 text-[10.5px] text-muted-foreground">
            {stats.votesReceived === 0 ? "No verdict yet" : "% W / % L"}
          </p>
        </div>
        <div className="border-l border-t border-border px-5 py-4 sm:border-l-0 sm:border-t-0 sm:px-6">
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            Verdicts cast
          </p>
          <p className="mt-2 font-display text-[28px] leading-none tabular-nums">
            {formatCount(stats.votesCast)}
          </p>
        </div>
      </div>

      <section className="mt-14" aria-labelledby="profile-ideas-heading">
        <div className="flex items-baseline justify-between">
          <h2
            id="profile-ideas-heading"
            className="font-display text-[28px] leading-none tracking-[-0.01em]"
          >
            Pitched ideas
          </h2>
          <span className="text-[11px] tabular-nums text-muted-foreground">
            {formatCount(ideas.length)}
          </span>
        </div>

        <div className="mt-5">
          {ideas.length === 0 ? (
            <div className="border border-dashed border-border bg-card/40 px-6 py-12 text-center">
              <p className="font-display text-[24px] leading-tight">
                No published ideas yet.
              </p>
              <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                {isOwner
                  ? "Your ideas will appear here the moment you pitch one."
                  : `@${profile.username} hasn't put an idea up for a verdict yet.`}
              </p>
              {isOwner && (
                <Button asChild size="sm" className="mt-5 h-9 gap-1.5 px-4 shadow-none">
                  <Link to="/submit">
                    Pitch your first idea
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="space-y-3">
              {ideas.map((idea) => (
                <li key={idea._id}>
                  <IdeaCard
                    idea={{
                      ...idea,
                      author: {
                        username: profile.username,
                        displayName: profile.displayName,
                        avatarUrl: profile.avatarUrl,
                      },
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
