import { EditIdeaDialog } from "@/components/idea/EditIdeaDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useMyVotes } from "@/hooks/use-my-votes";
import { useProfile } from "@/hooks/use-profile";
import { apiJson, LEDGER_CHANGED_EVENT, notifyLedgerChanged } from "@/lib/api";
import type { Category } from "@/lib/categories";
import {
  formatCount,
  formatDate,
  relativeTime,
  splitPercentages,
} from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  EyeOff,
  Loader2,
  MessageSquare,
  PenLine,
  ShieldAlert,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

type DashboardProfile = {
  username: string;
  displayName: string;
  bio?: string;
  avatarUrl?: string;
  _creationTime: number;
  updatedAt: number;
};

type DashboardIdea = {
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
  commentCount: number;
};

function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="p-5 sm:p-6">
      <p className="text-[12px] text-[#737373]">{label}</p>
      <p className="mt-2 font-mono text-[26px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
        {value}
      </p>
      {hint && (
        <p className="mt-2 text-[12px] text-[#737373] tabular-nums">{hint}</p>
      )}
    </div>
  );
}

function ProfileForm({ profile }: { profile: DashboardProfile }) {
  const { getToken, refreshSession } = useAuth();
  const [username, setUsername] = useState(profile.username);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl ?? "");
  const [pending, setPending] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await apiJson("/api/profile", {
        method: "PATCH",
        getToken,
        body: {
          username: username.trim().toLowerCase(),
          displayName: displayName.trim(),
          bio: bio.trim(),
          avatarUrl: avatarUrl.trim(),
        },
      });
      notifyLedgerChanged();
      await refreshSession();
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save profile.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-5 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="username"
            className="text-[12.5px] font-medium text-[#a1a1a1]"
          >
            Username
          </label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            autoComplete="username"
            className="mt-2 h-10"
          />
          <p className="mt-1.5 text-[11.5px] text-[#737373]">
            Lowercase letters, numbers, underscores.
          </p>
        </div>
        <div>
          <label
            htmlFor="displayName"
            className="text-[12.5px] font-medium text-[#a1a1a1]"
          >
            Display name
          </label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            className="mt-2 h-10"
          />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label
            htmlFor="bio"
            className="text-[12.5px] font-medium text-[#a1a1a1]"
          >
            Bio
          </label>
          <span className="font-mono text-[11.5px] tabular-nums text-[#737373]">
            {bio.length}/200
          </span>
        </div>
        <Textarea
          id="bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={200}
          rows={3}
          placeholder="What are you building, judging or looking for?"
          className="mt-2 min-h-20 resize-none leading-relaxed"
        />
      </div>

      <div>
        <label
          htmlFor="avatarUrl"
          className="text-[12.5px] font-medium text-[#a1a1a1]"
        >
          Profile picture URL{" "}
          <span className="font-normal text-[#737373]">(optional)</span>
        </label>
        <Input
          id="avatarUrl"
          value={avatarUrl}
          onChange={(event) => setAvatarUrl(event.target.value)}
          placeholder="https://"
          inputMode="url"
          className="mt-2 h-10"
        />
        <p className="mt-1.5 text-[11.5px] text-[#737373]">
          An https link to an image. Initials are used when empty.
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-[#181818] pt-4">
        <Link
          to={`/profile/${profile.username}`}
          className="inline-flex items-center gap-1 text-[13px] text-[#a1a1a1] transition-colors hover:text-white"
        >
          View public profile
          <ArrowUpRight className="size-3.5" />
        </Link>
        <Button type="submit" size="sm" className="gap-1.5" disabled={pending}>
          {pending && <Loader2 className="size-3.5 animate-spin" />}
          Save profile
        </Button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  usePageMeta({
    title: "Your ledger — W/L",
    description: "Track your pitched ideas, verdicts and public profile.",
    path: "/dashboard",
  });

  const { user, isAuthenticated, getToken } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile() as {
    profile: DashboardProfile | null;
    isLoading: boolean;
  };
  const { votes, recentVotes } = useMyVotes();
  const [loadedIdeas, setLoadedIdeas] = useState<DashboardIdea[] | undefined>(
    undefined,
  );
  const [activeTab, setActiveTab] = useState<"entries" | "activity">("entries");

  const canFetchIdeas = isAuthenticated && user?.status !== "suspended";

  useEffect(() => {
    if (!canFetchIdeas) return;
    let active = true;
    const fetchMyIdeas = async () => {
      try {
        const rows = await apiJson<DashboardIdea[]>("/api/ideas/mine", {
          getToken,
        });
        if (active) setLoadedIdeas(rows);
      } catch {
        if (active) setLoadedIdeas([]);
      }
    };
    void fetchMyIdeas();
    const onChange = () => {
      void fetchMyIdeas();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [canFetchIdeas, getToken]);

  const ideas = canFetchIdeas ? loadedIdeas : [];

  useEffect(() => {
    if (profile && window.location.hash === "#profile") {
      document.getElementById("profile")?.scrollIntoView({ block: "start" });
    }
  }, [profile]);

  const published = (ideas ?? []).filter((idea) => idea.status === "published");
  const wVotes = (ideas ?? []).reduce((sum, idea) => sum + idea.wVotes, 0);
  const lVotes = (ideas ?? []).reduce((sum, idea) => sum + idea.lVotes, 0);
  const received = wVotes + lVotes;
  const split = splitPercentages(wVotes, lVotes);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#737373]">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-white">
            W/L
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#a1a1a1]">Dashboard</span>
        </div>
        <span>Private workspace</span>
      </div>

      {user?.status === "suspended" && (
        <div className="mt-6 flex items-start gap-3 rounded-[8px] border border-[#e36d6d]/35 bg-[#261515]/70 px-4 py-3.5 text-[13px] text-white">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-[#e36d6d]" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-[#a1a1a1]">
              {user.suspendedReason ||
                "Your account has been suspended by moderation and cannot submit ideas, vote, or comment."}
            </p>
          </div>
        </div>
      )}

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6 border-b border-[#181818] pb-8">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Your account
          </p>
          <h1 className="mt-2.5 text-[clamp(2rem,4.5vw,3rem)] font-bold leading-[1.08] tracking-[-0.035em] text-white">
            Your ledger
          </h1>
          <p className="mt-2.5 max-w-lg text-[15px] leading-[1.6] text-[#a1a1a1]">
            Everything you&apos;ve pitched for judgment, plus the verdicts the
            internet handed back.
          </p>
        </div>
        <Button asChild size="lg" className="gap-2">
          <Link to="/submit">
            <PenLine className="size-4" />
            Pitch an idea
          </Link>
        </Button>
      </header>

      <div className="mt-6 grid grid-cols-2 divide-y divide-[#181818] rounded-[8px] border border-[#222222] bg-[#080808] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <Stat
          label="Published"
          value={ideas === undefined ? "—" : String(published.length)}
          hint={
            (ideas?.length ?? 0) > published.length
              ? `${(ideas?.length ?? 0) - published.length} hidden`
              : `${ideas?.length ?? 0} total`
          }
        />
        <Stat
          label="Votes received"
          value={ideas === undefined ? "—" : formatCount(received)}
          hint={received > 0 ? `${split.w}% W · ${split.l}% L` : "No verdict yet"}
        />
        <Stat
          label="Verdicts cast"
          value={votes ? formatCount(Object.keys(votes).length) : "—"}
          hint="W and L votes"
        />
        <Stat
          label="Member since"
          value={
            profile
              ? new Date(profile._creationTime).toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })
              : "—"
          }
          hint={profile ? `@${profile.username}` : undefined}
        />
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <section aria-labelledby="your-ideas-heading">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#181818] pb-3.5">
            <div>
              <h2
                id="your-ideas-heading"
                className="text-[22px] font-semibold tracking-[-0.025em] text-white"
              >
                {activeTab === "entries" ? "Your entries" : "My Activity"}
              </h2>
            </div>

            <div className="flex items-center gap-2" role="tablist">
              {[
                {
                  id: "entries" as const,
                  label: "Your entries",
                  count: ideas?.length ?? 0,
                },
                {
                  id: "activity" as const,
                  label: "My Activity",
                  count: recentVotes.length + (ideas?.length ?? 0),
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                    activeTab === t.id
                      ? "border-white bg-white text-black"
                      : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                  )}
                >
                  <span>{t.label}</span>
                  <span
                    className={cn(
                      "font-mono text-[11.5px] tabular-nums",
                      activeTab === t.id ? "text-black/70" : "text-[#737373]",
                    )}
                  >
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {activeTab === "activity" ? (
            <div className="mt-5">
              {recentVotes.length === 0 && (ideas?.length ?? 0) === 0 ? (
                <div className="rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-14 text-center">
                  <p className="text-[18px] font-semibold text-white">
                    No recent activity yet.
                  </p>
                  <p className="mx-auto mt-2 max-w-xs text-[14px] text-[#737373]">
                    Votes you cast and ideas you pitch will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentVotes.length > 0 && (
                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                        Recent verdicts cast
                      </p>
                      <ul className="mt-3 divide-y divide-[#181818]">
                        {recentVotes.map((vote) => (
                          <li
                            key={`${vote.ideaId}-${vote.votedAt}`}
                            className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/idea/${vote.ideaSlug}`}
                                className="block truncate text-[14px] font-medium text-white hover:underline"
                              >
                                {vote.ideaTitle}
                              </Link>
                              <p className="mt-0.5 text-[12px] text-[#737373]">
                                {vote.ideaCategory} ·{" "}
                                {relativeTime(vote.votedAt)}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "shrink-0 rounded-[4px] border px-2 py-0.5 font-mono text-[12px] font-semibold",
                                vote.voteType === "W"
                                  ? "border-[#4caf78]/40 bg-[#102219] text-[#4caf78]"
                                  : "border-[#e36d6d]/40 bg-[#261515] text-[#e36d6d]",
                              )}
                            >
                              {vote.voteType}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(ideas ?? []).length > 0 && (
                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                        Submitted ideas
                      </p>
                      <ul className="mt-3 divide-y divide-[#181818]">
                        {(ideas ?? []).map((idea) => (
                          <li
                            key={idea._id}
                            className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-0"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/idea/${idea.slug}`}
                                className="block truncate text-[14px] font-medium text-white hover:underline"
                              >
                                {idea.title}
                              </Link>
                              <p className="mt-0.5 text-[12px] text-[#737373]">
                                {idea.category} ·{" "}
                                {relativeTime(idea._creationTime)}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-[12px] tabular-nums text-[#737373]">
                              <span className="text-[#4caf78]">
                                W {idea.wVotes}
                              </span>{" "}
                              /{" "}
                              <span className="text-[#e36d6d]">
                                L {idea.lVotes}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="mt-5">
              {ideas === undefined ? (
                <div className="space-y-3" aria-hidden="true">
                  {[0, 1].map((row) => (
                    <div
                      key={row}
                      className="rounded-[8px] border border-[#222222] bg-[#080808] p-6"
                    >
                      <div className="h-3 w-24 rounded bg-[#141414]" />
                      <div className="mt-3 h-5 w-3/4 rounded bg-[#141414]" />
                      <div className="mt-2 h-3.5 w-full rounded bg-[#111111]" />
                    </div>
                  ))}
                </div>
              ) : ideas.length === 0 ? (
                <div className="rounded-[8px] border border-[#222222] bg-[#080808] px-6 py-16 text-center">
                  <p className="text-[20px] font-semibold text-white">
                    You haven&apos;t pitched anything yet.
                  </p>
                  <p className="mx-auto mt-2 max-w-xs text-[14px] leading-relaxed text-[#a1a1a1]">
                    The fastest way to find out whether an idea is a W is to ask
                    the internet.
                  </p>
                  <Button asChild size="sm" className="mt-6 gap-1.5">
                    <Link to="/submit">
                      <PenLine className="size-3.5" />
                      Pitch your first idea
                    </Link>
                  </Button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {ideas.map((idea) => {
                    const ideaSplit = splitPercentages(
                      idea.wVotes,
                      idea.lVotes,
                    );
                    const total = idea.wVotes + idea.lVotes;
                    return (
                      <li
                        key={idea._id}
                        className="group rounded-[8px] border border-[#222222] bg-[#080808] p-5 transition-colors hover:border-[#383838]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-[#737373]">
                              <span className="font-medium text-[#a1a1a1]">
                                {idea.category}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDate(idea._creationTime)}</span>
                              {idea.status === "hidden" && (
                                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[#d4a359]/35 bg-[#261e12] px-1.5 py-0.5 text-[11px] font-medium text-[#d4a359]">
                                  <EyeOff className="size-3" />
                                  Hidden
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 text-[19px] font-semibold leading-[1.3] tracking-[-0.02em] text-white">
                              <Link
                                to={`/idea/${idea.slug}`}
                                className="transition-colors group-hover:text-[#e5e5e5]"
                              >
                                {idea.title}
                              </Link>
                            </h3>
                            <p className="mt-1.5 line-clamp-1 text-[13.5px] text-[#a1a1a1]">
                              {idea.shortDescription}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <div className="flex items-center justify-end gap-1.5 font-mono text-[17px] font-semibold tabular-nums">
                              <span className="text-[#4caf78]">
                                {total > 0 ? `${ideaSplit.w}%` : "—"}
                              </span>
                              <span className="text-[12px] font-normal text-[#525252]">
                                /
                              </span>
                              <span className="text-[#e36d6d]">
                                {total > 0 ? `${ideaSplit.l}%` : "—"}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-end gap-2.5 text-[12px] text-[#737373] tabular-nums">
                              <span>{formatCount(total)} votes</span>
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="size-3" />
                                {formatCount(idea.commentCount)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#181818] pt-3.5">
                          <span className="text-[12px] text-[#737373]">
                            {idea.status === "published"
                              ? "Live in the ledger"
                              : "Hidden from public feeds"}
                          </span>
                          <div className="flex items-center gap-2">
                            {idea.status === "published" && (
                              <EditIdeaDialog idea={idea} />
                            )}
                            <Link
                              to={`/idea/${idea.slug}`}
                              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
                            >
                              View case
                              <ArrowUpRight className="size-3.5" />
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>

        <section
          id="profile"
          className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start"
        >
          <div className="border-b border-[#181818] pb-3.5">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-white">
              Public profile
            </h2>
          </div>

          <div className="mt-5 rounded-[8px] border border-[#222222] bg-[#080808] p-5">
            {profileLoading || !profile ? (
              <div className="space-y-4" aria-hidden="true">
                <div className="flex items-center gap-3">
                  <div className="size-10 rounded-full bg-[#141414]" />
                  <div className="h-3.5 w-28 rounded bg-[#141414]" />
                </div>
                <div className="h-10 rounded bg-[#141414]" />
                <div className="h-10 rounded bg-[#141414]" />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={profile.displayName}
                    image={profile.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-white">
                      {profile.displayName}
                    </p>
                    <p className="truncate text-[12.5px] text-[#737373]">
                      @{profile.username}
                    </p>
                  </div>
                </div>
                <ProfileForm key={profile.updatedAt} profile={profile} />
                {user?._id && (
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#181818] pt-3.5 text-[12px] text-[#737373]">
                    <span className="truncate">
                      Account ID:{" "}
                      <code className="font-mono text-[#a1a1a1]">
                        {user._id}
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(user._id!);
                        toast.success("Clerk user ID copied.");
                      }}
                      className="shrink-0 rounded-[4px] border border-[#222222] bg-black px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:border-[#383838] hover:bg-[#111111]"
                    >
                      Copy
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
