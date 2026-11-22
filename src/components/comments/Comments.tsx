import { ReportDialog } from "@/components/ReportDialog";
import { UserAvatar } from "@/components/site/UserAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { apiJson, LEDGER_CHANGED_EVENT, notifyLedgerChanged } from "@/lib/api";
import { formatCount, pluralize, relativeTime } from "@/lib/format";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { toast } from "sonner";

const MAX_LENGTH = 1000;

type CommentItem = {
  _id: string;
  _creationTime: number;
  updatedAt: number;
  userId: string;
  content: string;
  author: {
    username: string;
    displayName: string;
    avatarUrl?: string;
  };
};

export function Comments({ ideaId }: { ideaId: string }) {
  const { isAuthenticated, user, getToken } = useAuth();
  const { profile } = useProfile() as { profile: { username: string } | null };
  const location = useLocation();
  const [comments, setComments] = useState<CommentItem[] | undefined>(undefined);

  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const returnTo = `${location.pathname}${location.search}#discussion`;
  const signInHref = `/auth?returnTo=${encodeURIComponent(returnTo)}`;
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    let active = true;
    const fetchComments = async () => {
      try {
        const items = await apiJson<CommentItem[]>(
          `/api/ideas/${ideaId}/comments`,
          isAuthenticated ? { getToken } : undefined,
        );
        if (active) setComments(items);
      } catch {
        if (active) setComments([]);
      }
    };
    void fetchComments();
    const onChange = () => {
      void fetchComments();
    };
    window.addEventListener(LEDGER_CHANGED_EVENT, onChange);
    return () => {
      active = false;
      window.removeEventListener(LEDGER_CHANGED_EVENT, onChange);
    };
  }, [ideaId, isAuthenticated, getToken]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!content.trim() || posting) return;
    setPosting(true);
    try {
      await apiJson("/api/comments", {
        method: "POST",
        getToken,
        body: { ideaId, content: content.trim() },
      });
      setContent("");
      notifyLedgerChanged();
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not post your comment.",
      );
    } finally {
      setPosting(false);
    }
  };

  const startEdit = (id: string, current: string) => {
    setEditingId(id);
    setEditContent(current);
  };

  const saveEdit = async (id: string) => {
    if (!editContent.trim() || savingEdit) return;
    setSavingEdit(true);
    try {
      await apiJson(`/api/comments/${id}`, {
        method: "PATCH",
        getToken,
        body: { content: editContent.trim() },
      });
      setEditingId(null);
      notifyLedgerChanged();
      toast.success("Comment updated.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update comment.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteComment = async (id: string) => {
    setDeletingId(id);
    try {
      await apiJson(`/api/comments/${id}`, {
        method: "DELETE",
        getToken,
      });
      notifyLedgerChanged();
      toast.success("Comment removed.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not remove comment.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="discussion" className="scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#181818] pb-4">
        <h2 className="text-[24px] font-semibold tracking-[-0.025em] text-white sm:text-[28px]">
          Discussion
        </h2>
        <span className="font-mono text-[12px] tabular-nums text-[#737373]">
          {comments === undefined
            ? "..."
            : `${formatCount(comments.length)} ${pluralize(comments.length, "comment")}`}
        </span>
      </div>

      <div className="mt-6">
        {!isAuthenticated ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-[8px] border border-[#222222] bg-[#080808] p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-[14px] font-medium text-white">
                Have a take on this idea?
              </p>
              <p className="mt-1 text-[13px] text-[#737373]">
                Sign in to join the thread. One account, honest discussion.
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link to={signInHref}>Sign in to comment</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={submit}
            className="overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808] transition-colors focus-within:border-[#383838]"
          >
            <div className="flex items-center justify-between border-b border-[#181818] px-4 py-2.5 text-[12px]">
              <label htmlFor="comment-body" className="font-medium text-[#a1a1a1]">
                Add a comment
              </label>
              <span className="text-[#737373]">
                {profile ? `@${profile.username}` : "You"}
              </span>
            </div>
            <Textarea
              id="comment-body"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={MAX_LENGTH}
              placeholder="What's the strongest case for or against this idea?"
              aria-label="Write a comment"
              className="min-h-24 resize-y rounded-none border-0 bg-transparent px-4 py-3 text-[14px] leading-relaxed text-white focus-visible:border-0"
            />
            <div className="flex items-center justify-between gap-3 border-t border-[#181818] px-4 py-2.5">
              <span className="font-mono text-[11px] tabular-nums text-[#737373]">
                {content.length}/{MAX_LENGTH}
              </span>
              <Button
                type="submit"
                size="sm"
                disabled={posting || content.trim().length === 0}
              >
                {posting && <Loader2 className="size-3.5 animate-spin" />}
                Post comment
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="mt-8">
        {comments === undefined ? (
          <div className="divide-y divide-[#181818]" aria-hidden="true">
            {[0, 1].map((row) => (
              <div key={row} className="py-5">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-full bg-[#141414]" />
                  <div className="h-3 w-36 rounded bg-[#141414]" />
                </div>
                <div className="mt-4 h-3.5 w-full rounded bg-[#111111]" />
                <div className="mt-2 h-3.5 w-3/4 rounded bg-[#111111]" />
              </div>
            ))}
          </div>
        ) : comments.length === 0 ? (
          <div className="rounded-[8px] border border-[#181818] bg-[#080808] px-6 py-12 text-center">
            <p className="text-[16px] font-medium text-white">
              No comments yet.
            </p>
            <p className="mx-auto mt-1.5 max-w-xs text-[13px] text-[#737373]">
              Start the discussion. Share what works or what breaks.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#181818] border-t border-[#181818]">
            {comments.map((comment) => {
              const own = user?._id === comment.userId;
              const edited = comment.updatedAt - comment._creationTime > 1500;
              const isEditing = editingId === comment._id;

              return (
                <li key={comment._id} className="py-5 sm:py-6">
                  <div className="flex gap-3.5">
                    <Link
                      to={`/profile/${comment.author.username}`}
                      className="shrink-0"
                      aria-label={`@${comment.author.username}`}
                    >
                      <UserAvatar
                        name={comment.author.displayName}
                        image={comment.author.avatarUrl}
                        size="sm"
                      />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px]">
                        <Link
                          to={`/profile/${comment.author.username}`}
                          className="font-medium text-white transition-opacity hover:opacity-80"
                        >
                          {comment.author.displayName}
                        </Link>
                        <span className="text-[12px] text-[#737373]">
                          @{comment.author.username}
                        </span>
                        <span className="text-[#383838]" aria-hidden="true">
                          ·
                        </span>
                        <time
                          dateTime={new Date(
                            comment._creationTime,
                          ).toISOString()}
                          className="text-[12px] text-[#737373]"
                        >
                          {relativeTime(comment._creationTime)}
                        </time>
                        {edited && (
                          <span className="text-[11px] text-[#525252]">
                            (edited)
                          </span>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-3">
                          <Textarea
                            value={editContent}
                            onChange={(event) =>
                              setEditContent(event.target.value)
                            }
                            maxLength={MAX_LENGTH}
                            className="min-h-20 resize-y"
                            aria-label="Edit comment"
                          />
                          <div className="mt-2.5 flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => saveEdit(comment._id)}
                              disabled={savingEdit || !editContent.trim()}
                            >
                              {savingEdit && (
                                <Loader2 className="size-3 animate-spin" />
                              )}
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 whitespace-pre-line break-words text-[14.5px] leading-[1.65] text-[#e5e5e5]">
                          {comment.content}
                        </p>
                      )}

                      {!isEditing && (
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                          {own && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  startEdit(comment._id, comment.content)
                                }
                                className="inline-flex items-center gap-1.5 text-[12px] text-[#737373] transition-colors hover:text-white"
                              >
                                <Pencil className="size-3" aria-hidden="true" />
                                Edit
                              </button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-1.5 text-[12px] text-[#737373] transition-colors hover:text-[#e36d6d]"
                                  >
                                    <Trash2
                                      className="size-3"
                                      aria-hidden="true"
                                    />
                                    Delete
                                  </button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>
                                      Delete this comment?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This permanently removes it from the
                                      discussion. It cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Keep it</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="border-[#e36d6d]/50 bg-[#261515] text-[#e36d6d] hover:bg-[#e36d6d] hover:text-black"
                                      onClick={() =>
                                        deleteComment(comment._id)
                                      }
                                    >
                                      {deletingId === comment._id ? (
                                        <Loader2 className="size-3.5 animate-spin" />
                                      ) : null}
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </>
                          )}
                          {!own && isAuthenticated && (
                            <ReportDialog
                              targetType="comment"
                              targetId={comment._id}
                            />
                          )}
                          {!own && isAdmin && (
                            <button
                              type="button"
                              onClick={() => deleteComment(comment._id)}
                              disabled={deletingId === comment._id}
                              className="inline-flex items-center gap-1.5 text-[12px] text-[#737373] transition-colors hover:text-[#e36d6d]"
                            >
                              <Trash2 className="size-3" aria-hidden="true" />
                              Remove as moderator
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
