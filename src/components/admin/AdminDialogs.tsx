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
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Idea inspection
          </p>
          <DialogTitle className="text-[22px] font-bold tracking-[-0.025em] text-white">
            {idea?.title ?? "Idea details"}
          </DialogTitle>
          <DialogDescription>
            Full record, public link, moderation status, and recent discussion.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-[13.5px] text-[#a1a1a1]">
            <Loader2 className="size-4 animate-spin text-white" />
            Loading idea details…
          </div>
        ) : error ? (
          <p className="rounded-[6px] border border-[#e36d6d]/35 bg-[#261515]/70 px-3.5 py-2.5 text-[13px] text-[#e36d6d]">
            {error}
          </p>
        ) : idea ? (
          <div className="space-y-5 text-[13.5px]">
            <div className="flex flex-wrap items-center gap-2 border-y border-[#181818] py-3">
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
              <span className="text-[12px] text-[#737373]">
                {idea.category} · Submitted {formatDate(toMs(idea.createdAt))} ·
                by @{idea.author.username}
              </span>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Short pitch
              </p>
              <p className="mt-1.5 font-medium leading-relaxed text-white">
                {idea.shortDescription}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Full case
              </p>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed text-[#e5e5e5]">
                {idea.description}
              </p>
            </div>

            <div className="grid grid-cols-3 divide-x divide-[#181818] overflow-hidden rounded-[6px] border border-[#222222] bg-black">
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">W Votes</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[#4caf78]">
                  {formatCount(idea.wVotes)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">L Votes</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[#e36d6d]">
                  {formatCount(idea.lVotes)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">Comments</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
                  {formatCount(idea.commentCount)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[13px]">
              <Link
                to={`/idea/${idea.slug}`}
                className="inline-flex items-center gap-1 font-medium text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white"
              >
                Open public page
                <ArrowUpRight className="size-3.5" />
              </Link>
              {idea.websiteUrl && (
                <a
                  href={idea.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#a1a1a1] underline decoration-[#383838] underline-offset-4 hover:text-white"
                >
                  {idea.websiteUrl}
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            <div className="border-t border-[#181818] pt-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Recent comments ({idea.recentComments.length})
              </p>
              {idea.recentComments.length === 0 ? (
                <p className="mt-2 text-[12.5px] text-[#737373]">
                  No comments on this idea yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-[#181818] overflow-hidden rounded-[6px] border border-[#222222] bg-black">
                  {idea.recentComments.map((c) => (
                    <li key={c.id} className="px-3.5 py-2.5 text-[12.5px]">
                      <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#737373]">
                        <span>
                          @{c.authorUsername} · {relativeTime(toMs(c.createdAt))}
                        </span>
                        <StatusMark
                          tone={c.status === "published" ? "win" : "lose"}
                        >
                          {c.status}
                        </StatusMark>
                      </div>
                      <p className="mt-1 text-[#e5e5e5]">{c.content}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}

        {idea && (
          <DialogFooter className="flex-wrap gap-2 border-t border-[#181818] pt-4">
            {idea.status === "published" && (
              <Button
                variant="outline"
                size="sm"
                className="h-9 gap-1.5"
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
              className="h-9 gap-1.5"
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
                className="h-9 gap-1.5 border-[#e36d6d]/35 text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]"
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
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Account profile &amp; activity
          </p>
          <DialogTitle className="text-[22px] font-bold tracking-[-0.025em] text-white">
            {detail
              ? `${detail.displayName} (@${detail.username})`
              : "User details"}
          </DialogTitle>
          <DialogDescription>
            Public profile metadata, moderation status, and ledger
            contributions.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-[13.5px] text-[#a1a1a1]">
            <Loader2 className="size-4 animate-spin text-white" />
            Loading user profile…
          </div>
        ) : error ? (
          <p className="rounded-[6px] border border-[#e36d6d]/35 bg-[#261515]/70 px-3.5 py-2.5 text-[13px] text-[#e36d6d]">
            {error}
          </p>
        ) : detail ? (
          <div className="space-y-5 text-[13.5px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[#181818] py-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusMark tone={detail.role === "admin" ? "ochre" : "neutral"}>
                  {detail.role}
                </StatusMark>
                <StatusMark tone={detail.status === "active" ? "win" : "lose"}>
                  {detail.status}
                </StatusMark>
                <span className="font-mono text-[11.5px] text-[#737373]">
                  {detail.clerkUserId}
                </span>
              </div>
              <Link
                to={`/profile/${detail.username}`}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-white underline decoration-[#383838] underline-offset-4 hover:decoration-white"
              >
                Public profile
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>

            <div className="grid gap-3 text-[13px] sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Email
                </p>
                <p className="mt-1 text-white">
                  {detail.email || "Not recorded"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Joined
                </p>
                <p className="mt-1 tabular-nums text-white">
                  {formatDate(toMs(detail.createdAt))}
                </p>
              </div>
            </div>

            {detail.bio && (
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Bio
                </p>
                <p className="mt-1 text-[#e5e5e5]">{detail.bio}</p>
              </div>
            )}

            {detail.status === "suspended" && (
              <div className="rounded-[6px] border border-[#e36d6d]/35 bg-[#261515]/70 px-3.5 py-2.5 text-[12.5px]">
                <p className="font-semibold text-[#e36d6d]">Account suspended</p>
                <p className="mt-0.5 text-[#e5e5e5]">
                  {detail.suspendedReason || "No reason recorded."}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 divide-y divide-[#181818] overflow-hidden rounded-[6px] border border-[#222222] bg-black sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">Ideas</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
                  {formatCount(detail.ideasCount)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">Votes cast</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
                  {formatCount(detail.votesCount)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">Comments</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-white">
                  {formatCount(detail.commentsCount)}
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-[#737373]">Reports</p>
                <p className="mt-1 font-mono text-[20px] font-semibold tabular-nums text-[#e36d6d]">
                  {formatCount(detail.reportsAgainstCount)}
                </p>
              </div>
            </div>

            <div className="grid gap-4 border-t border-[#181818] pt-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Recent ideas ({detail.recentIdeas.length})
                </p>
                {detail.recentIdeas.length === 0 ? (
                  <p className="mt-2 text-[12.5px] text-[#737373]">
                    No ideas submitted.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#181818] overflow-hidden rounded-[6px] border border-[#222222] bg-black">
                    {detail.recentIdeas.map((item) => (
                      <li key={item.id} className="px-3 py-2.5 text-[12.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-medium text-white">
                            {item.title}
                          </span>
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
                        <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#737373]">
                          <span className="text-[#4caf78]">W {item.wVotes}</span>{" "}
                          ·{" "}
                          <span className="text-[#e36d6d]">L {item.lVotes}</span>
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                  Recent comments ({detail.recentComments.length})
                </p>
                {detail.recentComments.length === 0 ? (
                  <p className="mt-2 text-[12.5px] text-[#737373]">
                    No comments posted.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-[#181818] overflow-hidden rounded-[6px] border border-[#222222] bg-black">
                    {detail.recentComments.map((c) => (
                      <li key={c.id} className="px-3 py-2.5 text-[12.5px]">
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#737373]">
                          <span className="truncate">{c.ideaTitle}</span>
                          <StatusMark
                            tone={c.status === "published" ? "win" : "lose"}
                          >
                            {c.status}
                          </StatusMark>
                        </div>
                        <p className="mt-1 line-clamp-2 text-[#e5e5e5]">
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
          <DialogFooter className="border-t border-[#181818] pt-4">
            {detail.status === "active" ? (
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-[#e36d6d]/35 text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]"
                onClick={() => onRequestSuspend(detail)}
              >
                Suspend account
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-9 border-[#4caf78]/35 text-[#4caf78] hover:bg-[#102219] hover:text-[#4caf78]"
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Soft-remove this idea?</AlertDialogTitle>
            <AlertDialogDescription>
              “{confirmRemoveIdea?.title}” will be removed from public feeds and
              author views. The database record is preserved so it can be
              restored from the Removed filter if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="border border-[#e36d6d]/40 bg-[#261515] text-[#e36d6d] hover:bg-[#381f1f]"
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hide this comment from public threads?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The comment by @{confirmRemoveComment?.author.username} will be
              hidden from the discussion thread and preserved so you can restore
              it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="border border-[#e36d6d]/40 bg-[#261515] text-[#e36d6d] hover:bg-[#381f1f]"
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
              Account action
            </p>
            <DialogTitle>Suspend {suspendTarget?.username}</DialogTitle>
            <DialogDescription>
              Suspended accounts are blocked server-side from submitting ideas,
              casting W/L votes, commenting, or filing reports.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label
              htmlFor="suspend-reason"
              className="text-[12px] font-medium text-[#a1a1a1]"
            >
              Reason (optional, logged &amp; shown to user)
            </label>
            <Textarea
              id="suspend-reason"
              value={suspendReason}
              onChange={(e) => onSuspendReasonChange(e.target.value)}
              maxLength={300}
              placeholder="e.g. Repeated spam submissions"
              className="mt-2 min-h-20 resize-none text-[13px]"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={onCloseSuspend}>
              Cancel
            </Button>
            <Button
              variant="destructive"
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
