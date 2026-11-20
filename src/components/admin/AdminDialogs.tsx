import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { formatCount, formatDate, relativeTime } from "@/lib/format";
import {
  ArrowUpRight,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Star,
  Trash2,
} from "lucide-react";
import { Link } from "react-router";
import type {
  AdminComment,
  AdminIdea,
  AdminIdeaDetail,
  AdminUserDetail,
} from "./adminTypes";
import { StatusMark } from "./AdminWidgets";

const toMs = (iso: string) => Date.parse(iso);

export function IdeaDetailDialog({
  open,
  onOpenChange,
  loading,
  error,
  idea,
  busyKey,
  onToggleFeature,
  onToggleHide,
  onRequestRemove,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  error: string | null;
  idea: AdminIdeaDetail | null;
  busyKey: string | null;
  onToggleFeature: (idea: AdminIdeaDetail) => void;
  onToggleHide: (idea: AdminIdeaDetail) => void;
  onRequestRemove: (idea: AdminIdeaDetail) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[2px] border-border bg-card shadow-none sm:max-w-2xl">
        <DialogHeader>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Idea inspection
          </p>
          <DialogTitle className="font-display text-[24px] font-extrabold tracking-[-0.03em]">
            {idea?.title ?? "Idea details"}
          </DialogTitle>
          <DialogDescription>
            Full record, public link, moderation status, and recent discussion.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-[13px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading idea details from Neon…
          </div>
        ) : error ? (
          <p className="border border-lose/35 bg-lose-soft/50 px-3 py-2.5 text-[12.5px] text-lose">
            {error}
          </p>
        ) : idea ? (
          <div className="space-y-5 text-[13px]">
            <div className="flex flex-wrap items-center gap-2 border-y border-border py-3">
              <StatusMark
                tone={
                  idea.status === "published"
                    ? "win"
                    : idea.status === "hidden"
                      ? "ochre"
                      : "lose"
                }
              >
                {idea.status}
              </StatusMark>
              {idea.featured && <StatusMark tone="ochre">Featured</StatusMark>}
              {idea.openReportsCount > 0 && (
                <StatusMark tone="lose">
                  {idea.openReportsCount} pending report
                  {idea.openReportsCount > 1 ? "s" : ""}
                </StatusMark>
              )}
              <span className="text-[11.5px] text-muted-foreground">
                {idea.category} · Submitted {formatDate(toMs(idea.createdAt))} · by @
                {idea.author.username}
              </span>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Short pitch
              </p>
              <p className="mt-1 font-medium leading-relaxed text-foreground">
                {idea.shortDescription}
              </p>
            </div>

            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Full case
              </p>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/85">
                {idea.description}
              </p>
            </div>

            <div className="grid grid-cols-3 border border-border bg-background">
              <div className="p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  W Votes
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums text-win">
                  {formatCount(idea.wVotes)}
                </p>
              </div>
              <div className="border-l border-border p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  L Votes
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums text-lose">
                  {formatCount(idea.lVotes)}
                </p>
              </div>
              <div className="border-l border-border p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Comments
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums">
                  {formatCount(idea.commentCount)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <Link
                to={`/idea/${idea.slug}`}
                className="inline-flex items-center gap-1 font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                Open public page
                <ArrowUpRight className="size-3.5" />
              </Link>
              {idea.websiteUrl && (
                <a
                  href={idea.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground"
                >
                  {idea.websiteUrl}
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            <div className="border-t border-border pt-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Recent comments ({idea.recentComments.length})
              </p>
              {idea.recentComments.length === 0 ? (
                <p className="mt-2 text-[12px] text-muted-foreground">
                  No comments on this idea yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border border border-border bg-background">
                  {idea.recentComments.map((c) => (
                    <li key={c.id} className="px-3 py-2.5 text-[12px]">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <span>
                          @{c.authorUsername} · {relativeTime(toMs(c.createdAt))}
                        </span>
                        <StatusMark tone={c.status === "published" ? "win" : "lose"}>
                          {c.status}
                        </StatusMark>
                      </div>
                      <p className="mt-1 text-foreground/90">{c.content}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}

        {idea && (
          <DialogFooter className="flex-wrap gap-2 border-t border-border pt-4">
            {idea.status === "published" && (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 shadow-none"
                disabled={busyKey === `feat:${idea.id}`}
                onClick={() => onToggleFeature(idea)}
              >
                <Star className="size-3.5" />
                {idea.featured ? "Unfeature" : "Feature"}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 shadow-none"
              disabled={busyKey === `idea-st:${idea.id}`}
              onClick={() => onToggleHide(idea)}
            >
              {idea.status === "published" ? (
                <>
                  <EyeOff className="size-3.5" />
                  Hide
                </>
              ) : (
                <>
                  <Eye className="size-3.5" />
                  Restore
                </>
              )}
            </Button>
            {idea.status !== "removed" && (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5 text-lose shadow-none hover:text-lose"
                disabled={busyKey === `idea-st:${idea.id}`}
                onClick={() => onRequestRemove(idea)}
              >
                <Trash2 className="size-3.5" />
                Remove
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function UserDetailDialog({
  open,
  onOpenChange,
  loading,
  error,
  detail,
  isSelf,
  onRequestSuspend,
  onRestoreUser,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  error: string | null;
  detail: AdminUserDetail | null;
  isSelf: boolean;
  onRequestSuspend: (detail: AdminUserDetail) => void;
  onRestoreUser: (detail: AdminUserDetail) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto rounded-[2px] border-border bg-card shadow-none sm:max-w-2xl">
        <DialogHeader>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Account profile & activity
          </p>
          <DialogTitle className="font-display text-[24px] font-extrabold tracking-[-0.03em]">
            {detail ? `${detail.displayName} (@${detail.username})` : "User details"}
          </DialogTitle>
          <DialogDescription>
            Public profile metadata, moderation status, and ledger contributions.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-[13px] text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            Loading user profile from Neon…
          </div>
        ) : error ? (
          <p className="border border-lose/35 bg-lose-soft/50 px-3 py-2.5 text-[12.5px] text-lose">
            {error}
          </p>
        ) : detail ? (
          <div className="space-y-5 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusMark tone={detail.role === "admin" ? "ochre" : "neutral"}>
                  {detail.role}
                </StatusMark>
                <StatusMark tone={detail.status === "active" ? "win" : "lose"}>
                  {detail.status}
                </StatusMark>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {detail.clerkUserId}
                </span>
              </div>
              <Link
                to={`/profile/${detail.username}`}
                className="inline-flex items-center gap-1 text-[12px] font-medium underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                Public profile
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="grid gap-3 text-[12px] sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Email
                </p>
                <p className="mt-1 text-foreground">
                  {detail.email || "Not recorded"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Joined
                </p>
                <p className="mt-1 tabular-nums text-foreground">
                  {formatDate(toMs(detail.createdAt))}
                </p>
              </div>
            </div>

            {detail.bio && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Byline
                </p>
                <p className="mt-1 text-foreground/85">{detail.bio}</p>
              </div>
            )}

            {detail.status === "suspended" && (
              <div className="border border-lose/35 bg-lose-soft/50 px-3 py-2.5 text-[12px]">
                <p className="font-semibold text-lose">Account suspended</p>
                <p className="mt-0.5 text-foreground/85">
                  {detail.suspendedReason || "No reason recorded."}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 border border-border bg-background sm:grid-cols-4">
              <div className="p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Ideas
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums">
                  {formatCount(detail.ideasCount)}
                </p>
              </div>
              <div className="border-l border-border p-3">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Votes cast
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums">
                  {formatCount(detail.votesCount)}
                </p>
              </div>
              <div className="border-t border-border p-3 sm:border-l sm:border-t-0">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Comments
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums">
                  {formatCount(detail.commentsCount)}
                </p>
              </div>
              <div className="border-l border-t border-border p-3 sm:border-t-0">
                <p className="text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  Reports
                </p>
                <p className="mt-1 font-display text-[20px] font-bold tabular-nums text-lose">
                  {formatCount(detail.reportsAgainstCount)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Recent ideas ({detail.recentIdeas.length})
                </p>
                {detail.recentIdeas.length === 0 ? (
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    No ideas submitted.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-border border border-border bg-background">
                    {detail.recentIdeas.map((item) => (
                      <li key={item.id} className="px-3 py-2 text-[12px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium">{item.title}</span>
                          <StatusMark
                            tone={
                              item.status === "published"
                                ? "win"
                                : item.status === "hidden"
                                  ? "ochre"
                                  : "lose"
                            }
                          >
                            {item.status}
                          </StatusMark>
                        </div>
                        <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                          W {item.wVotes} · L {item.lVotes}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Recent comments ({detail.recentComments.length})
                </p>
                {detail.recentComments.length === 0 ? (
                  <p className="mt-2 text-[12px] text-muted-foreground">
                    No comments posted.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-border border border-border bg-background">
                    {detail.recentComments.map((c) => (
                      <li key={c.id} className="px-3 py-2 text-[12px]">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                          <span className="truncate">{c.ideaTitle}</span>
                          <StatusMark tone={c.status === "published" ? "win" : "lose"}>
                            {c.status}
                          </StatusMark>
                        </div>
                        <p className="mt-1 line-clamp-2 text-foreground/85">
                          {c.content}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {detail && !isSelf && (
          <DialogFooter className="border-t border-border pt-4">
            {detail.status === "active" ? (
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-lose shadow-none hover:text-lose"
                onClick={() => onRequestSuspend(detail)}
              >
                Suspend account
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-win shadow-none hover:text-win"
                onClick={() => onRestoreUser(detail)}
              >
                Restore account
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ModerationDialogs({
  confirmRemoveIdea,
  onCloseRemoveIdea,
  onConfirmRemoveIdea,
  confirmRemoveComment,
  onCloseRemoveComment,
  onConfirmRemoveComment,
  suspendTarget,
  suspendReason,
  onSuspendReasonChange,
  onCloseSuspend,
  onConfirmSuspend,
}: {
  confirmRemoveIdea: AdminIdea | null;
  onCloseRemoveIdea: () => void;
  onConfirmRemoveIdea: (idea: AdminIdea) => void;
  confirmRemoveComment: AdminComment | null;
  onCloseRemoveComment: () => void;
  onConfirmRemoveComment: (comment: AdminComment) => void;
  suspendTarget: { clerkUserId: string; username: string } | null;
  suspendReason: string;
  onSuspendReasonChange: (val: string) => void;
  onCloseSuspend: () => void;
  onConfirmSuspend: (
    target: { clerkUserId: string; username: string },
    reason?: string,
  ) => void;
}) {
  return (
    <>
      <AlertDialog
        open={Boolean(confirmRemoveIdea)}
        onOpenChange={(open) => {
          if (!open) onCloseRemoveIdea();
        }}
      >
        <AlertDialogContent className="border-border bg-card shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-[22px] tracking-[-0.03em]">
              Soft-remove this idea?
            </AlertDialogTitle>
            <AlertDialogDescription>
              “{confirmRemoveIdea?.title}” will be removed from public feeds and
              author views. The database record is preserved so it can be restored
              from the Removed filter if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="shadow-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                if (confirmRemoveIdea) onConfirmRemoveIdea(confirmRemoveIdea);
              }}
            >
              Remove idea
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(confirmRemoveComment)}
        onOpenChange={(open) => {
          if (!open) onCloseRemoveComment();
        }}
      >
        <AlertDialogContent className="border-border bg-card shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-[22px] tracking-[-0.03em]">
              Hide this comment from public threads?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The comment by @{confirmRemoveComment?.author.username} will be
              hidden from the discussion thread and preserved so you can restore
              it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="shadow-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                if (confirmRemoveComment)
                  onConfirmRemoveComment(confirmRemoveComment);
              }}
            >
              Hide comment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open) onCloseSuspend();
        }}
      >
        <DialogContent className="rounded-[2px] border-border bg-card shadow-none sm:max-w-md">
          <DialogHeader>
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Account action
            </p>
            <DialogTitle className="font-display text-[24px] font-extrabold tracking-[-0.03em]">
              Suspend {suspendTarget?.username}
            </DialogTitle>
            <DialogDescription>
              Suspended accounts are blocked server-side from submitting ideas,
              casting W/L votes, commenting, or filing reports.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label
              htmlFor="suspend-reason"
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
            >
              Reason (optional, logged &amp; shown to user)
            </label>
            <Textarea
              id="suspend-reason"
              value={suspendReason}
              onChange={(e) => onSuspendReasonChange(e.target.value)}
              maxLength={300}
              placeholder="e.g. Repeated spam submissions"
              className="mt-2 min-h-20 resize-none border-border bg-background text-[13px]"
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              className="shadow-none"
              onClick={onCloseSuspend}
            >
              Cancel
            </Button>
            <Button
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                if (suspendTarget) {
                  onConfirmSuspend(
                    suspendTarget,
                    suspendReason.trim() || undefined,
                  );
                }
              }}
            >
              Confirm suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
