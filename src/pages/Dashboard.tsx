import { EditIdeaDialog } from "@/components/idea/EditIdeaDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { useMyVotes } from "@/hooks/use-my-votes";
import { useProfile } from "@/hooks/use-profile";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatDate, splitPercentages } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { useMutation, useQuery } from "convex/react";
import { ArrowUpRight, EyeOff, Loader2, PenLine } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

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
    <div className="px-5 py-4 sm:px-6">
      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-2 font-display text-[30px] leading-none tabular-nums">
        {value}
      </p>
      {hint && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function ProfileForm({ profile }: { profile: Doc<"profiles"> }) {
  const updateProfile = useMutation(api.profiles.update);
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
      const result = await updateProfile({
        username,
        displayName,
        bio: bio.trim() || undefined,
        avatarUrl: avatarUrl.trim() || undefined,
      });
      toast("Profile saved.");
      setUsername(result.username);
    } catch (error) {
      toast.error(errorMessage(error, "Could not save your profile."));
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={save} className="mt-6 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="username"
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
          >
            Username
          </label>
          <Input
            id="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={20}
            autoComplete="username"
            className="mt-2 h-10 border-border bg-background text-[14px] shadow-none focus-visible:ring-0"
          />
          <p className="mt-1.5 text-[11px] text-muted-foreground">
            Lowercase letters, numbers and underscores.
          </p>
        </div>
        <div>
          <label
            htmlFor="displayName"
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
          >
            Display name
          </label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={40}
            className="mt-2 h-10 border-border bg-background text-[14px] shadow-none focus-visible:ring-0"
          />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label
            htmlFor="bio"
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
          >
            Bio
          </label>
          <span className="text-[11px] tabular-nums text-muted-foreground">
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
          className="mt-2 min-h-20 resize-none border-border bg-background text-[13.5px] leading-relaxed shadow-none focus-visible:ring-0"
        />
      </div>

      <div>
        <label
          htmlFor="avatarUrl"
          className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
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
          className="mt-2 h-10 border-border bg-background text-[14px] shadow-none focus-visible:ring-0"
        />
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          An https link to an image. Initials are used when it's empty.
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-4">
        <Link
          to={`/profile/${profile.username}`}
          className="inline-flex items-center gap-1 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          View public profile
          <ArrowUpRight className="size-3" />
        </Link>
        <Button
          type="submit"
          size="sm"
          className="h-9 gap-1.5 px-4 shadow-none"
          disabled={pending}
        >
          {pending && <Loader2 className="size-3.5 animate-spin" />}
          Save profile
        </Button>
      </div>
    </form>
  );
}

