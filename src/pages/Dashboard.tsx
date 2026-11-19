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
  className,
}: {
  label: string;
  value: string;
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("px-4 py-5 sm:px-5", className)}>
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.045em] tabular-nums">
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">
          {hint}
        </p>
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
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="username"
            className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Username
          </label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            autoComplete="username"
            className="mt-2 h-10 border-border bg-background text-[13.5px]"
          />
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            Lowercase letters, numbers, underscores.
          </p>
        </div>
        <div>
          <label
            htmlFor="displayName"
            className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Display name
          </label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            className="mt-2 h-10 border-border bg-background text-[13.5px]"
          />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label
            htmlFor="bio"
            className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Byline
          </label>
          <span className="text-[10px] tabular-nums text-muted-foreground">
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
          className="mt-2 min-h-20 resize-none border-border bg-background text-[13px] leading-relaxed"
        />
      </div>

      <div>
        <label
          htmlFor="avatarUrl"
          className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
        >
          Profile picture URL{" "}
          <span className="normal-case tracking-normal">(optional)</span>
        </label>
        <Input
          id="avatarUrl"
          value={avatarUrl}
          onChange={(event) => setAvatarUrl(event.target.value)}
          placeholder="https://"
          inputMode="url"
          className="mt-2 h-10 border-border bg-background text-[13px]"
        />
        <p className="mt-1.5 text-[10px] text-muted-foreground">
          An https link to an image. Initials are used when it&apos;s empty.
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <Link
          to={`/profile/${profile.username}`}
          className="inline-flex items-center gap-1 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          View public profile
          <ArrowUpRight className="size-3" />
        </Link>
        <Button type="submit" size="sm" className="h-9 gap-1.5 px-4" disabled={pending}>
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
    <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-foreground">
            The ledger
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Your desk</span>
        </div>
        <span>Private workspace</span>
      </div>

      {user?.status === "suspended" && (
        <div className="mt-6 flex items-start gap-3 border border-lose/35 bg-lose-soft/60 px-4 py-3 text-[12.5px] text-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-lose" />
          <div>
            <p className="font-semibold">Account suspended</p>
            <p className="mt-0.5 text-muted-foreground">
              {user.suspendedReason ||
                "Your account has been suspended by moderation and cannot submit ideas, vote, or comment."}
            </p>
          </div>
        </div>
      )}

      <header className="mt-9 flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8">
        <div>
          <p className="eyebrow text-foreground/55">Your account</p>
          <h1 className="mt-3 font-display text-[clamp(2.7rem,6vw,4.4rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
            Your ledger.
          </h1>
          <p className="mt-3 max-w-lg text-[13px] leading-[1.7] text-muted-foreground">
            Everything you&apos;ve put up for judgment, plus the verdicts the
            internet handed back.
          </p>
        </div>
        <Button asChild size="lg" className="h-11 gap-2 px-4">
          <Link to="/submit">
            <PenLine className="size-4" />
            Pitch an idea
          </Link>
        </Button>
      </header>

      <div className="grid grid-cols-2 border-b border-border sm:grid-cols-4">
        <Stat
          label="Published"
          value={ideas === undefined ? "—" : String(published.length)}
          hint={
            (ideas?.length ?? 0) > published.length
              ? `${(ideas?.length ?? 0) - published.length} hidden`
              : `${ideas?.length ?? 0} total`
          }
          className="sm:pr-5"
        />
        <Stat
          label="Votes received"
          value={ideas === undefined ? "—" : formatCount(received)}
          hint={received > 0 ? `${split.w}% W · ${split.l}% L` : "No verdict yet"}
          className="border-l border-border"
        />
        <Stat
          label="Verdicts cast"
          value={votes ? formatCount(Object.keys(votes).length) : "—"}
          hint="W and L votes"
          className="border-t border-border sm:border-l sm:border-t-0"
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
          className="border-l border-t border-border sm:border-t-0"
        />
      </div>

      <div className="mt-11 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-14">
        <section aria-labelledby="your-ideas-heading">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-3">
            <div>
              <p className="eyebrow">Filed by you</p>
              <h2
                id="your-ideas-heading"
                className="mt-2 font-display text-[27px] font-extrabold leading-none tracking-[-0.05em] sm:text-[31px]"
              >
                {activeTab === "entries" ? "Your entries" : "My Activity"}
              </h2>
            </div>

            <div className="flex items-center gap-4" role="tablist">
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
                    "relative pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    activeTab === t.id
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                  <span className="ml-1.5 tabular-nums text-muted-foreground">
                    {t.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {activeTab === "activity" ? (
            <div>
              {recentVotes.length === 0 && (ideas?.length ?? 0) === 0 ? (
                <div className="border-b border-border py-14 text-center">
                  <p className="font-display text-[22px] font-semibold tracking-[-0.03em]">
                    No recent activity yet.
                  </p>
                  <p className="mx-auto mt-2 max-w-xs text-[12.5px] text-muted-foreground">
                    Votes you cast and ideas you pitch will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border border-b border-border">
                  {recentVotes.length > 0 && (
                    <div className="py-5">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Recent verdicts cast
                      </p>
                      <ul className="mt-3 divide-y divide-border/70">
                        {recentVotes.map((vote) => (
                          <li
                            key={`${vote.ideaId}-${vote.votedAt}`}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/idea/${vote.ideaSlug}`}
                                className="block truncate text-[13.5px] font-medium hover:underline"
                              >
                                {vote.ideaTitle}
                              </Link>
                              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                                {vote.ideaCategory} · {relativeTime(vote.votedAt)}
                              </p>
                            </div>
                            <span
                              className={cn(
                                "shrink-0 border px-2 py-0.5 font-display text-[11px] font-bold",
                                vote.voteType === "W"
                                  ? "border-win/40 bg-win-soft text-win"
                                  : "border-lose/40 bg-lose-soft text-lose",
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
                    <div className="py-5">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                        Submitted ideas
                      </p>
                      <ul className="mt-3 divide-y divide-border/70">
                        {(ideas ?? []).map((idea) => (
                          <li
                            key={idea._id}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <div className="min-w-0">
                              <Link
                                to={`/idea/${idea.slug}`}
                                className="block truncate text-[13.5px] font-medium hover:underline"
                              >
                                {idea.title}
                              </Link>
                              <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                                {idea.category} · {relativeTime(idea._creationTime)}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                              <span className="text-win">W {idea.wVotes}</span> /{" "}
                              <span className="text-lose">L {idea.lVotes}</span>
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
            <div>
              {ideas === undefined ? (
                <div className="space-y-0" aria-hidden="true">
                  {[0, 1].map((row) => (
                    <div key={row} className="border-b border-border py-6">
                      <div className="h-2 w-24 animate-pulse bg-muted" />
                      <div className="mt-3 h-5 w-3/4 animate-pulse bg-muted" />
                      <div className="mt-2 h-3 w-full animate-pulse bg-muted/60" />
                    </div>
                  ))}
                </div>
              ) : ideas.length === 0 ? (
                <div className="border-b border-border py-16 text-center">
                  <p
                    className="font-serif text-[42px] italic leading-none text-border"
                    aria-hidden="true"
                  >
                    0
                  </p>
                  <p className="mt-4 font-display text-[24px] font-semibold tracking-[-0.04em]">
                    You haven&apos;t pitched anything yet.
                  </p>
                  <p className="mx-auto mt-2 max-w-xs text-[12.5px] leading-relaxed text-muted-foreground">
                    The fastest way to find out whether an idea is a W is to ask the
                    internet.
                  </p>
                  <Button asChild size="sm" className="mt-5 h-9 gap-1.5 px-4">
                    <Link to="/submit">
                      <PenLine className="size-3.5" />
                      Pitch your first idea
                    </Link>
                  </Button>
                </div>
              ) : (
                <ul className="border-b border-border">
                  {ideas.map((idea) => {
                    const ideaSplit = splitPercentages(idea.wVotes, idea.lVotes);
                    const total = idea.wVotes + idea.lVotes;
                    return (
                      <li
                        key={idea._id}
                        className="group border-t border-border py-5 transition-colors hover:bg-card/50"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[8.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                              <span>{idea.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className="normal-case tracking-normal">
                                {formatDate(idea._creationTime)}
                              </span>
                              {idea.status === "hidden" && (
                                <span className="inline-flex items-center gap-1 border border-border px-1.5 py-0.5 text-[8px] normal-case tracking-normal">
                                  <EyeOff className="size-2.5" />
                                  Hidden
                                </span>
                              )}
                            </div>
                            <h3 className="mt-2 font-display text-[19px] font-semibold leading-[1.2] tracking-[-0.035em] sm:text-[21px]">
                              <Link
                                to={`/idea/${idea.slug}`}
                                className="transition-colors group-hover:text-foreground/70"
                              >
                                {idea.title}
                              </Link>
                            </h3>
                            <p className="mt-1.5 line-clamp-1 text-[12px] text-muted-foreground">
                              {idea.shortDescription}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-5">
                            <div className="text-right">
                              <div className="flex items-center justify-end gap-1.5 font-display text-[18px] font-extrabold tracking-[-0.04em] tabular-nums">
                                <span className="text-win">
                                  {total > 0 ? `${ideaSplit.w}%` : "—"}
                                </span>
                                <span className="text-[11px] font-normal text-border">
                                  /
                                </span>
                                <span className="text-lose">
                                  {total > 0 ? `${ideaSplit.l}%` : "—"}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center justify-end gap-2 text-[9.5px] text-muted-foreground">
                                <span>{formatCount(total)} votes</span>
                                <span className="inline-flex items-center gap-1">
                                  <MessageSquare className="size-2.5" />
                                  {formatCount(idea.commentCount)}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                          <span className="text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground">
                            {idea.status === "published"
                              ? "Live in the ledger"
                              : "Awaiting moderation"}
                          </span>
                          <div className="flex items-center gap-2">
                            {idea.status === "published" && (
                              <EditIdeaDialog idea={idea} />
                            )}
                            <Link
                              to={`/idea/${idea.slug}`}
                              className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                            >
                              View case
                              <ArrowUpRight className="size-3" />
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

        <section id="profile" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
          <div className="border-b border-border pb-3">
            <p className="eyebrow">Your byline</p>
            <h2 className="mt-2 font-display text-[27px] font-extrabold leading-none tracking-[-0.05em]">
              Public profile
            </h2>
          </div>

          <div className="mt-5 border border-border bg-card p-5">
            {profileLoading || !profile ? (
              <div className="space-y-4" aria-hidden="true">
                <div className="flex items-center gap-3">
                  <div className="size-10 animate-pulse rounded-full bg-muted" />
                  <div className="h-3 w-28 animate-pulse bg-muted" />
                </div>
                <div className="h-10 animate-pulse bg-muted" />
                <div className="h-10 animate-pulse bg-muted" />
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
                    <p className="truncate text-[13px] font-semibold">
                      {profile.displayName}
                    </p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      @{profile.username}
                    </p>
                  </div>
                </div>
                <ProfileForm key={profile.updatedAt} profile={profile} />
                {user?._id && (
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-[10.5px] text-muted-foreground">
                    <span className="truncate">
                      Account ID:{" "}
                      <code className="font-mono text-foreground/85">
                        {user._id}
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard.writeText(user._id!);
                        toast.success("Clerk user ID copied.");
                      }}
                      className="shrink-0 border border-border px-2 py-0.5 text-[9.5px] uppercase tracking-[0.12em] text-foreground transition-colors hover:bg-secondary"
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
