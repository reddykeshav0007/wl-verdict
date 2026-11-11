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

type Pending = {
  id: string;
  action: "status" | "feature" | "comment" | "report";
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
  const [pending, setPending] = useState<Pending | null>(null);

  const reports = useQuery(api.admin.listReports, isAdmin ? {} : "skip");
  const ideas = useQuery(api.admin.listIdeas, isAdmin ? {} : "skip");
  const setIdeaStatus = useMutation(api.admin.setIdeaStatus);
  const setFeatured = useMutation(api.admin.setFeatured);
  const deleteComment = useMutation(api.admin.deleteComment);
  const resolveReport = useMutation(api.admin.resolveReport);

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-5 py-12 sm:px-8">
        <div className="h-2 w-24 animate-pulse bg-muted" />
        <div className="mt-8 h-12 w-2/3 animate-pulse bg-muted" />
        <div className="mt-10 space-y-4">
          {[0, 1, 2].map((row) => (
            <div key={row} className="border-t border-border pt-5">
              <div className="h-2 w-40 animate-pulse bg-muted" />
              <div className="mt-3 h-4 w-3/4 animate-pulse bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto w-full max-w-[1000px] px-5 py-20 sm:px-8">
        <p
          className="font-serif text-[88px] italic leading-none text-border"
          aria-hidden="true"
        >
          /
        </p>
        <p className="eyebrow mt-6 text-foreground/55">Staff only</p>
        <h1 className="mt-3 flex max-w-xl items-start gap-3 font-display text-[clamp(2.4rem,6vw,3.9rem)] font-extrabold leading-[0.98] tracking-[-0.05em]">
          <ShieldAlert className="mt-2 size-7 shrink-0 text-muted-foreground" />
          Moderation is restricted.
        </h1>
        <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
          This area is limited to W/L moderators. Roles are assigned on the
          server and can&apos;t be granted from a profile.
        </p>
        <Button asChild variant="outline" className="mt-8 h-10">
          <Link to="/">Back to the ledger</Link>
        </Button>
      </div>
    );
  }

  const openReports = reports?.length ?? 0;

  const toggleIdea = async (
    ideaId: Id<"ideas">,
    status: "published" | "hidden",
  ) => {
    setPending({ id: ideaId, action: "status" });
    try {
      await setIdeaStatus({ ideaId, status });
      toast(status === "hidden" ? "Idea hidden." : "Idea restored.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not change that idea."));
    } finally {
      setPending(null);
    }
  };

  const toggleFeatured = async (ideaId: Id<"ideas">, featured: boolean) => {
    setPending({ id: ideaId, action: "feature" });
    try {
      await setFeatured({ ideaId, featured });
      toast(featured ? "Idea featured." : "Idea removed from Featured.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not update the featured shelf."));
    } finally {
      setPending(null);
    }
  };

  const removeComment = async (commentId: string) => {
    setPending({ id: commentId, action: "comment" });
    try {
      await deleteComment({ commentId: commentId as Id<"comments"> });
      toast("Comment removed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not remove that comment."));
    } finally {
      setPending(null);
    }
  };

  const closeReport = async (
    reportId: Id<"reports">,
    status: "resolved" | "dismissed",
  ) => {
    setPending({ id: reportId, action: "report" });
    try {
      await resolveReport({ reportId, status });
      toast(status === "resolved" ? "Report resolved." : "Report dismissed.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not update that report."));
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 py-9 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-foreground">
            The ledger
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Staff</span>
        </div>
        <span>Server-authorized</span>
      </div>

      <header className="mt-9 grid gap-6 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-foreground/55">The back office</p>
          <h1 className="mt-3 font-display text-[clamp(2.7rem,6vw,4.4rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
            The moderation
            <br />
            desk.
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pb-1 lg:justify-end">
          <div>
            <p className="text-[8.5px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Open reports
            </p>
            <p className="mt-1 font-display text-[24px] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
              {reports === undefined ? "—" : openReports}
            </p>
          </div>
          <span className="hidden h-8 w-px bg-border sm:block" />
          <p className="max-w-[14rem] text-[10.5px] leading-relaxed text-muted-foreground">
            Reports are private. Actions are logged against the moderator role.
          </p>
        </div>
      </header>

      <div className="mt-6 flex items-center gap-6 border-b border-border" role="tablist">
        {[
          { value: "reports" as const, label: "Reports", count: openReports },
          {
            value: "ideas" as const,
            label: "Ideas",
            count: ideas?.length ?? 0,
          },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "relative flex items-baseline gap-2 px-1 py-3 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
              tab === item.value
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            <span className="text-[9px] tabular-nums text-muted-foreground">
              {item.value === "reports" && reports === undefined
                ? "…"
                : item.count}
            </span>
            {tab === item.value && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-foreground" />
            )}
          </button>
        ))}
      </div>

      {tab === "reports" ? (
        <div className="mt-2">
          {reports === undefined ? (
            <div className="space-y-0" aria-hidden="true">
              {[0, 1].map((row) => (
                <div key={row} className="border-b border-border py-6">
                  <div className="h-2 w-40 animate-pulse bg-muted" />
                  <div className="mt-3 h-4 w-2/3 animate-pulse bg-muted" />
                </div>
              ))}
            </div>
          ) : reports.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p
                className="font-serif text-[42px] italic leading-none text-border"
                aria-hidden="true"
              >
                0
              </p>
              <p className="mt-4 font-display text-[24px] font-semibold tracking-[-0.04em]">
                No open reports.
              </p>
              <p className="mt-2 text-[12.5px] text-muted-foreground">
                The queue is clear. Enjoy it while it lasts.
              </p>
            </div>
          ) : (
            <ul>
              {reports.map((report) => (
                <li
                  key={report._id}
                  className="border-b border-border py-6 first:border-t"
                >
                  <div className="flex flex-wrap items-start justify-between gap-5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[8.5px] font-medium uppercase tracking-[0.14em]">
                        <span className="border-l-2 border-lose pl-2 text-foreground">
                          {REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                        <span className="text-muted-foreground">
                          {relativeTime(report._creationTime)}
                        </span>
                        <span className="text-border" aria-hidden="true">
                          /
                        </span>
                        <span className="text-muted-foreground">
                          reported by @{report.reporter.username}
                        </span>
                      </div>

                      {report.target ? (
                        <div className="mt-3">
                          <Link
                            to={report.target.href || "#"}
                            className="group inline-flex items-center gap-1.5 font-display text-[16px] font-semibold tracking-[-0.025em] transition-colors hover:text-foreground/70"
                          >
                            {report.target.label}
                            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </Link>
                          <p className="mt-1 line-clamp-2 max-w-2xl text-[12px] leading-relaxed text-muted-foreground">
                            {report.target.excerpt}
                          </p>
                        </div>
                      ) : (
                        <p className="mt-3 text-[12px] text-muted-foreground">
                          The reported content has already been removed.
                        </p>
                      )}

                      {report.details && (
                        <p className="mt-3 max-w-2xl border-l-2 border-border pl-3 text-[11.5px] leading-relaxed text-muted-foreground">
                          {report.details}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      {report.targetType === "idea" && report.target && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 px-2.5 text-[10px]"
                          disabled={pending?.id === report.target.id}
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
                          className="h-8 gap-1.5 px-2.5 text-[10px] text-destructive"
                          disabled={pending?.id === report.target.id}
                          onClick={() => removeComment(report.target!.id)}
                        >
                          <Trash2 className="size-3" />
                          Remove comment
                        </Button>
                      )}
                      <Button
                        size="sm"
                        className="h-8 px-2.5 text-[10px]"
                        disabled={pending?.id === report._id}
                        onClick={() => closeReport(report._id, "resolved")}
                      >
                        {pending?.id === report._id &&
                        pending.action === "report" ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : null}
                        Resolve
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2.5 text-[10px] text-muted-foreground"
                        disabled={pending?.id === report._id}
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
        <div className="mt-2">
          {ideas === undefined ? (
            <div className="space-y-0" aria-hidden="true">
              {[0, 1, 2].map((row) => (
                <div key={row} className="border-b border-border py-5">
                  <div className="h-2 w-40 animate-pulse bg-muted" />
                  <div className="mt-3 h-4 w-2/3 animate-pulse bg-muted" />
                </div>
              ))}
            </div>
          ) : ideas.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p className="font-display text-[24px] font-semibold tracking-[-0.04em]">
                No ideas yet.
              </p>
            </div>
          ) : (
            <ul>
              {ideas.map((idea) => (
                <li
                  key={idea._id}
                  className="border-b border-border py-5 first:border-t"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[8.5px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                        <span>{idea.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="normal-case tracking-normal">
                          @{idea.author.username}
                        </span>
                        {idea.featured && (
                          <span className="inline-flex items-center gap-1 border border-ochre/40 px-1.5 py-0.5 text-[8px] text-ochre">
                            <span className="size-1 bg-ochre" aria-hidden="true" />
                            Featured
                          </span>
                        )}
                        {idea.status === "hidden" && (
                          <span className="border border-border px-1.5 py-0.5 text-[8px] normal-case tracking-normal">
                            Hidden
                          </span>
                        )}
                      </div>
                      <Link
                        to={`/idea/${idea.slug}`}
                        className="mt-2 block font-display text-[16px] font-semibold leading-[1.25] tracking-[-0.025em] transition-colors hover:text-foreground/70"
                      >
                        {idea.title}
                      </Link>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-3">
                      <span className="text-[10px] tabular-nums">
                        <span className="text-win">
                          W {formatCount(idea.wVotes)}
                        </span>
                        <span className="mx-1 text-border">/</span>
                        <span className="text-lose">
                          L {formatCount(idea.lVotes)}
                        </span>
                      </span>
                      <Button
                        variant={idea.featured ? "secondary" : "outline"}
                        size="sm"
                        className={cn(
                          "h-8 gap-1.5 px-2.5 text-[10px]",
                          idea.featured && "border border-ochre/35 text-ochre",
                        )}
                        disabled={pending?.id === idea._id}
                        onClick={() => toggleFeatured(idea._id, !idea.featured)}
                      >
                        {pending?.id === idea._id &&
                        pending.action === "feature" ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : (
                          <span
                            className={cn(
                              "size-1.5",
                              idea.featured ? "bg-ochre" : "bg-border",
                            )}
                            aria-hidden="true"
                          />
                        )}
                        {idea.featured ? "Unfeature" : "Feature"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 px-2.5 text-[10px]"
                        disabled={pending?.id === idea._id}
                        onClick={() =>
                          toggleIdea(
                            idea._id,
                            idea.status === "published" ? "hidden" : "published",
                          )
                        }
                      >
                        {pending?.id === idea._id &&
                        pending.action === "status" ? (
                          <Loader2 className="size-3 animate-spin" />
                        ) : idea.status === "published" ? (
                          <EyeOff className="size-3" />
                        ) : (
                          <Eye className="size-3" />
                        )}
                        {idea.status === "published" ? "Hide" : "Restore"}
                      </Button>
                    </div>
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
