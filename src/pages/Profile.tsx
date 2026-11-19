import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { formatCount, formatDate, splitPercentages } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { ArrowUpRight, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

type ProfilePageData = {
  profile: {
    clerkUserId: string;
    username: string;
    displayName: string;
    bio?: string;
    avatarUrl?: string;
    _creationTime: number;
  };
  stats: {
    ideas: number;
    votesReceived: number;
    wVotes: number;
    lVotes: number;
    votesCast: number;
  };
  isOwner: boolean;
  ideas: Array<Omit<IdeaListItem, "author"> & { status: "published" | "hidden" }>;
};

function ProfileSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[1000px] px-5 py-12 sm:px-8"
      aria-hidden="true"
    >
      <div className="h-2 w-32 animate-pulse bg-muted" />
      <div className="mt-8 flex items-start gap-5">
        <div className="size-16 animate-pulse rounded-full bg-muted" />
        <div className="flex-1">
          <div className="h-10 w-2/3 animate-pulse bg-muted" />
          <div className="mt-3 h-3 w-40 animate-pulse bg-muted/70" />
        </div>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="bg-background p-5">
            <div className="h-2 w-20 animate-pulse bg-muted" />
            <div className="mt-3 h-8 w-16 animate-pulse bg-muted" />
          </div>
        ))}
      </div>
      <div className="mt-14 space-y-0">
        {[0, 1].map((row) => (
          <div key={row} className="border-t border-border py-7">
            <div className="h-2 w-24 animate-pulse bg-muted" />
            <div className="mt-4 h-5 w-3/4 animate-pulse bg-muted" />
            <div className="mt-2 h-3 w-full animate-pulse bg-muted/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Profile() {
  const { username = "" } = useParams();
  const { isAuthenticated, getToken } = useAuth();
  const [loaded, setLoaded] = useState<{
    username: string;
    data: ProfilePageData | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const res = await apiJson<ProfilePageData>(
          `/api/profiles/${encodeURIComponent(username)}`,
          isAuthenticated ? { getToken } : undefined,
        );
        if (active) setLoaded({ username, data: res });
      } catch {
        if (active) setLoaded({ username, data: null });
      }
    };
    void fetchProfile();
    const onChange = () => {
      void fetchProfile();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [username, isAuthenticated, getToken]);

  const data = loaded?.username === username ? loaded.data : undefined;

  usePageMeta({
    title: data
      ? `${data.profile.displayName} (@${data.profile.username}) — W/L`
      : "Profile — W/L",
    description: data?.profile.bio
      ? data.profile.bio
      : data
        ? `Startup ideas pitched by @${data.profile.username} on W/L.`
        : "A W/L member profile.",
    path: `/profile/${username}`,
  });

  if (data === undefined) return <ProfileSkeleton />;

  if (data === null) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-5 py-20 sm:px-8">
        <p
          className="font-serif text-[88px] italic leading-none text-border"
          aria-hidden="true"
        >
          404
        </p>
        <p className="eyebrow mt-6 text-foreground/55">No such member</p>
        <h1 className="mt-3 max-w-xl font-display text-[clamp(2.4rem,6vw,3.9rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
          No one goes by @{username}.
        </h1>
        <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
          Profiles are created the first time someone signs in. This one
          isn&apos;t here yet.
        </p>
        <Button asChild className="mt-8 h-10 gap-1.5">
          <Link to="/trending">
            Back to the ledger
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
      </div>
    );
  }

  const { profile, stats, isOwner } = data;
  const ideas = data.ideas.filter((idea) => idea.status === "published");
  const split = splitPercentages(stats.wVotes, stats.lVotes);

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 py-9 sm:px-8 sm:py-12">
      <div className="flex items-center justify-between border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-foreground">
            The ledger
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Profile</span>
        </div>
        <span>Member record</span>
      </div>

      <header className="mt-9 grid gap-8 border-b border-border pb-9 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
        <div>
          <div className="flex items-center gap-4">
            <UserAvatar
              name={profile.displayName}
              image={profile.avatarUrl}
              size="lg"
            />
            <div>
              <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Member since {formatDate(profile._creationTime)}
              </p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,4.4rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
            {profile.displayName}
          </h1>

          {profile.bio ? (
            <p className="mt-4 max-w-xl border-l-2 border-foreground/15 pl-4 text-[14px] leading-[1.75] text-foreground/80">
              {profile.bio}
            </p>
          ) : (
            <p className="mt-4 max-w-xl font-serif text-[17px] italic leading-relaxed text-muted-foreground">
              Has not written a byline yet.
            </p>
          )}
        </div>

        {isOwner ? (
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Button asChild size="sm" className="h-9 gap-1.5 px-3.5">
              <Link to="/submit">
                <PenLine className="size-3.5" />
                Pitch an idea
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9">
              <Link to="/dashboard#profile">Edit profile</Link>
            </Button>
          </div>
        ) : isAuthenticated ? (
          <div className="flex items-center lg:justify-end">
            <ReportDialog
              targetType="user"
              targetId={profile.clerkUserId}
              label="Report account"
            />
          </div>
        ) : null}
      </header>

      <div className="grid grid-cols-2 border-b border-border sm:grid-cols-4">
        {[
          { label: "Ideas", value: formatCount(stats.ideas) },
          { label: "Votes received", value: formatCount(stats.votesReceived) },
          {
            label: "Record",
            value: stats.votesReceived === 0 ? "—" : `${split.w} / ${split.l}`,
            capture: stats.votesReceived === 0 ? "No verdict yet" : "% W / % L",
            tone: true,
          },
          { label: "Verdicts cast", value: formatCount(stats.votesCast) },
        ].map((item, index) => (
          <div
            key={item.label}
            className={cn(
              "px-4 py-5 sm:px-5",
              index > 0 && "border-l border-border",
              index >= 2 && "border-t border-border sm:border-t-0",
            )}
          >
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              {item.label}
            </p>
            <p
              className={cn(
                "mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.045em] tabular-nums",
                item.tone && "text-[24px] sm:text-[28px]",
              )}
            >
              {item.value}
            </p>
            {item.capture && (
              <p className="mt-1 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                {item.capture}
              </p>
            )}
          </div>
        ))}
      </div>

      <section className="mt-12" aria-labelledby="profile-ideas-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3">
          <div>
            <p className="eyebrow">The work</p>
            <h2
              id="profile-ideas-heading"
              className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.05em] sm:text-[32px]"
            >
              Pitched ideas
            </h2>
          </div>
          <span className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground tabular-nums">
            {formatCount(ideas.length)}{" "}
            {ideas.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div>
          {ideas.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p
                className="font-serif text-[42px] italic leading-none text-border"
                aria-hidden="true"
              >
                0
              </p>
              <p className="mt-4 font-display text-[24px] font-semibold tracking-[-0.04em]">
                No published ideas yet.
              </p>
              <p className="mx-auto mt-2 max-w-xs text-[12.5px] leading-relaxed text-muted-foreground">
                {isOwner
                  ? "Your ideas will appear here the moment you pitch one."
                  : `@${profile.username} hasn't put an idea up for a verdict yet.`}
              </p>
              {isOwner && (
                <Button asChild size="sm" className="mt-5 h-9 gap-1.5 px-4">
                  <Link to="/submit">
                    Pitch your first idea
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </Button>
              )}
            </div>
          ) : (
            <ul className="border-b border-border">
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
