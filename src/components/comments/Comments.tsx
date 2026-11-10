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
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { errorMessage } from "@/lib/errors";
import { formatCount, pluralize, relativeTime } from "@/lib/format";
import { useMutation, useQuery } from "convex/react";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { toast } from "sonner";

const MAX_LENGTH = 1000;

export function Comments({ ideaId }: { ideaId: Id<"ideas"> }) {
  const { isAuthenticated, user } = useAuth();
  const { profile } = useProfile();
  const location = useLocation();
  const comments = useQuery(api.comments.list, { ideaId });
  const addComment = useMutation(api.comments.add);
  const editComment = useMutation(api.comments.edit);
  const removeComment = useMutation(api.comments.remove);

  const [content, setContent] = useState("");
  const [posting, setPosting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const returnTo = `${location.pathname}${location.search}#discussion`;
  const signInHref = `/auth?returnTo=${encodeURIComponent(returnTo)}`;
  const isAdmin = user?.role === "admin";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!content.trim() || posting) return;
    setPosting(true);
    try {
      await addComment({ ideaId, content: content.trim() });
      setContent("");
      toast("Comment posted.");
    } catch (error) {
      toast.error(errorMessage(error, "Your comment didn't post. Try again."));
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
      await editComment({
        commentId: id as Id<"comments">,
        content: editContent.trim(),
      });
      setEditingId(null);
      toast("Comment updated.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not update that comment."));
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteComment = async (id: string) => {
    setDeletingId(id);
    try {
      await removeComment({ commentId: id as Id<"comments"> });
      toast("Comment removed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not remove that comment."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id="discussion" className="scroll-mt-24">
      <div className="flex items-baseline gap-3">
        <h2 className="font-display text-[30px] leading-none tracking-[-0.01em]">
          Discussion
        </h2>
        <span className="text-[12px] tabular-nums text-muted-foreground">
          {comments === undefined
            ? "…"
            : `${formatCount(comments.length)} ${pluralize(comments.length, "comment")}`}
        </span>
      </div>

      <div className="mt-6">
        {!isAuthenticated ? (
          <div className="flex flex-col items-start justify-between gap-4 border border-border bg-card px-5 py-5 sm:flex-row sm:items-center">
            <p className="text-[13.5px] text-muted-foreground">
              Sign in to add your take. One account, one vote, honest arguments.
            </p>
            <Button asChild size="sm" className="h-9 px-4 shadow-none">
              <Link to={signInHref}>Sign in</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={MAX_LENGTH}
              placeholder="Add your take. What's the strongest case for or against this?"
              aria-label="Write a comment"
              className="min-h-24 resize-y border-border bg-card text-[14px] leading-relaxed shadow-none focus-visible:border-foreground/25 focus-visible:ring-0"
            />
            <div className="mt-2.5 flex items-center justify-between">
              <span className="text-[11px] tabular-nums text-muted-foreground">
                {profile ? `@${profile.username}` : "You"} ·{" "}
                {content.length}/{MAX_LENGTH}
              </span>
              <Button
                type="submit"
                size="sm"
                className="h-9 px-4 shadow-none"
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
          <div className="flex items-center justify-center border-t border-border py-12">
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          </div>
        ) : comments.length === 0 ? (
          <div className="border border-dashed border-border bg-card/40 px-6 py-12 text-center">
            <p className="text-[14px] font-medium">No comments yet.</p>
            <p className="mt-1.5 text-[13px] text-muted-foreground">
              Start the argument. The best pitch usually has the loudest thread.
            </p>
          </div>
        ) : (
          <ul className="border-t border-border">
            {comments.map((comment) => {
              const own = user?._id === comment.userId;
              const edited = comment.updatedAt - comment._creationTime > 1500;
              const isEditing = editingId === comment._id;

              return (
                <li
                  key={comment._id}
                  className="border-b border-border py-6 last:border-b-0"
                >
                  <div className="flex gap-3 sm:gap-4">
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
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <Link
                          to={`/profile/${comment.author.username}`}
                          className="text-[13px] font-medium transition-colors hover:text-foreground/70"
                        >
                          {comment.author.displayName}
                        </Link>
                        <span className="text-[11.5px] text-muted-foreground">
                          @{comment.author.username}
                        </span>
                        <span
                          className="size-[3px] rounded-full bg-border"
                          aria-hidden="true"
                        />
                        <time
                          dateTime={new Date(comment._creationTime).toISOString()}
                          className="text-[11.5px] text-muted-foreground"
                        >
                          {relativeTime(comment._creationTime)}
                        </time>
                        {edited && (
                          <span className="text-[11px] text-muted-foreground/80">
                            · edited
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
                            className="min-h-20 resize-y border-border bg-card text-[14px] shadow-none focus-visible:ring-0"
                            aria-label="Edit comment"
                          />
                          <div className="mt-2 flex items-center gap-2">
                            <Button
                              size="sm"
                              className="h-8 px-3 shadow-none"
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
                              className="h-8 px-3 text-muted-foreground shadow-none"
                              onClick={() => setEditingId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 whitespace-pre-line break-words text-[14px] leading-relaxed text-foreground/90">
                          {comment.content}
                        </p>
                      )}

                      {!isEditing && (
                        <div className="mt-3 flex items-center gap-4">
                          {own && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  startEdit(comment._id, comment.content)
                                }
                                className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-foreground"
                              >
                                <Pencil className="size-3" aria-hidden="true" />
                                Edit
                              </button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <button
                                    type="button"
                                    className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-destructive"
                                  >
                                    <Trash2
                                      className="size-3"
                                      aria-hidden="true"
                                    />
                                    Delete
                                  </button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="border-border bg-card shadow-none">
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
                                    <AlertDialogCancel className="shadow-none">
                                      Keep it
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-white shadow-none hover:bg-destructive/90"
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
                              className="inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-destructive"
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
