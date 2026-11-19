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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, notifyLedgerChanged } from "@/lib/api";
import { formatCount, formatDate, relativeTime } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  ArrowUpRight,
  Ban,
  Check,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

type AdminTab = "reports" | "ideas" | "comments" | "users" | "logs";

type AdminStats = {
  totalIdeas: number;
  publishedIdeas: number;
  hiddenIdeas: number;
  removedIdeas: number;
  featuredIdeas: number;
  totalVotes: number;
  totalComments: number;
  removedComments: number;
  openReports: number;
  totalUsers: number;
  suspendedUsers: number;
  auditEvents24h: number;
};

type AdminReport = {
  id: string;
  createdAt: string;
  reason: string;
  details: string | null;
  status: "open" | "resolved" | "dismissed";
  resolvedBy: string | null;
  resolvedAt: string | null;
  targetType: "idea" | "comment" | "user";
  targetId: string;
  reporter: {
    clerkUserId: string;
    username: string;
    displayName: string;
  };
  target: {
    id: string;
    label: string;
    excerpt: string;
    href?: string;
    status: string;
    removed?: boolean;
  } | null;
};

type AdminIdea = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  category: string;
  status: "published" | "hidden" | "removed";
  featured: boolean;
  featuredAt: string | null;
  wVotes: number;
  lVotes: number;
  commentCount: number;
  deletedAt: string | null;
  createdAt: string;
  author: {
    clerkUserId: string;
    username: string;
    displayName: string;
    status: "active" | "suspended";
  };
};

type AdminComment = {
  id: string;
  ideaId: string;
  ideaTitle: string;
  ideaSlug: string;
  content: string;
  status: "published" | "removed";
  deletedAt: string | null;
  deletedBy: string | null;
  createdAt: string;
  author: {
    clerkUserId: string;
    username: string;
    displayName: string;
    status: "active" | "suspended";
  };
};

type AdminUser = {
  clerkUserId: string;
  email: string | null;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
  suspendedAt: string | null;
  suspendedReason: string | null;
  createdAt: string;
  ideasCount: number;
  votesCount: number;
  commentsCount: number;
};

type AdminAuditLog = {
  id: string;
  actorClerkUserId: string;
  actorUsername: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

const REASON_LABELS: Record<string, string> = {
  spam: "Spam or promotion",
  harassment: "Harassment or abuse",
  misleading: "Misleading or false",
  "off-topic": "Off-topic",
  other: "Something else",
};

const ACTION_LABELS: Record<string, string> = {
  "idea.hide": "Hid idea",
  "idea.restore": "Restored idea",
  "idea.remove": "Removed idea",
  "idea.feature": "Featured idea",
  "idea.unfeature": "Unfeatured idea",
  "comment.remove": "Removed comment",
  "comment.restore": "Restored comment",
  "report.resolve": "Resolved report",
  "report.dismiss": "Dismissed report",
  "user.suspend": "Suspended user",
  "user.restore": "Restored user",
};

const toMs = (iso: string) => Date.parse(iso);

function StatusTag({
  tone,
  children,
}: {
  tone: "win" | "lose" | "ochre" | "neutral";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em]",
        tone === "win" && "border-win/35 bg-win-soft/70 text-win",
        tone === "lose" && "border-lose/35 bg-lose-soft/70 text-lose",
        tone === "ochre" && "border-ochre/40 bg-ochre/10 text-ochre",
        tone === "neutral" && "border-border bg-secondary/50 text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function StatTile({
  label,
  value,
  detail,
  accent,
  borderedLeft,
}: {
  label: string;
  value: string;
  detail: string;
  accent?: "win" | "lose" | "ochre";
  borderedLeft?: boolean;
}) {
  return (
    <div
      className={cn(
        "px-4 py-5 sm:px-5",
        borderedLeft && "border-l border-border",
      )}
    >
      <p className="text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <p
        className={cn(
          "mt-2 font-display text-[28px] font-extrabold leading-none tracking-[-0.045em] tabular-nums",
          accent === "win" && "text-win",
          accent === "lose" && "text-lose",
          accent === "ochre" && "text-ochre",
        )}
      >
        {value}
      </p>
      <p className="mt-1.5 text-[10px] text-muted-foreground">{detail}</p>
    </div>
  );
}

