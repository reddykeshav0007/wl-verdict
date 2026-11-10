import { Button } from "@/components/ui/button";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useAuth } from "@/hooks/use-auth";
import { errorMessage } from "@/lib/errors";
import { formatCount, relativeTime } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { useMutation, useQuery } from "convex/react";
import {
  ArrowUpRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

const REASON_LABELS: Record<string, string> = {
  spam: "Spam or promotion",
  harassment: "Harassment or abuse",
  misleading: "Misleading or false",
  "off-topic": "Off-topic",
  other: "Something else",
};

export default function Admin() {
  usePageMeta({
    title: "Moderation — W/L",
    description: "Moderation tools for W/L.",
    path: "/admin",
  });

  const { user, isLoading } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tab, setTab] = useState<"reports" | "ideas">("reports");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const reports = useQuery(api.admin.listReports, isAdmin ? {} : "skip");
  const ideas = useQuery(api.admin.listIdeas, isAdmin ? {} : "skip");
  const setIdeaStatus = useMutation(api.admin.setIdeaStatus);
  const deleteComment = useMutation(api.admin.deleteComment);
  const resolveReport = useMutation(api.admin.resolveReport);

  if (isLoading) {
    return (
      <div className="mx-auto flex min-h-[55vh] w-full max-w-6xl items-center justify-center px-5">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <div className="max-w-md border border-border bg-card p-8">
          <ShieldAlert className="size-5 text-muted-foreground" />
          <h1 className="mt-5 font-display text-[30px] leading-tight tracking-[-0.01em]">
            Moderation is restricted
          </h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
            This area is limited to W/L moderators. Roles are assigned on the
            server and can&apos;t be granted from a profile.
          </p>
          <Button asChild variant="outline" className="mt-6 h-9 border-border shadow-none">
            <Link to="/">Back to the feed</Link>
          </Button>
        </div>
      </div>
    );
  }

  const openReports = reports?.length ?? 0;

  const toggleIdea = async (ideaId: Id<"ideas">, status: "published" | "hidden") => {
    setPendingId(ideaId);
    try {
      await setIdeaStatus({ ideaId, status });
      toast(status === "hidden" ? "Idea hidden." : "Idea restored.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not change that idea."));
    } finally {
      setPendingId(null);
    }
  };

  const removeComment = async (commentId: string) => {
    setPendingId(commentId);
    try {
      await deleteComment({ commentId: commentId as Id<"comments"> });
      toast("Comment removed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not remove that comment."));
    } finally {
      setPendingId(null);
    }
  };

  const closeReport = async (
    reportId: Id<"reports">,
    status: "resolved" | "dismissed",
  ) => {
    setPendingId(reportId);
    try {
      await resolveReport({ reportId, status });
      toast(status === "resolved" ? "Report resolved." : "Report dismissed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not update that report."));
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
      <p className="text-[10.5px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        Staff
      </p>
      <h1 className="mt-4 font-display text-[clamp(2.4rem,5vw,3.4rem)] leading-[0.98] tracking-[-0.02em]">
        Moderation
      </h1>
      <p className="mt-3 max-w-lg text-[13.5px] leading-relaxed text-muted-foreground">
        Review reports, hide ideas that break the rules, and remove comments that
        make the argument worse.
      </p>

      <div className="mt-8 flex items-center gap-1 border-b border-border" role="tablist">
        {[
          { value: "reports" as const, label: `Reports (${openReports})` },
          { value: "ideas" as const, label: "Ideas" },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "relative px-3 py-3 text-[13px] transition-colors",
              tab === item.value
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            {tab === item.value && (
              <span className="absolute inset-x-2 -bottom-px h-[1.5px] bg-foreground" />
            )}
          </button>
        ))}
      </div>

      {tab === "reports" ? (
        <div className="mt-6">
          {reports === undefined ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : reports.length === 0 ? (
            <div className="border border-dashed border-border bg-card/40 px-6 py-12 text-center">
              <p className="font-display text-[24px] leading-tight">
                No open reports.
              </p>
              <p className="mt-2 text-[13px] text-muted-foreground">
                The queue is clear. Enjoy it while it lasts.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {reports.map((report) => (
                <li key={report._id} className="border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                        <span className="text-foreground">
                          {REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                        <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
                        <span className="normal-case tracking-normal">
                          {relativeTime(report._creationTime)}
                        </span>
                        <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
                        <span className="normal-case tracking-normal">
                          reported by @{report.reporter.username}
                        </span>
                      </div>

                      {report.target ? (
                        <div className="mt-3">
                          <Link
                            to={report.target.href || "#"}
                            className="inline-flex items-center gap-1.5 text-[14px] font-medium transition-colors hover:text-foreground/70"
                          >
                            {report.target.label}
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                          <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-muted-foreground">
                            {report.target.excerpt}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-3 text-[12.5px] text-muted-foreground">
                          The reported content has already been removed.
                        </p>
                      )}

                      {report.details && (
                        <p className="mt-3 border-l-2 border-border pl-3 text-[12px] leading-relaxed text-muted-foreground">
                          {report.details}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {report.targetType === "idea" && report.target && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 border-border px-2.5 text-[11px] shadow-none"
                          disabled={pendingId === report.target.id}
                          onClick={() =>
                            toggleIdea(
                              report.target!.id as Id<"ideas">,
                              report.target!.removed ? "published" : "hidden",
                            )
                          }
                        >
                          {report.target.removed ? (
                            <Eye className="size-3" />
                          ) : (
                            <EyeOff className="size-3" />
                          )}
                          {report.target.removed ? "Restore" : "Hide idea"}
                        </Button>
                      )}
                      {report.targetType === "comment" && report.target && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 border-border px-2.5 text-[11px] text-destructive shadow-none"
                          disabled={pendingId === report.target.id}
                          onClick={() => removeComment(report.target!.id)}
                        >
                          <Trash2 className="size-3" />
                          Remove comment
                        </Button>
                      )}
                      <Button
                        size="sm"
                        className="h-8 px-2.5 text-[11px] shadow-none"
                        disabled={pendingId === report._id}
                        onClick={() => closeReport(report._id, "resolved")}
                      >
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-[11px] text-muted-foreground shadow-none"
                        disabled={pendingId === report._id}
                        onClick={() => closeReport(report._id, "dismissed")}
                      >
                        Dismiss
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="mt-6">
          {ideas === undefined ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : ideas.length === 0 ? (
            <div className="border border-dashed border-border bg-card/40 px-6 py-12 text-center">
              <p className="font-display text-[24px] leading-tight">No ideas yet.</p>
            </div>
          ) : (
            <ul>
              {ideas.map((idea) => (
                <li
                  key={idea._id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.14em] text-muted-foreground">
                      <span>{idea.category}</span>
                      <span className="size-[3px] rounded-full bg-border" aria-hidden="true" />
                      <span className="normal-case tracking-normal">
                        @{idea.author.username}
                      </span>
                      {idea.status === "hidden" && (
                        <span className="border border-border px-1.5 py-0.5 text-[9px] normal-case tracking-normal">
                          Hidden
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/idea/${idea.slug}`}
                      className="mt-1.5 block truncate text-[14.5px] font-medium transition-colors hover:text-foreground/70"
                    >
                      {idea.title}
                    </Link>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      <span className="text-win">W {formatCount(idea.wVotes)}</span>
                      <span className="mx-1">·</span>
                      <span className="text-lose">L {formatCount(idea.lVotes)}</span>
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 border-border px-2.5 text-[11px] shadow-none"
                      disabled={pendingId === idea._id}
                      onClick={() =>
                        toggleIdea(
                          idea._id,
                          idea.status === "published" ? "hidden" : "published",
                        )
                      }
                    >
                      {pendingId === idea._id ? (
                        <Loader2 className="size-3 animate-spin" />
                      ) : idea.status === "published" ? (
                        <EyeOff className="size-3" />
                      ) : (
                        <Eye className="size-3" />
                      )}
                      {idea.status === "published" ? "Hide" : "Restore"}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
