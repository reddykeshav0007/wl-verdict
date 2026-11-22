import { IdeaCard, type IdeaListItem } from "@/components/idea/IdeaCard";
import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, LEDGER_CHANGED_EVENT } from "@/lib/api";
import { formatCount, formatDate, splitPercentages } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { ArrowUpRight } from "lucide-react";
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
      className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8"
      aria-hidden="true"
    >
      <div className="h-4 w-32 rounded bg-[#141414]" />
      <div className="mt-8 flex items-start gap-5">
        <div className="size-16 rounded-full bg-[#141414]" />
        <div className="flex-1">
          <div className="h-8 w-1/2 rounded bg-[#141414]" />
          <div className="mt-3 h-4 w-40 rounded bg-[#111111]" />
        </div>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="rounded-[8px] border border-[#222222] bg-[#080808] p-5"
          >
            <div className="h-3 w-20 rounded bg-[#141414]" />
            <div className="mt-3 h-7 w-14 rounded bg-[#141414]" />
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
      <div className="mx-auto w-full max-w-[1200px] px-5 py-20 sm:px-8">
        <p className="font-mono text-[13px] text-[#737373]">404</p>
        <h1 className="mt-3 max-w-xl text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
          No member goes by @{username}.
        </h1>
        <p className="mt-3 max-w-md text-[15px] text-[#a1a1a1]">
          Profiles are created the first time someone signs in.
        </p>
        <Button asChild className="mt-7">
          <Link to="/trending">
            Back to feed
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
    <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex items-center gap-2 text-[12px] text-[#737373]">
        <Link to="/" className="transition-colors hover:text-white">
          W/L
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#a1a1a1]">@{profile.username}</span>
      </div>

      <header className="mt-7 flex flex-col justify-between gap-6 border-b border-[#181818] pb-8 lg:flex-row lg:items-start">
        <div className="flex items-start gap-5">
          <UserAvatar
            name={profile.displayName}
            image={profile.avatarUrl}
            size="lg"
          />
          <div>
            <h1 className="text-[clamp(1.75rem,4vw,2.75rem)] font-bold leading-[1.1] tracking-[-0.03em] text-white">
              {profile.displayName}
            </h1>
            <p className="mt-1 text-[14px] text-[#737373]">
              @{profile.username} · Joined {formatDate(profile._creationTime)}
            </p>
            {profile.bio && (
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#a1a1a1]">
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {isOwner ? (
          <div className="flex flex-wrap gap-2.5">
            <Button asChild size="sm">
              <Link to="/submit">Pitch an idea</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/dashboard#profile">Edit profile</Link>
            </Button>
          </div>
        ) : isAuthenticated ? (
          <div className="flex items-center">
            <ReportDialog
              targetType="user"
              targetId={profile.clerkUserId}
              label="Report account"
            />
          </div>
        ) : null}
      </header>

      <div className="mt-6 grid grid-cols-2 divide-y divide-[#181818] rounded-[8px] border border-[#222222] bg-[#080808] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {[
          { label: "Ideas", value: formatCount(stats.ideas) },
          { label: "Votes received", value: formatCount(stats.votesReceived) },
          {
            label: "W / L split",
            value:
              stats.votesReceived === 0 ? "—" : `${split.w}% / ${split.l}%`,
          },
          { label: "Verdicts cast", value: formatCount(stats.votesCast) },
        ].map((item) => (
          <div key={item.label} className="p-5">
            <p className="text-[12px] text-[#737373]">{item.label}</p>
            <p className="mt-2 font-mono text-[24px] font-semibold leading-none tracking-[-0.02em] text-white tabular-nums">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-12" aria-labelledby="profile-ideas-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#181818] pb-3.5">
          <h2
            id="profile-ideas-heading"
            className="text-[22px] font-semibold tracking-[-0.025em] text-white"
          >
            Pitched ideas
          </h2>
          <span className="font-mono text-[12px] tabular-nums text-[#737373]">
            {formatCount(ideas.length)}{" "}
            {ideas.length === 1 ? "idea" : "ideas"}
          </span>
        </div>

        <div className="mt-5">
          {ideas.length === 0 ? (
            <div className="rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-14 text-center">
              <p className="text-[18px] font-semibold text-white">
                No published ideas yet.
              </p>
              <p className="mx-auto mt-2 max-w-xs text-[14px] text-[#737373]">
                {isOwner
                  ? "Your ideas will appear here the moment you pitch one."
                  : `@${profile.username} has not pitched an idea yet.`}
              </p>
              {isOwner && (
                <Button asChild size="sm" className="mt-5">
                  <Link to="/submit">Pitch your first idea</Link>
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