export default function Admin() {
  usePageMeta({
    title: "Moderation — W/L",
    description: "Server-authorized moderation console for W/L.",
    path: "/admin",
  });

  const { user, isAuthenticated, isLoading, adminConfigured, getToken } =
    useAuth();
  const [tab, setTab] = useState<AdminTab>("reports");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [authCheck, setAuthCheck] = useState<{
    key: string;
    denied: string | null;
  } | null>(null);
  const [manualDenied, setManualDenied] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const authKey = isAuthenticated
    ? (user?._id ?? "__signed_in__")
    : "__anon__";
  const bootstrapping =
    isLoading || (isAuthenticated && adminConfigured && authCheck?.key !== authKey);
  const serverDenied =
    !isLoading && !adminConfigured
      ? "Administration is currently locked. The moderation panel remains inaccessible until an initial administrator is configured on the server."
      : !isLoading && !isAuthenticated
        ? "Sign in with an administrator account."
        : manualDenied ?? (authCheck?.key === authKey ? authCheck.denied : null);

  // Filters & queries
  const [reportStatus, setReportStatus] = useState<
    "open" | "resolved" | "dismissed" | "all"
  >("open");
  const [reportTargetType, setReportTargetType] = useState<
    "all" | "idea" | "comment" | "user"
  >("all");
  const [reports, setReports] = useState<AdminReport[]>([]);

  const [ideaStatus, setIdeaStatus] = useState<
    "all" | "published" | "hidden" | "removed"
  >("all");
  const [ideaSearch, setIdeaSearch] = useState("");
  const [ideas, setIdeas] = useState<AdminIdea[]>([]);

  const [commentStatus, setCommentStatus] = useState<
    "all" | "published" | "removed"
  >("all");
  const [commentSearch, setCommentSearch] = useState("");
  const [comments, setComments] = useState<AdminComment[]>([]);

  const [userStatus, setUserStatus] = useState<"all" | "active" | "suspended">(
    "all",
  );
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);

  const [logAction, setLogAction] = useState("all");
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);

  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Confirmation dialogs
  const [confirmRemoveIdea, setConfirmRemoveIdea] = useState<AdminIdea | null>(
    null,
  );
  const [confirmRemoveComment, setConfirmRemoveComment] =
    useState<AdminComment | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<{
    clerkUserId: string;
    username: string;
  } | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  const loadStats = useCallback(async () => {
    const data = await apiJson<AdminStats>("/api/admin/stats", { getToken });
    setStats(data);
    return data;
  }, [getToken]);

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams({
      status: reportStatus,
      targetType: reportTargetType,
    });
    const data = await apiJson<{ reports: AdminReport[] }>(
      `/api/admin/reports?${params}`,
      { getToken },
    );
    setReports(data.reports);
  }, [getToken, reportStatus, reportTargetType]);

  const loadIdeas = useCallback(async () => {
    const params = new URLSearchParams({ status: ideaStatus });
    if (ideaSearch.trim()) params.set("search", ideaSearch.trim());
    const data = await apiJson<{ ideas: AdminIdea[] }>(
      `/api/admin/ideas?${params}`,
      { getToken },
    );
    setIdeas(data.ideas);
  }, [getToken, ideaStatus, ideaSearch]);

  const loadComments = useCallback(async () => {
    const params = new URLSearchParams({ status: commentStatus });
    if (commentSearch.trim()) params.set("search", commentSearch.trim());
    const data = await apiJson<{ comments: AdminComment[] }>(
      `/api/admin/comments?${params}`,
      { getToken },
    );
    setComments(data.comments);
  }, [getToken, commentStatus, commentSearch]);

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({ status: userStatus });
    if (userSearch.trim()) params.set("search", userSearch.trim());
    const data = await apiJson<{ users: AdminUser[] }>(
      `/api/admin/users?${params}`,
      { getToken },
    );
    setUsers(data.users);
  }, [getToken, userStatus, userSearch]);

  const loadLogs = useCallback(async () => {
    const params = new URLSearchParams();
    if (logAction !== "all") params.set("action", logAction);
    const data = await apiJson<{ logs: AdminAuditLog[] }>(
      `/api/admin/audit-logs?${params}`,
      { getToken },
    );
    setLogs(data.logs);
  }, [getToken, logAction]);

  const refreshActive = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadStats(),
        tab === "reports"
          ? loadReports()
          : tab === "ideas"
            ? loadIdeas()
            : tab === "comments"
              ? loadComments()
              : tab === "users"
                ? loadUsers()
                : loadLogs(),
      ]);
      setManualDenied(null);
    } catch (err) {
      setManualDenied(
        err instanceof Error
          ? err.message
          : "Forbidden: administrator privileges required.",
      );
    } finally {
      setRefreshing(false);
    }
  }, [
    tab,
    loadStats,
    loadReports,
    loadIdeas,
    loadComments,
    loadUsers,
    loadLogs,
  ]);

  // Verify authorization strictly via /api/admin/stats on mount/auth change
  useEffect(() => {
    if (isLoading || !isAuthenticated || !adminConfigured) return;

    let cancelled = false;
    apiJson<AdminStats>("/api/admin/stats", { getToken })
      .then((data) => {
        if (cancelled) return;
        setStats(data);
        setManualDenied(null);
        setAuthCheck({ key: authKey, denied: null });
      })
      .catch((err) => {
        if (cancelled) return;
        setAuthCheck({
          key: authKey,
          denied:
            err instanceof Error
              ? err.message
              : "Forbidden: administrator privileges required.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [isLoading, isAuthenticated, adminConfigured, authKey, getToken]);

  // Fetch data for active tab whenever authorized & tab/filters change
  useEffect(() => {
    if (bootstrapping || serverDenied || !isAuthenticated || !adminConfigured) return;
    const timer = setTimeout(() => {
      void (tab === "reports"
        ? loadReports()
        : tab === "ideas"
          ? loadIdeas()
          : tab === "comments"
            ? loadComments()
            : tab === "users"
              ? loadUsers()
              : loadLogs()
      ).catch((err) => {
        toast.error(
          err instanceof Error ? err.message : "Failed to load admin queue.",
        );
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [
    bootstrapping,
    serverDenied,
    isAuthenticated,
    adminConfigured,
    tab,
    loadReports,
    loadIdeas,
    loadComments,
    loadUsers,
    loadLogs,
  ]);

  const runAction = async (
    key: string,
    fn: () => Promise<void>,
    successMessage: string,
  ) => {
    setBusyKey(key);
    try {
      await fn();
      notifyLedgerChanged();
      await Promise.all([
        loadStats(),
        tab === "reports"
          ? loadReports()
          : tab === "ideas"
            ? loadIdeas()
            : tab === "comments"
              ? loadComments()
              : tab === "users"
                ? loadUsers()
                : loadLogs(),
      ]);
      toast.success(successMessage);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Moderation action failed.",
      );
    } finally {
      setBusyKey(null);
    }
  };

  if (isLoading || bootstrapping) {
    return (
      <div className="mx-auto w-full max-w-[1120px] px-5 py-12 sm:px-8">
        <div className="h-2 w-24 animate-pulse bg-muted" />
        <div className="mt-8 h-12 w-2/3 animate-pulse bg-muted" />
        <div className="mt-10 grid grid-cols-2 border-y border-border sm:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="p-5">
              <div className="h-2 w-20 animate-pulse bg-muted" />
              <div className="mt-3 h-7 w-14 animate-pulse bg-muted" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (serverDenied || user?.role !== "admin") {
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
          <ShieldAlert className="mt-2 size-7 shrink-0 text-lose" />
          Moderation is restricted.
        </h1>
        <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-muted-foreground">
          {serverDenied ||
            "This area is restricted to server-verified W/L administrators."}
        </p>
        {isAuthenticated && user?._id && (
          <div className="mt-5 flex max-w-lg flex-wrap items-center justify-between gap-3 border border-border bg-card px-4 py-3 text-[12px] text-muted-foreground">
            <span>
              Your Clerk user ID:{" "}
              <code className="font-mono text-foreground">{user._id}</code>
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(user._id!);
                toast.success("Clerk user ID copied.");
              }}
              className="border border-border px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-foreground transition-colors hover:bg-secondary"
            >
              Copy
            </button>
          </div>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          {!isAuthenticated && (
            <Button asChild className="h-10">
              <Link to="/auth?returnTo=%2Fadmin">Sign in</Link>
            </Button>
          )}
          <Button asChild variant="outline" className="h-10">
            <Link to="/">Back to the ledger</Link>
          </Button>
        </div>
      </div>
    );
  }

  const openReportsCount = stats?.openReports ?? 0;

  return (
    <div className="mx-auto w-full max-w-[1120px] px-5 py-9 sm:px-8 sm:py-12">
      {/* Top breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-foreground">
            The ledger
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-foreground">Moderation</span>
        </div>
        <div className="flex items-center gap-4">
          <span>@{user?.username ?? "admin"} · Server-authorized</span>
          <button
            type="button"
            onClick={() => void refreshActive()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw
              className={cn("size-3", refreshing && "animate-spin")}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Editorial header */}
      <header className="mt-8 grid gap-6 border-b border-border pb-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="eyebrow text-foreground/55">The back office</p>
          <h1 className="mt-3 font-display text-[clamp(2.5rem,5.6vw,4.1rem)] font-extrabold leading-[0.94] tracking-[-0.055em]">
            Moderation console.
          </h1>
        </div>
        <p className="max-w-xs text-[11.5px] leading-relaxed text-muted-foreground lg:text-right">
          Every moderation decision is verified on the server and recorded in
          the permanent admin activity log.
        </p>
      </header>

      {/* Platform statistics grid */}
      <section aria-label="Platform statistics" className="border-b border-border">
        <div className="grid grid-cols-2 sm:grid-cols-4">
          <StatTile
            label="Published ideas"
            value={stats ? formatCount(stats.publishedIdeas) : "—"}
            detail={
              stats
                ? `${stats.featuredIdeas} featured · ${stats.hiddenIdeas} hidden · ${stats.removedIdeas} removed`
                : "Loading…"
            }
            accent="win"
          />
          <StatTile
            label="Verdicts & comments"
            value={stats ? formatCount(stats.totalVotes) : "—"}
            detail={
              stats
                ? `${formatCount(stats.totalComments)} comments · ${stats.removedComments} removed`
                : "Loading…"
            }
            borderedLeft
          />
          <StatTile
            label="Open reports"
            value={stats ? formatCount(openReportsCount) : "—"}
            detail={
              openReportsCount === 0
                ? "Queue clear"
                : "Awaiting moderator review"
            }
            accent={openReportsCount > 0 ? "lose" : undefined}
            borderedLeft
          />
          <StatTile
            label="Accounts & audit"
            value={stats ? formatCount(stats.totalUsers) : "—"}
            detail={
              stats
                ? `${stats.suspendedUsers} suspended · ${stats.auditEvents24h} actions (24h)`
                : "Loading…"
            }
            borderedLeft
          />
        </div>
      </section>

      {/* Navigation tabs */}
      <div
        className="no-scrollbar mt-6 flex items-center gap-6 overflow-x-auto border-b border-border"
        role="tablist"
        aria-label="Moderation sections"
      >
        {[
          {
            value: "reports" as const,
            label: "Reports",
            count: openReportsCount,
            highlight: openReportsCount > 0,
          },
          {
            value: "ideas" as const,
            label: "Ideas",
            count: stats?.totalIdeas ?? 0,
          },
          {
            value: "comments" as const,
            label: "Comments",
            count: (stats?.totalComments ?? 0) + (stats?.removedComments ?? 0),
          },
          {
            value: "users" as const,
            label: "Users",
            count: stats?.totalUsers ?? 0,
          },
          {
            value: "logs" as const,
            label: "Activity log",
            count: stats?.auditEvents24h ?? 0,
          },
        ].map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            onClick={() => setTab(item.value)}
            className={cn(
              "relative flex shrink-0 items-baseline gap-2 px-1 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
              tab === item.value
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
            <span
              className={cn(
                "text-[9.5px] tabular-nums",
                item.highlight ? "text-lose" : "text-muted-foreground",
              )}
            >
              {formatCount(item.count)}
            </span>
            {tab === item.value && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-foreground" />
            )}
          </button>
        ))}
      </div>

      {/* -------------------- TAB 1: REPORTS -------------------- */}
      {tab === "reports" && (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["open", "resolved", "dismissed", "all"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setReportStatus(s)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                    reportStatus === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "idea", "comment", "user"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setReportTargetType(t)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                    reportTargetType === t
                      ? "border-foreground/50 bg-secondary text-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t === "all" ? "All targets" : `${t}s`}
                </button>
              ))}
            </div>
          </div>

          {reports.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p
                className="font-serif text-[40px] italic leading-none text-border"
                aria-hidden="true"
              >
                0
              </p>
              <p className="mt-4 font-display text-[22px] font-semibold tracking-[-0.03em]">
                No matching reports.
              </p>
              <p className="mt-1.5 text-[12.5px] text-muted-foreground">
                The moderation queue for this filter is clear.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border border-b border-border">
              {reports.map((report) => (
                <li key={report.id} className="py-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[9.5px] uppercase tracking-[0.14em]">
                        <StatusTag
                          tone={
                            report.status === "open"
                              ? "lose"
                              : report.status === "resolved"
                                ? "win"
                                : "neutral"
                          }
                        >
                          {report.status}
                        </StatusTag>
                        <StatusTag tone="neutral">{report.targetType}</StatusTag>
                        <span className="font-semibold text-foreground">
                          {REASON_LABELS[report.reason] ?? report.reason}
                        </span>
                        <span className="text-muted-foreground">
                          · {relativeTime(toMs(report.createdAt))} · by @
                          {report.reporter.username}
                        </span>
                      </div>

                      {report.target ? (
                        <div className="mt-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {report.target.href ? (
                              <Link
                                to={report.target.href}
                                className="inline-flex items-center gap-1 font-display text-[16px] font-semibold tracking-[-0.02em] hover:underline"
                              >
                                {report.target.label}
                                <ArrowUpRight className="size-3.5" />
                              </Link>
                            ) : (
                              <span className="font-display text-[16px] font-semibold">
                                {report.target.label}
                              </span>
                            )}
                            <StatusTag
                              tone={
                                report.target.removed
                                  ? "lose"
                                  : report.target.status === "published" ||
                                      report.target.status === "active"
                                    ? "win"
                                    : "neutral"
                              }
                            >
                              {report.target.status}
                            </StatusTag>
                          </div>
                          {report.target.excerpt && (
                            <p className="mt-1 line-clamp-2 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
                              {report.target.excerpt}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2 text-[12px] text-muted-foreground">
                          Target record ({report.targetId}) is no longer present.
                        </p>
                      )}

                      {report.details && (
                        <p className="mt-2.5 max-w-2xl border border-border bg-card px-3 py-2 text-[12px] text-foreground/85">
                          Reporter note: {report.details}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {report.targetType === "idea" &&
                        report.target &&
                        report.target.status !== "removed" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1.5 px-2.5 text-[10.5px]"
                            disabled={busyKey === `idea:${report.target.id}`}
                            onClick={() =>
                              void runAction(
                                `idea:${report.target!.id}`,
                                () =>
                                  apiJson(
                                    `/api/admin/ideas/${report.target!.id}/status`,
                                    {
                                      method: "PATCH",
                                      getToken,
                                      body: {
                                        status:
                                          report.target!.status === "published"
                                            ? "hidden"
                                            : "published",
                                      },
                                    },
                                  ),
                                report.target!.status === "published"
                                  ? "Idea hidden."
                                  : "Idea restored.",
                              )
                            }
                          >
                            {report.target.status === "published" ? (
                              <>
                                <EyeOff className="size-3" />
                                Hide idea
                              </>
                            ) : (
                              <>
                                <Eye className="size-3" />
                                Restore idea
                              </>
                            )}
                          </Button>
                        )}

                      {report.targetType === "comment" && report.target && (
                        <Button
                          variant="outline"
                          size="sm"
                          className={cn(
                            "h-8 gap-1.5 px-2.5 text-[10.5px]",
                            report.target.status === "published" &&
                              "text-lose hover:text-lose",
                          )}
                          disabled={busyKey === `comment:${report.target.id}`}
                          onClick={() =>
                            void runAction(
                              `comment:${report.target!.id}`,
                              () =>
                                apiJson(
                                  `/api/admin/comments/${report.target!.id}/status`,
                                  {
                                    method: "PATCH",
                                    getToken,
                                    body: {
                                      status:
                                        report.target!.status === "published"
                                          ? "removed"
                                          : "published",
                                    },
                                  },
                                ),
                              report.target!.status === "published"
                                ? "Comment removed."
                                : "Comment restored.",
                            )
                          }
                        >
                          {report.target.status === "published" ? (
                            <>
                              <Trash2 className="size-3" />
                              Remove comment
                            </>
                          ) : (
                            <>
                              <RotateCcw className="size-3" />
                              Restore comment
                            </>
                          )}
                        </Button>
                      )}

                      {report.targetType === "user" &&
                        report.target &&
                        report.target.id !== user?._id && (
                          <Button
                            variant="outline"
                            size="sm"
                            className={cn(
                              "h-8 gap-1.5 px-2.5 text-[10.5px]",
                              report.target.status === "active" &&
                                "text-lose hover:text-lose",
                            )}
                            disabled={busyKey === `user:${report.target.id}`}
                            onClick={() => {
                              if (report.target!.status === "active") {
                                setSuspendReason("");
                                setSuspendTarget({
                                  clerkUserId: report.target!.id,
                                  username: report.target!.label,
                                });
                              } else {
                                void runAction(
                                  `user:${report.target!.id}`,
                                  () =>
                                    apiJson(
                                      `/api/admin/users/${encodeURIComponent(report.target!.id)}/status`,
                                      {
                                        method: "PATCH",
                                        getToken,
                                        body: { status: "active" },
                                      },
                                    ),
                                  "User account restored.",
                                );
                              }
                            }}
                          >
                            {report.target.status === "active" ? (
                              <>
                                <Ban className="size-3" />
                                Suspend user
                              </>
                            ) : (
                              <>
                                <UserCheck className="size-3" />
                                Restore user
                              </>
                            )}
                          </Button>
                        )}

                      {report.status === "open" && (
                        <>
                          <Button
                            size="sm"
                            className="h-8 gap-1 px-3 text-[10.5px]"
                            disabled={busyKey === `report:${report.id}`}
                            onClick={() =>
                              void runAction(
                                `report:${report.id}`,
                                () =>
                                  apiJson(`/api/admin/reports/${report.id}`, {
                                    method: "PATCH",
                                    getToken,
                                    body: { status: "resolved" },
                                  }),
                                "Report marked resolved.",
                              )
                            }
                          >
                            {busyKey === `report:${report.id}` ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <Check className="size-3" />
                            )}
                            Resolve
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2.5 text-[10.5px] text-muted-foreground"
                            disabled={busyKey === `report:${report.id}`}
                            onClick={() =>
                              void runAction(
                                `report:${report.id}`,
                                () =>
                                  apiJson(`/api/admin/reports/${report.id}`, {
                                    method: "PATCH",
                                    getToken,
                                    body: { status: "dismissed" },
                                  }),
                                "Report dismissed.",
                              )
                            }
                          >
                            Dismiss
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* -------------------- TAB 2: IDEAS -------------------- */}
      {tab === "ideas" && (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "published", "hidden", "removed"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setIdeaStatus(s)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                    ideaStatus === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={ideaSearch}
                onChange={(e) => setIdeaSearch(e.target.value)}
                placeholder="Filter by title, category, author…"
                className="h-9 border-border bg-card pl-8 text-[12px]"
              />
            </div>
          </div>

          {ideas.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p className="font-display text-[22px] font-semibold">
                No matching ideas.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border-b border-border">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-border text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <th className="py-3 pr-4">Idea</th>
                    <th className="py-3 pr-4">Author</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Verdict</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {ideas.map((idea) => (
                    <tr key={idea.id} className="align-top hover:bg-card/50">
                      <td className="py-4 pr-4">
                        <div className="flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
                          <span>{idea.category}</span>
                          <span>·</span>
                          <span>{relativeTime(toMs(idea.createdAt))}</span>
                          {idea.featured && (
                            <StatusTag tone="ochre">Featured</StatusTag>
                          )}
                        </div>
                        <Link
                          to={`/idea/${idea.slug}`}
                          className="mt-1 inline-flex items-center gap-1 font-display text-[15px] font-semibold tracking-[-0.02em] hover:underline"
                        >
                          {idea.title}
                          <ArrowUpRight className="size-3" />
                        </Link>
                      </td>
                      <td className="py-4 pr-4 text-[12px]">
                        <Link
                          to={`/profile/${idea.author.username}`}
                          className="font-medium hover:underline"
                        >
                          @{idea.author.username}
                        </Link>
                        {idea.author.status === "suspended" && (
                          <div className="mt-1">
                            <StatusTag tone="lose">Suspended</StatusTag>
                          </div>
                        )}
                      </td>
                      <td className="py-4 pr-4">
                        <StatusTag
                          tone={
                            idea.status === "published"
                              ? "win"
                              : idea.status === "hidden"
                                ? "ochre"
                                : "lose"
                          }
                        >
                          {idea.status}
                        </StatusTag>
                      </td>
                      <td className="py-4 pr-4 text-[11px] tabular-nums">
                        <span className="font-semibold text-win">
                          W {formatCount(idea.wVotes)}
                        </span>
                        <span className="mx-1 text-border">/</span>
                        <span className="font-semibold text-lose">
                          L {formatCount(idea.lVotes)}
                        </span>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          {formatCount(idea.commentCount)} comments
                        </p>
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {idea.status === "published" && (
                            <Button
                              variant={idea.featured ? "secondary" : "outline"}
                              size="sm"
                              className={cn(
                                "h-8 gap-1 px-2.5 text-[10px]",
                                idea.featured &&
                                  "border border-ochre/40 text-ochre",
                              )}
                              disabled={busyKey === `feat:${idea.id}`}
                              onClick={() =>
                                void runAction(
                                  `feat:${idea.id}`,
                                  () =>
                                    apiJson(
                                      `/api/admin/ideas/${idea.id}/featured`,
                                      {
                                        method: "PATCH",
                                        getToken,
                                        body: { featured: !idea.featured },
                                      },
                                    ),
                                  idea.featured
                                    ? "Removed from Featured."
                                    : "Marked as Featured.",
                                )
                              }
                            >
                              <Star className="size-3" />
                              {idea.featured ? "Unfeature" : "Feature"}
                            </Button>
                          )}

                          {idea.status !== "removed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 px-2.5 text-[10px]"
                              disabled={busyKey === `idea-st:${idea.id}`}
                              onClick={() =>
                                void runAction(
                                  `idea-st:${idea.id}`,
                                  () =>
                                    apiJson(
                                      `/api/admin/ideas/${idea.id}/status`,
                                      {
                                        method: "PATCH",
                                        getToken,
                                        body: {
                                          status:
                                            idea.status === "published"
                                              ? "hidden"
                                              : "published",
                                        },
                                      },
                                    ),
                                  idea.status === "published"
                                    ? "Idea hidden from public feeds."
                                    : "Idea restored to published.",
                                )
                              }
                            >
                              {idea.status === "published" ? (
                                <>
                                  <EyeOff className="size-3" />
                                  Hide
                                </>
                              ) : (
                                <>
                                  <Eye className="size-3" />
                                  Restore
                                </>
                              )}
                            </Button>
                          )}

                          {idea.status !== "removed" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 px-2.5 text-[10px] text-lose hover:text-lose"
                              disabled={busyKey === `idea-st:${idea.id}`}
                              onClick={() => setConfirmRemoveIdea(idea)}
                            >
                              <Trash2 className="size-3" />
                              Remove
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1 px-2.5 text-[10px]"
                              disabled={busyKey === `idea-st:${idea.id}`}
                              onClick={() =>
                                void runAction(
                                  `idea-st:${idea.id}`,
                                  () =>
                                    apiJson(
                                      `/api/admin/ideas/${idea.id}/status`,
                                      {
                                        method: "PATCH",
                                        getToken,
                                        body: { status: "published" },
                                      },
                                    ),
                                  "Idea restored to published.",
                                )
                              }
                            >
                              <RotateCcw className="size-3" />
                              Restore
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* -------------------- TAB 3: COMMENTS -------------------- */}
      {tab === "comments" && (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "published", "removed"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setCommentStatus(s)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                    commentStatus === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={commentSearch}
                onChange={(e) => setCommentSearch(e.target.value)}
                placeholder="Search comment text or @user…"
                className="h-9 border-border bg-card pl-8 text-[12px]"
              />
            </div>
          </div>

          {comments.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p className="font-display text-[22px] font-semibold">
                No matching comments.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border border-b border-border">
              {comments.map((comment) => (
                <li key={comment.id} className="py-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[10px]">
                        <StatusTag
                          tone={
                            comment.status === "published" ? "win" : "lose"
                          }
                        >
                          {comment.status}
                        </StatusTag>
                        <Link
                          to={`/profile/${comment.author.username}`}
                          className="font-semibold hover:underline"
                        >
                          @{comment.author.username}
                        </Link>
                        {comment.author.status === "suspended" && (
                          <StatusTag tone="lose">Suspended user</StatusTag>
                        )}
                        <span className="text-muted-foreground">
                          · {relativeTime(toMs(comment.createdAt))} on{" "}
                          <Link
                            to={`/idea/${comment.ideaSlug}#discussion`}
                            className="text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground"
                          >
                            {comment.ideaTitle}
                          </Link>
                        </span>
                      </div>
                      <p className="mt-2.5 max-w-3xl whitespace-pre-line text-[13.5px] leading-relaxed text-foreground/90">
                        {comment.content}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {comment.status === "published" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 px-2.5 text-[10px] text-lose hover:text-lose"
                          disabled={busyKey === `cmt:${comment.id}`}
                          onClick={() => setConfirmRemoveComment(comment)}
                        >
                          <Trash2 className="size-3" />
                          Remove
                        </Button>
                      ) : (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 px-2.5 text-[10px]"
                          disabled={busyKey === `cmt:${comment.id}`}
                          onClick={() =>
                            void runAction(
                              `cmt:${comment.id}`,
                              () =>
                                apiJson(
                                  `/api/admin/comments/${comment.id}/status`,
                                  {
                                    method: "PATCH",
                                    getToken,
                                    body: { status: "published" },
                                  },
                                ),
                              "Comment restored.",
                            )
                          }
                        >
                          <RotateCcw className="size-3" />
                          Restore
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* -------------------- TAB 4: USERS -------------------- */}
      {tab === "users" && (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "active", "suspended"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setUserStatus(s)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.12em] transition-colors",
                    userStatus === s
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search @username, email, ID…"
                className="h-9 border-border bg-card pl-8 text-[12px]"
              />
            </div>
          </div>

          {users.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p className="font-display text-[22px] font-semibold">
                No matching accounts.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border-b border-border">
              <table className="w-full min-w-[740px] text-left">
                <thead>
                  <tr className="border-b border-border text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <th className="py-3 pr-4">Account</th>
                    <th className="py-3 pr-4">Role & status</th>
                    <th className="py-3 pr-4">Activity</th>
                    <th className="py-3 pr-4">Joined</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.map((account) => {
                    const isSelf = account.clerkUserId === user?._id;
                    return (
                      <tr
                        key={account.clerkUserId}
                        className="align-top hover:bg-card/50"
                      >
                        <td className="py-4 pr-4">
                          <Link
                            to={`/profile/${account.username}`}
                            className="font-display text-[14.5px] font-semibold hover:underline"
                          >
                            {account.displayName}
                          </Link>
                          <p className="text-[11px] text-muted-foreground">
                            @{account.username}
                            {account.email ? ` · ${account.email}` : ""}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/75">
                            {account.clerkUserId}
                          </p>
                        </td>
                        <td className="py-4 pr-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StatusTag
                              tone={
                                account.role === "admin" ? "ochre" : "neutral"
                              }
                            >
                              {account.role}
                            </StatusTag>
                            <StatusTag
                              tone={
                                account.status === "active" ? "win" : "lose"
                              }
                            >
                              {account.status}
                            </StatusTag>
                          </div>
                          {account.suspendedReason && (
                            <p className="mt-1.5 max-w-[14rem] text-[11px] text-lose">
                              {account.suspendedReason}
                            </p>
                          )}
                        </td>
                        <td className="py-4 pr-4 text-[11px] tabular-nums text-muted-foreground">
                          <span>{formatCount(account.ideasCount)} ideas</span>
                          <span className="mx-1.5">·</span>
                          <span>{formatCount(account.votesCount)} votes</span>
                          <span className="mx-1.5">·</span>
                          <span>
                            {formatCount(account.commentsCount)} comments
                          </span>
                        </td>
                        <td className="py-4 pr-4 text-[11px] text-muted-foreground">
                          {formatDate(toMs(account.createdAt))}
                        </td>
                        <td className="py-4 text-right">
                          {isSelf ? (
                            <span className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                              Current session
                            </span>
                          ) : account.status === "active" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5 px-2.5 text-[10px] text-lose hover:text-lose"
                              disabled={busyKey === `usr:${account.clerkUserId}`}
                              onClick={() => {
                                setSuspendReason("");
                                setSuspendTarget({
                                  clerkUserId: account.clerkUserId,
                                  username: `@${account.username}`,
                                });
                              }}
                            >
                              <Ban className="size-3" />
                              Suspend
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 gap-1.5 px-2.5 text-[10px] text-win hover:text-win"
                              disabled={busyKey === `usr:${account.clerkUserId}`}
                              onClick={() =>
                                void runAction(
                                  `usr:${account.clerkUserId}`,
                                  () =>
                                    apiJson(
                                      `/api/admin/users/${encodeURIComponent(account.clerkUserId)}/status`,
                                      {
                                        method: "PATCH",
                                        getToken,
                                        body: { status: "active" },
                                      },
                                    ),
                                  `Restored @${account.username}.`,
                                )
                              }
                            >
                              <UserCheck className="size-3" />
                              Restore
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* -------------------- TAB 5: ACTIVITY LOG -------------------- */}
      {tab === "logs" && (
        <section className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { value: "all", label: "All actions" },
                { value: "idea.hide", label: "Hide idea" },
                { value: "idea.restore", label: "Restore idea" },
                { value: "idea.remove", label: "Remove idea" },
                { value: "idea.feature", label: "Feature" },
                { value: "comment.remove", label: "Remove comment" },
                { value: "report.resolve", label: "Resolve report" },
                { value: "user.suspend", label: "Suspend user" },
                { value: "user.restore", label: "Restore user" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLogAction(opt.value)}
                  className={cn(
                    "border px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.1em] transition-colors",
                    logAction === opt.value
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="border-b border-border py-16 text-center">
              <p className="font-display text-[22px] font-semibold">
                No audit events recorded yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border-b border-border">
              <table className="w-full min-w-[700px] text-left">
                <thead>
                  <tr className="border-b border-border text-[8.5px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    <th className="py-3 pr-4">When</th>
                    <th className="py-3 pr-4">Actor</th>
                    <th className="py-3 pr-4">Action</th>
                    <th className="py-3 pr-4">Target</th>
                    <th className="py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-[12px]">
                  {logs.map((entry) => {
                    const reason =
                      typeof entry.metadata?.reason === "string"
                        ? entry.metadata.reason
                        : null;
                    const title =
                      typeof entry.metadata?.title === "string"
                        ? entry.metadata.title
                        : typeof entry.metadata?.username === "string"
                          ? `@${entry.metadata.username}`
                          : typeof entry.metadata?.excerpt === "string"
                            ? entry.metadata.excerpt
                            : null;
                    return (
                      <tr key={entry.id} className="align-top hover:bg-card/50">
                        <td className="whitespace-nowrap py-3.5 pr-4 tabular-nums text-muted-foreground">
                          {relativeTime(toMs(entry.createdAt))}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className="font-medium">
                            {entry.actorUsername
                              ? `@${entry.actorUsername}`
                              : entry.actorClerkUserId}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4">
                          <StatusTag
                            tone={
                              entry.action.includes("remove") ||
                              entry.action.includes("suspend")
                                ? "lose"
                                : entry.action.includes("feature")
                                  ? "ochre"
                                  : entry.action.includes("restore") ||
                                      entry.action.includes("resolve")
                                    ? "win"
                                    : "neutral"
                            }
                          >
                            {ACTION_LABELS[entry.action] ?? entry.action}
                          </StatusTag>
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-[11px] text-muted-foreground">
                          {entry.targetType}:{entry.targetId.slice(0, 12)}
                          {entry.targetId.length > 12 ? "…" : ""}
                        </td>
                        <td className="py-3.5 text-muted-foreground">
                          {title && (
                            <span className="text-foreground">{title}</span>
                          )}
                          {reason && (
                            <span className="block text-[11px]">
                              Reason: {reason}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Soft-remove Idea Confirmation */}
      <AlertDialog
        open={Boolean(confirmRemoveIdea)}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveIdea(null);
        }}
      >
        <AlertDialogContent className="border-border bg-card shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-[22px] tracking-[-0.03em]">
              Soft-remove this idea?
            </AlertDialogTitle>
            <AlertDialogDescription>
              “{confirmRemoveIdea?.title}” will be removed from public feeds and
              author views. The database record is preserved so it can be
              restored from the Removed filter if needed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="shadow-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                const target = confirmRemoveIdea;
                setConfirmRemoveIdea(null);
                if (!target) return;
                void runAction(
                  `idea-st:${target.id}`,
                  () =>
                    apiJson(`/api/admin/ideas/${target.id}/status`, {
                      method: "PATCH",
                      getToken,
                      body: { status: "removed" },
                    }),
                  "Idea soft-removed.",
                );
              }}
            >
              Remove idea
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Soft-remove Comment Confirmation */}
      <AlertDialog
        open={Boolean(confirmRemoveComment)}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveComment(null);
        }}
      >
        <AlertDialogContent className="border-border bg-card shadow-none">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-[22px] tracking-[-0.03em]">
              Soft-remove this comment?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The comment by @{confirmRemoveComment?.author.username} will be
              hidden from the discussion thread and can be restored later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="shadow-none">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                const target = confirmRemoveComment;
                setConfirmRemoveComment(null);
                if (!target) return;
                void runAction(
                  `cmt:${target.id}`,
                  () =>
                    apiJson(`/api/admin/comments/${target.id}/status`, {
                      method: "PATCH",
                      getToken,
                      body: { status: "removed" },
                    }),
                  "Comment soft-removed.",
                );
              }}
            >
              Remove comment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend User Dialog */}
      <Dialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open) setSuspendTarget(null);
        }}
      >
        <DialogContent className="rounded-[3px] border-border bg-card shadow-none sm:max-w-md">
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
              Reason (optional, logged & shown to user)
            </label>
            <Textarea
              id="suspend-reason"
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              maxLength={300}
              placeholder="e.g. Repeated spam submissions"
              className="mt-2 min-h-20 resize-none border-border bg-background text-[13px]"
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              className="shadow-none"
              onClick={() => setSuspendTarget(null)}
            >
              Cancel
            </Button>
            <Button
              className="bg-lose text-white shadow-none hover:bg-lose/90"
              onClick={() => {
                const target = suspendTarget;
                const reason = suspendReason.trim() || undefined;
                setSuspendTarget(null);
                if (!target) return;
                void runAction(
                  `usr:${target.clerkUserId}`,
                  () =>
                    apiJson(
                      `/api/admin/users/${encodeURIComponent(target.clerkUserId)}/status`,
                      {
                        method: "PATCH",
                        getToken,
                        body: { status: "suspended", reason },
                      },
                    ),
                  `Suspended ${target.username}.`,
                );
              }}
            >
              Confirm suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