export default function Dashboard() {
  usePageMeta({
    title: "Your ideas — W/L",
    description: "Track your pitched ideas, verdicts and public profile.",
    path: "/dashboard",
  });

  const { user } = useAuth();
  const { profile, isLoading: profileLoading } = useProfile();
  const { votes } = useMyVotes();
  const ideas = useQuery(api.ideas.mine);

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
    <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            Your account
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.5rem,5vw,3.6rem)] leading-[0.98] tracking-[-0.02em]">
            Your ideas
          </h1>
          <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-muted-foreground">
            Everything you&apos;ve put up for judgment, plus the verdicts the
            internet handed back.
          </p>
        </div>
        <Button asChild size="lg" className="h-10 gap-1.5 px-4 shadow-none">
          <Link to="/submit">
            <PenLine className="size-3.5" />
            Pitch an idea
          </Link>
        </Button>
      </div>

      <div className="mt-9 grid grid-cols-2 border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-border">
        <div className="border-b border-border sm:border-b-0">
          <Stat
            label="Published"
            value={ideas === undefined ? "—" : String(published.length)}
            hint={
              (ideas?.length ?? 0) > published.length
                ? `${(ideas?.length ?? 0) - published.length} hidden`
                : undefined
            }
          />
        </div>
        <div className="border-b border-border sm:border-b-0">
          <Stat
            label="Votes received"
            value={ideas === undefined ? "—" : formatCount(received)}
            hint={received > 0 ? `${split.w}% W · ${split.l}% L` : "No verdict yet"}
          />
        </div>
        <div>
          <Stat
            label="Verdicts cast"
            value={votes ? formatCount(Object.keys(votes).length) : "—"}
            hint="W and L votes you've made"
          />
        </div>
        <div className="border-t border-border sm:border-t-0">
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
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-14">
        <section aria-labelledby="your-ideas-heading">
          <div className="flex items-baseline justify-between">
            <h2
              id="your-ideas-heading"
              className="font-display text-[28px] leading-none tracking-[-0.01em]"
            >
              Pitched by you
            </h2>
            <span className="text-[11px] tabular-nums text-muted-foreground">
              {ideas === undefined ? "…" : formatCount(ideas.length)}
            </span>
          </div>

          <div className="mt-5">
            {ideas === undefined ? (
              <div className="flex items-center justify-center border border-border bg-card py-16">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              </div>
            ) : ideas.length === 0 ? (
              <div className="border border-dashed border-border bg-card/40 px-6 py-12 text-center">
                <p className="font-display text-[24px] leading-tight">
                  You haven&apos;t pitched anything yet.
                </p>
                <p className="mx-auto mt-2 max-w-xs text-[13px] leading-relaxed text-muted-foreground">
                  The fastest way to find out whether an idea is a W is to ask the
                  internet.
                </p>
                <Button asChild size="sm" className="mt-5 h-9 gap-1.5 px-4 shadow-none">
                  <Link to="/submit">
                    <PenLine className="size-3.5" />
                    Pitch your first idea
                  </Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {ideas.map((idea) => (
                  <li
                    key={idea._id}
                    className="border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                          <span>{idea.category}</span>
                          <span
                            className="size-[3px] rounded-full bg-border"
                            aria-hidden="true"
                          />
                          <span className="normal-case tracking-normal">
                            {formatDate(idea._creationTime)}
                          </span>
                          {idea.status === "hidden" && (
                            <span className="inline-flex items-center gap-1 border border-border px-1.5 py-0.5 text-[9.5px] normal-case tracking-normal">
                              <EyeOff className="size-2.5" />
                              Hidden
                            </span>
                          )}
                        </div>
                        <h3 className="mt-2 truncate text-[16.5px] font-medium tracking-[-0.01em]">
                          <Link
                            to={`/idea/${idea.slug}`}
                            className="transition-colors hover:text-foreground/70"
                          >
                            {idea.title}
                          </Link>
                        </h3>
                        <p className="mt-1 line-clamp-1 text-[12.5px] text-muted-foreground">
                          {idea.shortDescription}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-4">
                        <div className="text-right text-[11px] tabular-nums">
                          <p className="text-win">W {idea.wVotes}</p>
                          <p className="mt-0.5 text-lose">L {idea.lVotes}</p>
                        </div>
                        <div className="text-right text-[11px] text-muted-foreground tabular-nums">
                          <p>{formatCount(idea.wVotes + idea.lVotes)} votes</p>
                          <p className="mt-0.5">
                            {formatCount(idea.commentCount)} comments
                          </p>
                        </div>
                        {idea.status === "published" && (
                          <EditIdeaDialog idea={idea} />
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section id="profile" className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="font-display text-[28px] leading-none tracking-[-0.01em]">
            Public profile
          </h2>

          <div className="mt-5 border border-border bg-card p-5">
            {profileLoading || !profile ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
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
                    <p className="truncate text-[13.5px] font-medium">
                      {profile.displayName}
                    </p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      @{profile.username}
                    </p>
                  </div>
                </div>
                {!user?.email && (
                  <p className="mt-3 border border-border bg-secondary/50 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                    You&apos;re signed in as a guest. Your history stays on this
                    device&apos;s session only.
                  </p>
                )}
                <ProfileForm key={profile.updatedAt} profile={profile} />
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
