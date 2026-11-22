import {
  IdeaDetailDialog,
  ModerationDialogs,
  UserDetailDialog,
} from "@/components/admin/AdminDialogs";
import {
  ACTION_LABELS,
  type AdminAuditLog,
  type AdminComment,
  type AdminIdea,
  type AdminIdeaDetail,
  type AdminOverviewPayload,
  type AdminPlatformSettings,
  type AdminReport,
  type AdminSection,
  type AdminStats,
  type AdminUser,
  type AdminUserDetail,
  type PaginationMeta,
  REASON_LABELS,
} from "@/components/admin/adminTypes";
import {
  EmptyQueueState,
  PaginationBar,
  SectionErrorState,
  StatusMark,
  TableSkeleton,
} from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { apiJson, notifyLedgerChanged } from "@/lib/api";
import { formatCount, formatDate, relativeTime } from "@/lib/format";
import { usePageMeta } from "@/lib/seo";
import { cn } from "@/lib/utils";
import {
  Activity,
  ArrowUpRight,
  Ban,
  Check,
  Eye,
  EyeOff,
  Flag,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  Star,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";

const toMs = (iso: string) => Date.parse(iso);

const SECTION_META: Record<
  AdminSection,
  { label: string; title: string; subtitle: string }
> = {
  overview: {
    label: "Overview",
    title: "Ledger overview",
    subtitle:
      "Live metrics, recent submissions, and moderator activity across the platform.",
  },
  ideas: {
    label: "Ideas",
    title: "Idea moderation",
    subtitle: "Inspect submissions, feature entries, hide, remove, or restore.",
  },
  featured: {
    label: "Featured Ideas",
    title: "Featured feed",
    subtitle: "Curate published ideas displayed in the public Featured feed.",
  },
  users: {
    label: "Users",
    title: "User management",
    subtitle:
      "Search registered accounts, inspect activity, suspend or restore access.",
  },
  comments: {
    label: "Comments",
    title: "Comment moderation",
    subtitle:
      "Review discussion threads, filter reported comments, hide or restore.",
  },
  reports: {
    label: "Reports",
    title: "Reports queue",
    subtitle:
      "Triage flagged ideas, comments, and accounts with full context.",
  },
  logs: {
    label: "Activity Log",
    title: "Admin activity log",
    subtitle:
      "Append-only ledger of every server-verified administrative action.",
  },
  settings: {
    label: "Platform Settings",
    title: "Platform diagnostics",
    subtitle:
      "Live server environment checks, database inventory, and enforced policies.",
  },
};

export default function Admin() {
  usePageMeta({
    title: "Administration — W/L",
    description:
      "Server-authorized moderation and ledger administration for W/L.",
    path: "/admin",
  });

  const { user, isAuthenticated, isLoading, adminConfigured, getToken } =
    useAuth();

  const [section, setSection] = useState<AdminSection>("overview");
  const [authCheck, setAuthCheck] = useState<{
    key: string;
    denied: string | null;
  } | null>(null);
  const [manualDenied, setManualDenied] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Overview state
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  // Ideas state
  const [ideaStatus, setIdeaStatus] = useState<
    "all" | "published" | "hidden" | "removed"
  >("all");
  const [ideaSearch, setIdeaSearch] = useState("");
  const [ideaPage, setIdeaPage] = useState(1);
  const [ideas, setIdeas] = useState<AdminIdea[]>([]);
  const [ideasPagination, setIdeasPagination] = useState<PaginationMeta | null>(
    null,
  );
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideasError, setIdeasError] = useState<string | null>(null);

  // Featured state
  const [featuredIdeas, setFeaturedIdeas] = useState<AdminIdea[]>([]);
  const [featuredSearch, setFeaturedSearch] = useState("");
  const [featuredCandidates, setFeaturedCandidates] = useState<AdminIdea[]>([]);
  const [featuredLoading, setFeaturedLoading] = useState(false);
  const [featuredError, setFeaturedError] = useState<string | null>(null);

  // Users state
  const [userStatus, setUserStatus] = useState<"all" | "active" | "suspended">(
    "all",
  );
  const [userSearch, setUserSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersPagination, setUsersPagination] = useState<PaginationMeta | null>(
    null,
  );
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  // Comments state
  const [commentStatus, setCommentStatus] = useState<
    "all" | "published" | "removed"
  >("all");
  const [commentReportedOnly, setCommentReportedOnly] = useState(false);
  const [commentSearch, setCommentSearch] = useState("");
  const [commentPage, setCommentPage] = useState(1);
  const [comments, setComments] = useState<AdminComment[]>([]);
  const [commentsPagination, setCommentsPagination] =
    useState<PaginationMeta | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);

  // Reports state
  const [reportStatus, setReportStatus] = useState<
    "pending" | "open" | "reviewed" | "resolved" | "dismissed" | "all"
  >("pending");
  const [reportTargetType, setReportTargetType] = useState<
    "all" | "idea" | "comment" | "user"
  >("all");
  const [reportPage, setReportPage] = useState(1);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportsPagination, setReportsPagination] =
    useState<PaginationMeta | null>(null);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState<string | null>(null);

  // Logs state
  const [logAction, setLogAction] = useState("all");
  const [logSearch, setLogSearch] = useState("");
  const [logPage, setLogPage] = useState(1);
  const [logs, setLogs] = useState<AdminAuditLog[]>([]);
  const [logsPagination, setLogsPagination] = useState<PaginationMeta | null>(
    null,
  );
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsError, setLogsError] = useState<string | null>(null);

  // Settings diagnostics state
  const [platformSettings, setPlatformSettings] =
    useState<AdminPlatformSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Detail & confirmation dialogs
  const [ideaDetailOpen, setIdeaDetailOpen] = useState(false);
  const [ideaDetailLoading, setIdeaDetailLoading] = useState(false);
  const [ideaDetailError, setIdeaDetailError] = useState<string | null>(null);
  const [ideaDetail, setIdeaDetail] = useState<AdminIdeaDetail | null>(null);

  const [userDetailOpen, setUserDetailOpen] = useState(false);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetailError, setUserDetailError] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<AdminUserDetail | null>(null);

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

  const authKey = isAuthenticated
    ? (user?._id ?? "__signed_in__")
    : "__anon__";
  const bootstrapping =
    isLoading ||
    (isAuthenticated && adminConfigured && authCheck?.key !== authKey);
  const serverDenied =
    !isLoading && !adminConfigured
      ? "Administration is currently locked. The moderation panel remains inaccessible until an initial administrator is configured on the server."
      : !isLoading && !isAuthenticated
        ? "Sign in with an administrator account."
        : manualDenied ??
          (authCheck?.key === authKey ? authCheck.denied : null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await apiJson<AdminOverviewPayload>("/api/admin/overview", {
        getToken,
      });
      setOverview(data);
      setStats(data.stats);
      return data;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load overview metrics.";
      setOverviewError(msg);
      throw err;
    } finally {
      setOverviewLoading(false);
    }
  }, [getToken]);

  const loadIdeas = useCallback(async () => {
    setIdeasLoading(true);
    setIdeasError(null);
    try {
      const params = new URLSearchParams({
        status: ideaStatus,
        page: String(ideaPage),
        limit: "15",
      });
      if (ideaSearch.trim()) params.set("search", ideaSearch.trim());
      const data = await apiJson<{
        ideas: AdminIdea[];
        pagination: PaginationMeta;
      }>(`/api/admin/ideas?${params}`, { getToken });
      setIdeas(data.ideas);
      setIdeasPagination(data.pagination);
    } catch (err) {
      setIdeasError(
        err instanceof Error ? err.message : "Failed to load ideas.",
      );
    } finally {
      setIdeasLoading(false);
    }
  }, [getToken, ideaStatus, ideaPage, ideaSearch]);

  const loadFeatured = useCallback(async () => {
    setFeaturedLoading(true);
    setFeaturedError(null);
    try {
      const featuredParams = new URLSearchParams({
        status: "published",
        featured: "featured",
        limit: "100",
      });
      const candidateParams = new URLSearchParams({
        status: "published",
        featured: "unfeatured",
        limit: "12",
      });
      if (featuredSearch.trim()) {
        candidateParams.set("search", featuredSearch.trim());
      }
      const [featRes, candRes] = await Promise.all([
        apiJson<{ ideas: AdminIdea[] }>(`/api/admin/ideas?${featuredParams}`, {
          getToken,
        }),
        apiJson<{ ideas: AdminIdea[] }>(`/api/admin/ideas?${candidateParams}`, {
          getToken,
        }),
      ]);
      setFeaturedIdeas(featRes.ideas);
      setFeaturedCandidates(candRes.ideas);
    } catch (err) {
      setFeaturedError(
        err instanceof Error ? err.message : "Failed to load featured ideas.",
      );
    } finally {
      setFeaturedLoading(false);
    }
  }, [getToken, featuredSearch]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError(null);
    try {
      const params = new URLSearchParams({
        status: userStatus,
        page: String(userPage),
        limit: "15",
      });
      if (userSearch.trim()) params.set("search", userSearch.trim());
      const data = await apiJson<{
        users: AdminUser[];
        pagination: PaginationMeta;
      }>(`/api/admin/users?${params}`, { getToken });
      setUsers(data.users);
      setUsersPagination(data.pagination);
    } catch (err) {
      setUsersError(
        err instanceof Error ? err.message : "Failed to load users.",
      );
    } finally {
      setUsersLoading(false);
    }
  }, [getToken, userStatus, userPage, userSearch]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const params = new URLSearchParams({
        status: commentStatus,
        reportedOnly: String(commentReportedOnly),
        page: String(commentPage),
        limit: "15",
      });
      if (commentSearch.trim()) params.set("search", commentSearch.trim());
      const data = await apiJson<{
        comments: AdminComment[];
        pagination: PaginationMeta;
      }>(`/api/admin/comments?${params}`, { getToken });
      setComments(data.comments);
      setCommentsPagination(data.pagination);
    } catch (err) {
      setCommentsError(
        err instanceof Error ? err.message : "Failed to load comments.",
      );
    } finally {
      setCommentsLoading(false);
    }
  }, [getToken, commentStatus, commentReportedOnly, commentPage, commentSearch]);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    setReportsError(null);
    try {
      const params = new URLSearchParams({
        status: reportStatus,
        targetType: reportTargetType,
        page: String(reportPage),
        limit: "15",
      });
      const data = await apiJson<{
        reports: AdminReport[];
        pagination: PaginationMeta;
      }>(`/api/admin/reports?${params}`, { getToken });
      setReports(data.reports);
      setReportsPagination(data.pagination);
    } catch (err) {
      setReportsError(
        err instanceof Error ? err.message : "Failed to load reports.",
      );
    } finally {
      setReportsLoading(false);
    }
  }, [getToken, reportStatus, reportTargetType, reportPage]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    setLogsError(null);
    try {
      const params = new URLSearchParams({
        page: String(logPage),
        limit: "25",
      });
      if (logAction !== "all") params.set("action", logAction);
      if (logSearch.trim()) params.set("search", logSearch.trim());
      const data = await apiJson<{
        logs: AdminAuditLog[];
        pagination: PaginationMeta;
      }>(`/api/admin/audit-logs?${params}`, { getToken });
      setLogs(data.logs);
      setLogsPagination(data.pagination);
    } catch (err) {
      setLogsError(
        err instanceof Error ? err.message : "Failed to load activity log.",
      );
    } finally {
      setLogsLoading(false);
    }
  }, [getToken, logAction, logSearch, logPage]);

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError(null);
    try {
      const data = await apiJson<AdminPlatformSettings>("/api/admin/settings", {
        getToken,
      });
      setPlatformSettings(data);
    } catch (err) {
      setSettingsError(
        err instanceof Error
          ? err.message
          : "Failed to load platform diagnostics.",
      );
    } finally {
      setSettingsLoading(false);
    }
  }, [getToken]);

  const loadSectionData = useCallback(
    (targetSection: AdminSection) => {
      switch (targetSection) {
        case "overview":
          return loadOverview();
        case "ideas":
          return loadIdeas();
        case "featured":
          return loadFeatured();
        case "users":
          return loadUsers();
        case "comments":
          return loadComments();
        case "reports":
          return loadReports();
        case "logs":
          return loadLogs();
        case "settings":
          return loadSettings();
      }
    },
    [
      loadOverview,
      loadIdeas,
      loadFeatured,
      loadUsers,
      loadComments,
      loadReports,
      loadLogs,
      loadSettings,
    ],
  );

  const refreshActive = useCallback(async () => {
    setRefreshing(true);
    try {
      const overviewData = await loadOverview();
      if (section !== "overview") {
        await loadSectionData(section);
      } else {
        setOverview(overviewData);
      }
      setManualDenied(null);
    } catch (err) {
      if (
        err instanceof Error &&
        err.message.toLowerCase().includes("forbidden")
      ) {
        setManualDenied(err.message);
      }
    } finally {
      setRefreshing(false);
    }
  }, [section, loadOverview, loadSectionData]);

  // Verify authorization strictly via /api/admin/overview on mount/auth change
  useEffect(() => {
    if (isLoading || !isAuthenticated || !adminConfigured) return;

    let cancelled = false;
    apiJson<AdminOverviewPayload>("/api/admin/overview", { getToken })
      .then((data) => {
        if (cancelled) return;
        setOverview(data);
        setStats(data.stats);
        setOverviewError(null);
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

  // Fetch data for active section whenever authorized & filters/page change
  useEffect(() => {
    if (bootstrapping || serverDenied || !isAuthenticated || !adminConfigured) {
      return;
    }
    const timer = setTimeout(() => {
      void loadSectionData(section).catch(() => {
        // Section error state handles display
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [
    bootstrapping,
    serverDenied,
    isAuthenticated,
    adminConfigured,
    section,
    loadSectionData,
  ]);

  const openIdeaDetail = useCallback(
    async (ideaId: string) => {
      setIdeaDetailOpen(true);
      setIdeaDetailLoading(true);
      setIdeaDetailError(null);
      setIdeaDetail(null);
      try {
        const res = await apiJson<{ idea: AdminIdeaDetail }>(
          `/api/admin/ideas/${ideaId}`,
          { getToken },
        );
        setIdeaDetail(res.idea);
      } catch (err) {
        setIdeaDetailError(
          err instanceof Error ? err.message : "Could not load idea details.",
        );
      } finally {
        setIdeaDetailLoading(false);
      }
    },
    [getToken],
  );

  const openUserDetail = useCallback(
    async (clerkUserId: string) => {
      setUserDetailOpen(true);
      setUserDetailLoading(true);
      setUserDetailError(null);
      setUserDetail(null);
      try {
        const res = await apiJson<{ user: AdminUserDetail }>(
          `/api/admin/users/${encodeURIComponent(clerkUserId)}`,
          { getToken },
        );
        setUserDetail(res.user);
      } catch (err) {
        setUserDetailError(
          err instanceof Error ? err.message : "Could not load user profile.",
        );
      } finally {
        setUserDetailLoading(false);
      }
    },
    [getToken],
  );

  const runAction = async (
    key: string,
    fn: () => Promise<unknown>,
    successMessage: string,
  ) => {
    setBusyKey(key);
    try {
      await fn();
      notifyLedgerChanged();
      await Promise.all([
        loadOverview().catch(() => {}),
        section !== "overview" ? loadSectionData(section) : Promise.resolve(),
      ]);
      if (ideaDetailOpen && ideaDetail) {
        void openIdeaDetail(ideaDetail.id);
      }
      if (userDetailOpen && userDetail) {
        void openUserDetail(userDetail.clerkUserId);
      }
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
      <div className="mx-auto w-full max-w-[1240px] px-5 py-12 sm:px-8">
        <div className="h-3 w-32 rounded bg-[#141414]" />
        <div className="mt-5 h-9 w-64 rounded bg-[#141414]" />
        <div className="mt-8 grid gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <div className="hidden space-y-2 lg:block">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-9 rounded-[6px] bg-[#080808]" />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="rounded-[8px] border border-[#222222] bg-[#080808] p-5"
              >
                <div className="h-3 w-20 rounded bg-[#141414]" />
                <div className="mt-3 h-7 w-14 rounded bg-[#141414]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (serverDenied || user?.role !== "admin") {
    return (
      <div className="mx-auto w-full max-w-[1200px] px-5 py-20 sm:px-8">
        <div className="max-w-xl rounded-[8px] border border-[#222222] bg-[#080808] p-8 sm:p-10">
          <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-[#737373]">
            Staff only
          </p>
          <h1 className="mt-3 flex items-start gap-3 text-[clamp(1.85rem,4vw,2.75rem)] font-bold leading-[1.08] tracking-[-0.03em] text-white">
            <ShieldAlert className="mt-1 size-6 shrink-0 text-[#e36d6d]" />
            Moderation is restricted.
          </h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-[#a1a1a1]">
            {serverDenied ||
              "This area is restricted to server-verified W/L administrators."}
          </p>
          {isAuthenticated && user?._id && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#222222] bg-black px-4 py-3 text-[12.5px] text-[#737373]">
              <span className="truncate">
                Your Clerk user ID:{" "}
                <code className="font-mono text-white">{user._id}</code>
              </span>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(user._id!);
                  toast.success("Clerk user ID copied.");
                }}
                className="shrink-0 rounded-[4px] border border-[#222222] bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:border-[#383838] hover:bg-[#111111]"
              >
                Copy
              </button>
            </div>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            {!isAuthenticated && (
              <Button asChild size="lg">
                <Link to="/auth?returnTo=%2Fadmin">Sign in</Link>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link to="/">Back to W/L</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const pendingReportsCount = stats?.pendingReports ?? 0;

  const navItems: Array<{
    id: AdminSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    alert?: boolean;
  }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    {
      id: "ideas",
      label: "Ideas",
      icon: Lightbulb,
      count: stats?.totalIdeas,
    },
    {
      id: "featured",
      label: "Featured",
      icon: Star,
      count: stats?.featuredIdeas,
    },
    {
      id: "users",
      label: "Users",
      icon: Users,
      count: stats?.totalUsers,
    },
    {
      id: "comments",
      label: "Comments",
      icon: MessageSquare,
      count: stats
        ? stats.totalComments + stats.removedComments
        : undefined,
    },
    {
      id: "reports",
      label: "Reports",
      icon: Flag,
      count: pendingReportsCount,
      alert: pendingReportsCount > 0,
    },
    {
      id: "logs",
      label: "Activity Log",
      icon: Activity,
      count: stats?.auditEvents24h,
    },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const meta = SECTION_META[section];

  return (
    <div className="mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-8 sm:py-10">
      {/* Contextual Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#181818] pb-4 text-[12px] text-[#737373]">
        <div className="flex items-center gap-2">
          <Link to="/" className="transition-colors hover:text-white">
            W/L
          </Link>
          <span aria-hidden="true">/</span>
          <span>Admin</span>
          <span aria-hidden="true">/</span>
          <span className="text-white">{meta.label}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[12.5px] text-[#a1a1a1]">
            @{user?.username ?? "admin"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refreshActive()}
            disabled={refreshing}
            className="h-8 gap-1.5 px-3 text-[12px]"
          >
            <RefreshCw
              className={cn("size-3.5", refreshing && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation */}
      <nav
        aria-label="Admin sections"
        className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto border-b border-[#181818] pb-3 lg:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] border px-3 py-2 text-[12.5px] font-medium transition-colors",
                active
                  ? "border-white bg-white text-black"
                  : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
              )}
            >
              <Icon className="size-3.5" />
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={cn(
                    "font-mono text-[11px] tabular-nums",
                    active
                      ? "text-black/70"
                      : item.alert
                        ? "text-[#e36d6d]"
                        : "text-[#737373]",
                  )}
                >
                  {formatCount(item.count)}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Sidebar + Content Workspace */}
      <div className="mt-6 grid gap-8 lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:sticky lg:top-24 lg:block">
          <div className="overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
            <div className="border-b border-[#181818] px-4 py-3">
              <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                Administration
              </p>
            </div>
            <nav aria-label="Admin sidebar" className="divide-y divide-[#181818]">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSection(item.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-[13.5px] transition-colors",
                      active
                        ? "bg-white font-semibold text-black"
                        : "text-[#a1a1a1] hover:bg-[#111111] hover:text-white",
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={cn(
                          "font-mono text-[11.5px] tabular-nums",
                          active
                            ? "text-black/75"
                            : item.alert
                              ? "font-semibold text-[#e36d6d]"
                              : "text-[#737373]",
                        )}
                      >
                        {formatCount(item.count)}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Active Section Viewport */}
        <div className="min-w-0">
          <header className="border-b border-[#181818] pb-5">
            <h1 className="text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-[1.1] tracking-[-0.03em] text-white">
              {meta.title}
            </h1>
            <p className="mt-1.5 text-[14px] text-[#a1a1a1]">{meta.subtitle}</p>
          </header>

          {/* ======================== 1. OVERVIEW ======================== */}
          {section === "overview" && (
            <section className="mt-6 space-y-6">
              {overviewError && (
                <SectionErrorState
                  message={overviewError}
                  onRetry={() => void loadOverview()}
                />
              )}

              {overviewLoading && !overview ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="rounded-[8px] border border-[#222222] bg-[#080808] p-5"
                    >
                      <div className="h-3 w-24 rounded bg-[#141414]" />
                      <div className="mt-3 h-8 w-16 rounded bg-[#141414]" />
                    </div>
                  ))}
                </div>
              ) : (
                stats && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">
                        Registered users
                      </p>
                      <p className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                        {formatCount(stats.totalUsers)}
                      </p>
                      <p className="mt-2.5 text-[12px] tabular-nums text-[#737373]">
                        {formatCount(stats.suspendedUsers)} suspended
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">Total ideas</p>
                      <p className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                        {formatCount(stats.totalIdeas)}
                      </p>
                      <p className="mt-2.5 text-[12px] tabular-nums text-[#737373]">
                        {formatCount(stats.publishedIdeas)} live ·{" "}
                        {formatCount(stats.hiddenIdeas)} hidden ·{" "}
                        {formatCount(stats.removedIdeas)} removed
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">Total votes</p>
                      <p className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                        {formatCount(stats.totalVotes)}
                      </p>
                      <p className="mt-2.5 flex items-center gap-2 font-mono text-[12px] font-medium tabular-nums">
                        <span className="text-[#4caf78]">
                          {formatCount(stats.wVotes)} W
                        </span>
                        <span className="text-[#383838]">·</span>
                        <span className="text-[#e36d6d]">
                          {formatCount(stats.lVotes)} L
                        </span>
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">
                        Total comments
                      </p>
                      <p className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-white tabular-nums">
                        {formatCount(stats.totalComments)}
                      </p>
                      <p className="mt-2.5 text-[12px] tabular-nums text-[#737373]">
                        {formatCount(stats.removedComments)} hidden/removed
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">
                        Pending reports
                      </p>
                      <p
                        className={cn(
                          "mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums",
                          stats.pendingReports > 0
                            ? "text-[#e36d6d]"
                            : "text-white",
                        )}
                      >
                        {formatCount(stats.pendingReports)}
                      </p>
                      <p className="mt-2.5 text-[12px] tabular-nums text-[#737373]">
                        {formatCount(stats.openReports)} open ·{" "}
                        {formatCount(stats.reviewedReports)} reviewed
                      </p>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[12px] text-[#737373]">
                        Featured &amp; audit
                      </p>
                      <p className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-[-0.03em] text-[#d4a359] tabular-nums">
                        {formatCount(stats.featuredIdeas)}
                      </p>
                      <p className="mt-2.5 text-[12px] tabular-nums text-[#737373]">
                        featured · {formatCount(stats.auditEvents24h)} actions
                        (24h)
                      </p>
                    </div>
                  </div>
                )
              )}

              {/* Recent Ideas & Recent Activity */}
              <div className="grid gap-6 xl:grid-cols-2">
                <div className="overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                  <div className="flex items-center justify-between border-b border-[#181818] px-5 py-3.5">
                    <h2 className="text-[15px] font-semibold text-white">
                      Recent ideas
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection("ideas")}
                      className="text-[12px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
                    >
                      Manage all
                    </button>
                  </div>
                  {overviewLoading && !overview ? (
                    <div className="p-4">
                      <TableSkeleton rows={4} />
                    </div>
                  ) : !overview || overview.recentIdeas.length === 0 ? (
                    <div className="px-5 py-10 text-center text-[13px] text-[#737373]">
                      No ideas have been submitted yet.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#181818]">
                      {overview.recentIdeas.map((idea) => (
                        <li
                          key={idea.id}
                          className="flex items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#111111]/60"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void openIdeaDetail(idea.id)}
                              className="truncate text-left text-[14px] font-medium text-white hover:underline"
                            >
                              {idea.title}
                            </button>
                            <p className="mt-0.5 text-[12px] text-[#737373]">
                              @{idea.author.username} · {idea.category} ·{" "}
                              {relativeTime(toMs(idea.createdAt))}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span className="font-mono text-[11.5px] tabular-nums">
                              <span className="text-[#4caf78]">
                                W{idea.wVotes}
                              </span>
                              <span className="text-[#383838]">/</span>
                              <span className="text-[#e36d6d]">
                                L{idea.lVotes}
                              </span>
                            </span>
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
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                  <div className="flex items-center justify-between border-b border-[#181818] px-5 py-3.5">
                    <h2 className="text-[15px] font-semibold text-white">
                      Recent admin activity
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection("logs")}
                      className="text-[12px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
                    >
                      Full log
                    </button>
                  </div>
                  {overviewLoading && !overview ? (
                    <div className="p-4">
                      <TableSkeleton rows={4} />
                    </div>
                  ) : !overview || overview.recentActivity.length === 0 ? (
                    <div className="px-5 py-10 text-center text-[13px] text-[#737373]">
                      No administrative actions recorded yet.
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#181818]">
                      {overview.recentActivity.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex items-start justify-between gap-3 px-5 py-3.5 text-[12.5px]"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-white">
                              {ACTION_LABELS[entry.action] ?? entry.action}
                            </p>
                            <p className="mt-0.5 truncate text-[12px] text-[#737373]">
                              {entry.actorUsername
                                ? `@${entry.actorUsername}`
                                : entry.actorClerkUserId}{" "}
                              · {entry.targetType}:
                              <span className="font-mono">
                                {entry.targetId.slice(0, 12)}
                              </span>
                            </p>
                          </div>
                          <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-[#737373]">
                            {relativeTime(toMs(entry.createdAt))}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* ======================== 2. IDEAS ======================== */}
          {section === "ideas" && (
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "published", "hidden", "removed"] as const).map(
                    (s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setIdeaStatus(s);
                          setIdeaPage(1);
                        }}
                        className={cn(
                          "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium capitalize transition-colors",
                          ideaStatus === s
                            ? "border-white bg-white text-black"
                            : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                        )}
                      >
                        {s}
                      </button>
                    ),
                  )}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                  <Input
                    value={ideaSearch}
                    onChange={(e) => {
                      setIdeaSearch(e.target.value);
                      setIdeaPage(1);
                    }}
                    placeholder="Search title, category, @user…"
                    className="h-9 pl-8 text-[13px]"
                  />
                </div>
              </div>

              {ideasError && (
                <SectionErrorState
                  message={ideasError}
                  onRetry={() => void loadIdeas()}
                />
              )}

              {ideasLoading && ideas.length === 0 ? (
                <TableSkeleton rows={6} />
              ) : ideas.length === 0 ? (
                <EmptyQueueState
                  title="No matching ideas"
                  description="No submissions match the selected moderation filter or search query."
                />
              ) : (
                <>
                  <div className="overflow-x-auto rounded-[8px] border border-[#222222] bg-[#080808]">
                    <table className="w-full min-w-[760px] text-left">
                      <thead>
                        <tr className="border-b border-[#181818] text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]">
                          <th className="px-4 py-3">Idea</th>
                          <th className="px-4 py-3">Author</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Verdict</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181818]">
                        {ideas.map((idea) => (
                          <tr
                            key={idea.id}
                            className="align-top transition-colors hover:bg-[#111111]/60"
                          >
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#737373]">
                                <span>{idea.category}</span>
                                <span>·</span>
                                <span className="tabular-nums">
                                  {relativeTime(toMs(idea.createdAt))}
                                </span>
                                {idea.featured && (
                                  <StatusMark tone="ochre">Featured</StatusMark>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => void openIdeaDetail(idea.id)}
                                className="mt-1 text-left text-[14.5px] font-semibold text-white hover:underline"
                              >
                                {idea.title}
                              </button>
                            </td>
                            <td className="px-4 py-3.5 text-[12.5px]">
                              <button
                                type="button"
                                onClick={() =>
                                  void openUserDetail(idea.author.clerkUserId)
                                }
                                className="font-medium text-[#e5e5e5] hover:text-white hover:underline"
                              >
                                @{idea.author.username}
                              </button>
                              {idea.author.status === "suspended" && (
                                <div className="mt-1.5">
                                  <StatusMark tone="lose">Suspended</StatusMark>
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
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
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[12px] tabular-nums">
                              <span className="font-medium text-[#4caf78]">
                                W {formatCount(idea.wVotes)}
                              </span>
                              <span className="mx-1 text-[#383838]">/</span>
                              <span className="font-medium text-[#e36d6d]">
                                L {formatCount(idea.lVotes)}
                              </span>
                              <p className="mt-0.5 font-sans text-[11.5px] text-[#737373]">
                                {formatCount(idea.commentCount)} comments
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              <div className="inline-flex flex-wrap justify-end gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-2.5 text-[11.5px]"
                                  onClick={() => void openIdeaDetail(idea.id)}
                                >
                                  Details
                                </Button>

                                {idea.status === "published" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className={cn(
                                      "h-8 gap-1 px-2.5 text-[11.5px]",
                                      idea.featured &&
                                        "border-[#d4a359]/40 bg-[#261e12] text-[#d4a359] hover:bg-[#332818]",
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
                                              body: {
                                                featured: !idea.featured,
                                              },
                                            },
                                          ),
                                        idea.featured
                                          ? "Removed from Featured."
                                          : "Added to Featured.",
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
                                    className="h-8 gap-1 px-2.5 text-[11.5px]"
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
                                    className="h-8 gap-1 border-[#e36d6d]/35 px-2.5 text-[11.5px] text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]"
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
                                    className="h-8 gap-1 px-2.5 text-[11.5px]"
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
                  <PaginationBar
                    pagination={ideasPagination}
                    onPageChange={setIdeaPage}
                    disabled={ideasLoading}
                  />
                </>
              )}
            </section>
          )}

          {/* ======================== 3. FEATURED IDEAS ======================== */}
          {section === "featured" && (
            <section className="mt-5 space-y-8">
              {featuredError && (
                <SectionErrorState
                  message={featuredError}
                  onRetry={() => void loadFeatured()}
                />
              )}

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-white">
                      Currently featured ({formatCount(featuredIdeas.length)})
                    </h2>
                    <p className="text-[12.5px] text-[#a1a1a1]">
                      Shown in the public Featured feed. Only published ideas
                      can be featured, and each idea ID appears at most once.
                    </p>
                  </div>
                  <Link
                    to="/featured"
                    className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#a1a1a1] transition-colors hover:text-white"
                  >
                    View public Featured feed
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>

                {featuredLoading && featuredIdeas.length === 0 ? (
                  <TableSkeleton rows={3} />
                ) : featuredIdeas.length === 0 ? (
                  <EmptyQueueState
                    title="No featured ideas"
                    description="Select any published idea below to highlight it on the public Featured feed."
                  />
                ) : (
                  <ul className="divide-y divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                    {featuredIdeas.map((idea) => (
                      <li
                        key={idea.id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#737373]">
                            <StatusMark tone="ochre">Featured</StatusMark>
                            <span>{idea.category}</span>
                            <span>·</span>
                            <span>@{idea.author.username}</span>
                            {idea.featuredAt && (
                              <>
                                <span>·</span>
                                <span className="tabular-nums">
                                  Featured {relativeTime(toMs(idea.featuredAt))}
                                </span>
                              </>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void openIdeaDetail(idea.id)}
                            className="mt-1.5 text-left text-[15px] font-semibold text-white hover:underline"
                          >
                            {idea.title}
                          </button>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[12px] tabular-nums">
                            <span className="text-[#4caf78]">
                              W {idea.wVotes}
                            </span>{" "}
                            <span className="text-[#383838]">/</span>{" "}
                            <span className="text-[#e36d6d]">
                              L {idea.lVotes}
                            </span>
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 px-2.5 text-[11.5px]"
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
                                      body: { featured: false },
                                    },
                                  ),
                                "Removed from Featured.",
                              )
                            }
                          >
                            Unfeature
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                  <div>
                    <h2 className="text-[16px] font-semibold text-white">
                      Add published idea to Featured
                    </h2>
                    <p className="text-[12.5px] text-[#a1a1a1]">
                      Lists published ideas that are not currently featured.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                    <Input
                      value={featuredSearch}
                      onChange={(e) => setFeaturedSearch(e.target.value)}
                      placeholder="Search published ideas…"
                      className="h-9 pl-8 text-[13px]"
                    />
                  </div>
                </div>

                {featuredCandidates.length === 0 ? (
                  <EmptyQueueState
                    title="No eligible ideas"
                    description="All matching published ideas are already featured or none exist yet."
                  />
                ) : (
                  <ul className="divide-y divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                    {featuredCandidates.map((idea) => (
                      <li
                        key={idea.id}
                        className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                      >
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => void openIdeaDetail(idea.id)}
                            className="text-left text-[14.5px] font-semibold text-white hover:underline"
                          >
                            {idea.title}
                          </button>
                          <p className="mt-0.5 text-[12px] text-[#737373]">
                            {idea.category} · @{idea.author.username} · W{" "}
                            {idea.wVotes} / L {idea.lVotes}
                          </p>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1 px-3 text-[11.5px]"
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
                                    body: { featured: true },
                                  },
                                ),
                              "Added to Featured.",
                            )
                          }
                        >
                          <Star className="size-3" />
                          Feature
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}

          {/* ======================== 4. USERS ======================== */}
          {section === "users" && (
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["all", "active", "suspended"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setUserStatus(s);
                        setUserPage(1);
                      }}
                      className={cn(
                        "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium capitalize transition-colors",
                        userStatus === s
                          ? "border-white bg-white text-black"
                          : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                      )}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                  <Input
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search @username, email, Clerk ID…"
                    className="h-9 pl-8 text-[13px]"
                  />
                </div>
              </div>

              {usersError && (
                <SectionErrorState
                  message={usersError}
                  onRetry={() => void loadUsers()}
                />
              )}

              {usersLoading && users.length === 0 ? (
                <TableSkeleton rows={6} />
              ) : users.length === 0 ? (
                <EmptyQueueState
                  title="No matching accounts"
                  description="No registered users match your current filter or search term."
                />
              ) : (
                <>
                  <div className="overflow-x-auto rounded-[8px] border border-[#222222] bg-[#080808]">
                    <table className="w-full min-w-[780px] text-left">
                      <thead>
                        <tr className="border-b border-[#181818] text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]">
                          <th className="px-4 py-3">Account</th>
                          <th className="px-4 py-3">Role &amp; status</th>
                          <th className="px-4 py-3">Activity</th>
                          <th className="px-4 py-3">Joined</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181818]">
                        {users.map((account) => {
                          const isSelf = account.clerkUserId === user?._id;
                          return (
                            <tr
                              key={account.clerkUserId}
                              className="align-top transition-colors hover:bg-[#111111]/60"
                            >
                              <td className="px-4 py-3.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void openUserDetail(account.clerkUserId)
                                  }
                                  className="text-left text-[14.5px] font-semibold text-white hover:underline"
                                >
                                  {account.displayName}
                                </button>
                                <p className="text-[12px] text-[#a1a1a1]">
                                  @{account.username}
                                  {account.email ? ` · ${account.email}` : ""}
                                </p>
                                <p className="mt-0.5 font-mono text-[11px] text-[#737373]">
                                  {account.clerkUserId}
                                </p>
                              </td>
                              <td className="px-4 py-3.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <StatusMark
                                    tone={
                                      account.role === "admin"
                                        ? "ochre"
                                        : "neutral"
                                    }
                                  >
                                    {account.role}
                                  </StatusMark>
                                  <StatusMark
                                    tone={
                                      account.status === "active"
                                        ? "win"
                                        : "lose"
                                    }
                                  >
                                    {account.status}
                                  </StatusMark>
                                </div>
                                {account.suspendedReason && (
                                  <p className="mt-1.5 max-w-[14rem] text-[11.5px] text-[#e36d6d]">
                                    {account.suspendedReason}
                                  </p>
                                )}
                              </td>
                              <td className="px-4 py-3.5 text-[12px] tabular-nums text-[#a1a1a1]">
                                <span>
                                  {formatCount(account.ideasCount)} ideas
                                </span>
                                <span className="mx-1.5 text-[#383838]">·</span>
                                <span>
                                  {formatCount(account.votesCount)} votes
                                </span>
                                <span className="mx-1.5 text-[#383838]">·</span>
                                <span>
                                  {formatCount(account.commentsCount)} comments
                                </span>
                              </td>
                              <td className="px-4 py-3.5 text-[12px] tabular-nums text-[#737373]">
                                {formatDate(toMs(account.createdAt))}
                              </td>
                              <td className="px-4 py-3.5 text-right">
                                <div className="inline-flex flex-wrap justify-end gap-1.5">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-2.5 text-[11.5px]"
                                    onClick={() =>
                                      void openUserDetail(account.clerkUserId)
                                    }
                                  >
                                    Profile
                                  </Button>
                                  {isSelf ? (
                                    <span className="self-center px-1.5 text-[11.5px] text-[#737373]">
                                      You
                                    </span>
                                  ) : account.status === "active" ? (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 gap-1 border-[#e36d6d]/35 px-2.5 text-[11.5px] text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]"
                                      disabled={
                                        busyKey === `usr:${account.clerkUserId}`
                                      }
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
                                      className="h-8 gap-1 border-[#4caf78]/35 px-2.5 text-[11.5px] text-[#4caf78] hover:bg-[#102219] hover:text-[#4caf78]"
                                      disabled={
                                        busyKey === `usr:${account.clerkUserId}`
                                      }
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
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    pagination={usersPagination}
                    onPageChange={setUserPage}
                    disabled={usersLoading}
                  />
                </>
              )}
            </section>
          )}

          {/* ======================== 5. COMMENTS ======================== */}
          {section === "comments" && (
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { value: "all", label: "All" },
                      { value: "published", label: "Published" },
                      { value: "removed", label: "Hidden / Removed" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => {
                        setCommentStatus(s.value);
                        setCommentPage(1);
                      }}
                      className={cn(
                        "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors",
                        commentStatus === s.value
                          ? "border-white bg-white text-black"
                          : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setCommentReportedOnly((prev) => !prev);
                      setCommentPage(1);
                    }}
                    className={cn(
                      "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium transition-colors",
                      commentReportedOnly
                        ? "border-[#e36d6d]/50 bg-[#261515] text-[#e36d6d]"
                        : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                    )}
                  >
                    Reported only
                  </button>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                  <Input
                    value={commentSearch}
                    onChange={(e) => {
                      setCommentSearch(e.target.value);
                      setCommentPage(1);
                    }}
                    placeholder="Search comment, @user, idea…"
                    className="h-9 pl-8 text-[13px]"
                  />
                </div>
              </div>

              {commentsError && (
                <SectionErrorState
                  message={commentsError}
                  onRetry={() => void loadComments()}
                />
              )}

              {commentsLoading && comments.length === 0 ? (
                <TableSkeleton rows={5} />
              ) : comments.length === 0 ? (
                <EmptyQueueState
                  title="No matching comments"
                  description="No discussion comments match the current filter or reported-only selection."
                />
              ) : (
                <>
                  <ul className="divide-y divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                    {comments.map((comment) => (
                      <li key={comment.id} className="px-5 py-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[12px]">
                              <StatusMark
                                tone={
                                  comment.status === "published"
                                    ? "win"
                                    : "lose"
                                }
                              >
                                {comment.status === "published"
                                  ? "published"
                                  : "hidden"}
                              </StatusMark>
                              {comment.openReportsCount > 0 && (
                                <StatusMark tone="lose">
                                  {comment.openReportsCount} report
                                  {comment.openReportsCount > 1 ? "s" : ""}
                                </StatusMark>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  void openUserDetail(
                                    comment.author.clerkUserId,
                                  )
                                }
                                className="font-semibold text-white hover:underline"
                              >
                                @{comment.author.username}
                              </button>
                              {comment.author.status === "suspended" && (
                                <StatusMark tone="lose">Suspended</StatusMark>
                              )}
                              <span className="text-[#737373]">
                                · {relativeTime(toMs(comment.createdAt))} on{" "}
                                <Link
                                  to={`/idea/${comment.ideaSlug}#discussion`}
                                  className="text-[#e5e5e5] underline decoration-[#383838] underline-offset-2 hover:text-white hover:decoration-white"
                                >
                                  {comment.ideaTitle}
                                </Link>
                              </span>
                            </div>
                            <p className="mt-2 max-w-3xl whitespace-pre-line text-[13.5px] leading-relaxed text-[#e5e5e5]">
                              {comment.content}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {comment.status === "published" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 border-[#e36d6d]/35 px-2.5 text-[11.5px] text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]"
                                disabled={busyKey === `cmt:${comment.id}`}
                                onClick={() => setConfirmRemoveComment(comment)}
                              >
                                <EyeOff className="size-3" />
                                Hide
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1.5 px-2.5 text-[11.5px]"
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
                  <PaginationBar
                    pagination={commentsPagination}
                    onPageChange={setCommentPage}
                    disabled={commentsLoading}
                  />
                </>
              )}
            </section>
          )}

          {/* ======================== 6. REPORTS ======================== */}
          {section === "reports" && (
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      "pending",
                      "open",
                      "reviewed",
                      "resolved",
                      "dismissed",
                      "all",
                    ] as const
                  ).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setReportStatus(s);
                        setReportPage(1);
                      }}
                      className={cn(
                        "rounded-[6px] border px-3 py-1.5 text-[12px] font-medium capitalize transition-colors",
                        reportStatus === s
                          ? "border-white bg-white text-black"
                          : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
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
                      onClick={() => {
                        setReportTargetType(t);
                        setReportPage(1);
                      }}
                      className={cn(
                        "rounded-[6px] border px-2.5 py-1.5 text-[12px] font-medium capitalize transition-colors",
                        reportTargetType === t
                          ? "border-[#383838] bg-[#181818] text-white"
                          : "border-[#222222] bg-black text-[#737373] hover:text-white",
                      )}
                    >
                      {t === "all" ? "All targets" : `${t}s`}
                    </button>
                  ))}
                </div>
              </div>

              {reportsError && (
                <SectionErrorState
                  message={reportsError}
                  onRetry={() => void loadReports()}
                />
              )}

              {reportsLoading && reports.length === 0 ? (
                <TableSkeleton rows={5} />
              ) : reports.length === 0 ? (
                <EmptyQueueState
                  title="No matching reports"
                  description="The moderation queue for this filter is clear."
                />
              ) : (
                <>
                  <ul className="divide-y divide-[#181818] overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                    {reports.map((report) => (
                      <li key={report.id} className="px-5 py-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[12px]">
                              <StatusMark
                                tone={
                                  report.status === "open"
                                    ? "lose"
                                    : report.status === "reviewed"
                                      ? "ochre"
                                      : report.status === "resolved"
                                        ? "win"
                                        : "neutral"
                                }
                              >
                                {report.status}
                              </StatusMark>
                              <StatusMark tone="neutral">
                                {report.targetType}
                              </StatusMark>
                              <span className="font-semibold text-white">
                                {REASON_LABELS[report.reason] ?? report.reason}
                              </span>
                              <span className="text-[#737373]">
                                · {relativeTime(toMs(report.createdAt))} ·
                                reported by @{report.reporter.username}
                              </span>
                            </div>

                            {report.target ? (
                              <div className="mt-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  {report.target.href ? (
                                    <Link
                                      to={report.target.href}
                                      className="inline-flex items-center gap-1 text-[15px] font-semibold text-white hover:underline"
                                    >
                                      {report.target.label}
                                      <ArrowUpRight className="size-3.5" />
                                    </Link>
                                  ) : (
                                    <span className="text-[15px] font-semibold text-white">
                                      {report.target.label}
                                    </span>
                                  )}
                                  <StatusMark
                                    tone={
                                      report.target.removed
                                        ? "lose"
                                        : report.target.status ===
                                              "published" ||
                                            report.target.status === "active"
                                          ? "win"
                                          : "neutral"
                                    }
                                  >
                                    {report.target.status}
                                  </StatusMark>
                                </div>
                                {report.target.excerpt && (
                                  <p className="mt-1 line-clamp-2 max-w-2xl text-[13px] leading-relaxed text-[#a1a1a1]">
                                    {report.target.excerpt}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mt-2 text-[12.5px] text-[#737373]">
                                Target record ({report.targetId}) is no longer
                                present.
                              </p>
                            )}

                            {report.details && (
                              <p className="mt-2.5 max-w-2xl rounded-[6px] border border-[#222222] bg-black px-3.5 py-2.5 text-[12.5px] text-[#e5e5e5]">
                                Reporter note: {report.details}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            {report.targetType === "idea" &&
                              report.target &&
                              report.target.status !== "removed" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1 px-2.5 text-[11.5px]"
                                  disabled={
                                    busyKey === `idea:${report.target.id}`
                                  }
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
                                                report.target!.status ===
                                                "published"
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
                                  {report.target.status === "published"
                                    ? "Hide idea"
                                    : "Restore idea"}
                                </Button>
                              )}

                            {report.targetType === "comment" &&
                              report.target && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className={cn(
                                    "h-8 gap-1 px-2.5 text-[11.5px]",
                                    report.target.status === "published" &&
                                      "border-[#e36d6d]/35 text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]",
                                  )}
                                  disabled={
                                    busyKey === `comment:${report.target.id}`
                                  }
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
                                                report.target!.status ===
                                                "published"
                                                  ? "removed"
                                                  : "published",
                                            },
                                          },
                                        ),
                                      report.target!.status === "published"
                                        ? "Comment hidden."
                                        : "Comment restored.",
                                    )
                                  }
                                >
                                  {report.target.status === "published"
                                    ? "Hide comment"
                                    : "Restore comment"}
                                </Button>
                              )}

                            {report.targetType === "user" &&
                              report.target &&
                              report.target.id !== user?._id && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className={cn(
                                    "h-8 gap-1 px-2.5 text-[11.5px]",
                                    report.target.status === "active" &&
                                      "border-[#e36d6d]/35 text-[#e36d6d] hover:bg-[#261515] hover:text-[#e36d6d]",
                                  )}
                                  disabled={
                                    busyKey === `user:${report.target.id}`
                                  }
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
                                  {report.target.status === "active"
                                    ? "Suspend user"
                                    : "Restore user"}
                                </Button>
                              )}

                            {report.status === "open" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 px-2.5 text-[11.5px]"
                                disabled={busyKey === `report:${report.id}`}
                                onClick={() =>
                                  void runAction(
                                    `report:${report.id}`,
                                    () =>
                                      apiJson(
                                        `/api/admin/reports/${report.id}`,
                                        {
                                          method: "PATCH",
                                          getToken,
                                          body: { status: "reviewed" },
                                        },
                                      ),
                                    "Report marked reviewed.",
                                  )
                                }
                              >
                                Mark reviewed
                              </Button>
                            )}

                            {(report.status === "open" ||
                              report.status === "reviewed") && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-8 gap-1 px-3 text-[11.5px]"
                                  disabled={busyKey === `report:${report.id}`}
                                  onClick={() =>
                                    void runAction(
                                      `report:${report.id}`,
                                      () =>
                                        apiJson(
                                          `/api/admin/reports/${report.id}`,
                                          {
                                            method: "PATCH",
                                            getToken,
                                            body: { status: "resolved" },
                                          },
                                        ),
                                      "Report resolved.",
                                    )
                                  }
                                >
                                  <Check className="size-3" />
                                  Resolve
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 px-2.5 text-[11.5px] text-[#737373] hover:text-white"
                                  disabled={busyKey === `report:${report.id}`}
                                  onClick={() =>
                                    void runAction(
                                      `report:${report.id}`,
                                      () =>
                                        apiJson(
                                          `/api/admin/reports/${report.id}`,
                                          {
                                            method: "PATCH",
                                            getToken,
                                            body: { status: "dismissed" },
                                          },
                                        ),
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
                  <PaginationBar
                    pagination={reportsPagination}
                    onPageChange={setReportPage}
                    disabled={reportsLoading}
                  />
                </>
              )}
            </section>
          )}

          {/* ======================== 7. ACTIVITY LOG ======================== */}
          {section === "logs" && (
            <section className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { value: "all", label: "All actions" },
                    { value: "idea.hide", label: "Hide idea" },
                    { value: "idea.restore", label: "Restore idea" },
                    { value: "idea.remove", label: "Remove idea" },
                    { value: "idea.feature", label: "Feature" },
                    { value: "comment.remove", label: "Hide comment" },
                    { value: "report.review", label: "Review report" },
                    { value: "report.resolve", label: "Resolve report" },
                    { value: "user.suspend", label: "Suspend user" },
                    { value: "user.restore", label: "Restore user" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setLogAction(opt.value);
                        setLogPage(1);
                      }}
                      className={cn(
                        "rounded-[6px] border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                        logAction === opt.value
                          ? "border-white bg-white text-black"
                          : "border-[#222222] bg-[#080808] text-[#a1a1a1] hover:border-[#383838] hover:text-white",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#737373]" />
                  <Input
                    value={logSearch}
                    onChange={(e) => {
                      setLogSearch(e.target.value);
                      setLogPage(1);
                    }}
                    placeholder="Search actor, target, metadata…"
                    className="h-9 pl-8 text-[13px]"
                  />
                </div>
              </div>

              {logsError && (
                <SectionErrorState
                  message={logsError}
                  onRetry={() => void loadLogs()}
                />
              )}

              {logsLoading && logs.length === 0 ? (
                <TableSkeleton rows={6} />
              ) : logs.length === 0 ? (
                <EmptyQueueState
                  title="No audit events recorded"
                  description="Every administrative moderation action is permanently appended here."
                />
              ) : (
                <>
                  <div className="overflow-x-auto rounded-[8px] border border-[#222222] bg-[#080808]">
                    <table className="w-full min-w-[740px] text-left">
                      <thead>
                        <tr className="border-b border-[#181818] text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]">
                          <th className="px-4 py-3">Timestamp</th>
                          <th className="px-4 py-3">Administrator</th>
                          <th className="px-4 py-3">Action</th>
                          <th className="px-4 py-3">Target</th>
                          <th className="px-4 py-3">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181818] text-[12.5px]">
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
                            <tr
                              key={entry.id}
                              className="align-top transition-colors hover:bg-[#111111]/60"
                            >
                              <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-[#737373]">
                                <span className="block text-white">
                                  {relativeTime(toMs(entry.createdAt))}
                                </span>
                                <span className="text-[11px]">
                                  {formatDate(toMs(entry.createdAt))}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <span className="font-medium text-white">
                                  {entry.actorUsername
                                    ? `@${entry.actorUsername}`
                                    : entry.actorClerkUserId}
                                </span>
                                <span className="block font-mono text-[11px] text-[#737373]">
                                  {entry.actorClerkUserId}
                                </span>
                              </td>
                              <td className="px-4 py-3.5">
                                <StatusMark
                                  tone={
                                    entry.action.includes("remove") ||
                                    entry.action.includes("suspend")
                                      ? "lose"
                                      : entry.action.includes("feature") ||
                                          entry.action.includes("review")
                                        ? "ochre"
                                        : entry.action.includes("restore") ||
                                            entry.action.includes("resolve")
                                          ? "win"
                                          : "neutral"
                                  }
                                >
                                  {ACTION_LABELS[entry.action] ?? entry.action}
                                </StatusMark>
                              </td>
                              <td className="px-4 py-3.5 font-mono text-[11.5px] text-[#a1a1a1]">
                                {entry.targetType}:{entry.targetId.slice(0, 14)}
                                {entry.targetId.length > 14 ? "…" : ""}
                              </td>
                              <td className="px-4 py-3.5 text-[#a1a1a1]">
                                {title && (
                                  <span className="text-white">{title}</span>
                                )}
                                {reason && (
                                  <span className="block text-[12px]">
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
                  <PaginationBar
                    pagination={logsPagination}
                    onPageChange={setLogPage}
                    disabled={logsLoading}
                  />
                </>
              )}
            </section>
          )}

          {/* ======================== 8. PLATFORM SETTINGS ======================== */}
          {section === "settings" && (
            <section className="mt-6 space-y-6">
              {settingsError && (
                <SectionErrorState
                  message={settingsError}
                  onRetry={() => void loadSettings()}
                />
              )}

              {settingsLoading && !platformSettings ? (
                <TableSkeleton rows={5} />
              ) : platformSettings ? (
                <>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                        Authentication &amp; access guardrails
                      </p>
                      <dl className="mt-4 divide-y divide-[#181818] text-[13px]">
                        <div className="flex items-center justify-between py-2.5">
                          <dt className="text-[#a1a1a1]">
                            Server Clerk JWT verification
                          </dt>
                          <dd>
                            <StatusMark
                              tone={
                                platformSettings.environment
                                  .clerkServerConfigured
                                  ? "win"
                                  : "lose"
                              }
                            >
                              {platformSettings.environment
                                .clerkServerConfigured
                                ? "Configured"
                                : "Missing"}
                            </StatusMark>
                          </dd>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <dt className="text-[#a1a1a1]">
                            ADMIN_CLERK_USER_ID allowlist
                          </dt>
                          <dd className="flex items-center gap-2">
                            <span className="font-mono text-[12px] tabular-nums text-[#737373]">
                              {platformSettings.environment.adminAllowlistCount}{" "}
                              ID
                              {platformSettings.environment
                                .adminAllowlistCount === 1
                                ? ""
                                : "s"}
                            </span>
                            <StatusMark
                              tone={
                                platformSettings.environment
                                  .adminAllowlistConfigured
                                  ? "win"
                                  : "lose"
                              }
                            >
                              {platformSettings.environment
                                .adminAllowlistConfigured
                                ? "Active"
                                : "Locked"}
                            </StatusMark>
                          </dd>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <dt className="text-[#a1a1a1]">
                            Neon PostgreSQL connection
                          </dt>
                          <dd>
                            <StatusMark
                              tone={
                                platformSettings.environment.databaseConnected
                                  ? "win"
                                  : "lose"
                              }
                            >
                              {platformSettings.environment.databaseConnected
                                ? "Connected"
                                : "Disconnected"}
                            </StatusMark>
                          </dd>
                        </div>
                        <div className="flex items-center justify-between py-2.5">
                          <dt className="text-[#a1a1a1]">Runtime mode</dt>
                          <dd className="font-mono text-[12px] text-white">
                            {platformSettings.environment.nodeEnv}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-[8px] border border-[#222222] bg-[#080808] p-5">
                      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#737373]">
                        Enforced server policies
                      </p>
                      <dl className="mt-4 divide-y divide-[#181818] text-[13px]">
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-[#a1a1a1]">Audit logging</dt>
                          <dd className="text-right font-medium text-white">
                            {platformSettings.policies.auditLogMode}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-[#a1a1a1]">
                            Moderation deletion
                          </dt>
                          <dd className="text-right font-medium text-white">
                            {platformSettings.policies.deletionMode}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-[#a1a1a1]">
                            Public write rate limit
                          </dt>
                          <dd className="font-mono text-[12px] tabular-nums text-white">
                            {
                              platformSettings.policies.rateLimits
                                .publicWritesPerMinute
                            }{" "}
                            req / min
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 py-2.5">
                          <dt className="text-[#a1a1a1]">
                            Admin read / write rate limits
                          </dt>
                          <dd className="font-mono text-[12px] tabular-nums text-white">
                            {
                              platformSettings.policies.rateLimits
                                .adminReadsPerMinute
                            }{" "}
                            /{" "}
                            {
                              platformSettings.policies.rateLimits
                                .adminWritesPerMinute
                            }{" "}
                            req / min
                          </dd>
                        </div>
                      </dl>
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-[8px] border border-[#222222] bg-[#080808]">
                    <div className="flex items-center justify-between border-b border-[#181818] px-5 py-3.5">
                      <h2 className="text-[15px] font-semibold text-white">
                        Neon PostgreSQL table inventory
                      </h2>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 gap-1.5 px-2.5 text-[11.5px]"
                        onClick={() => void loadSettings()}
                      >
                        <RefreshCw className="size-3" />
                        Recheck
                      </Button>
                    </div>
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-[#181818] text-[11px] font-medium uppercase tracking-[0.06em] text-[#737373]">
                          <th className="px-5 py-2.5">Table</th>
                          <th className="px-5 py-2.5 text-right">Row count</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#181818] text-[13px]">
                        {platformSettings.tables.map((tbl) => (
                          <tr key={tbl.name}>
                            <td className="px-5 py-3 font-mono text-[12.5px] text-white">
                              {tbl.name}
                            </td>
                            <td className="px-5 py-3 text-right font-mono tabular-nums text-[#a1a1a1]">
                              {formatCount(tbl.rowCount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
            </section>
          )}
        </div>
      </div>

      {/* Inspection & Confirmation Modals */}
      <IdeaDetailDialog
        open={ideaDetailOpen}
        onOpenChange={setIdeaDetailOpen}
        loading={ideaDetailLoading}
        error={ideaDetailError}
        idea={ideaDetail}
        busyKey={busyKey}
        onToggleFeature={(idea) =>
          void runAction(
            `feat:${idea.id}`,
            () =>
              apiJson(`/api/admin/ideas/${idea.id}/featured`, {
                method: "PATCH",
                getToken,
                body: { featured: !idea.featured },
              }),
            idea.featured ? "Removed from Featured." : "Added to Featured.",
          )
        }
        onToggleHide={(idea) =>
          void runAction(
            `idea-st:${idea.id}`,
            () =>
              apiJson(`/api/admin/ideas/${idea.id}/status`, {
                method: "PATCH",
                getToken,
                body: {
                  status: idea.status === "published" ? "hidden" : "published",
                },
              }),
            idea.status === "published"
              ? "Idea hidden from public feeds."
              : "Idea restored to published.",
          )
        }
        onRequestRemove={(idea) => setConfirmRemoveIdea(idea)}
      />

      <UserDetailDialog
        open={userDetailOpen}
        onOpenChange={setUserDetailOpen}
        loading={userDetailLoading}
        error={userDetailError}
        detail={userDetail}
        isSelf={userDetail?.clerkUserId === user?._id}
        onRequestSuspend={(detail) => {
          setSuspendReason("");
          setSuspendTarget({
            clerkUserId: detail.clerkUserId,
            username: `@${detail.username}`,
          });
        }}
        onRestoreUser={(detail) =>
          void runAction(
            `usr:${detail.clerkUserId}`,
            () =>
              apiJson(
                `/api/admin/users/${encodeURIComponent(detail.clerkUserId)}/status`,
                {
                  method: "PATCH",
                  getToken,
                  body: { status: "active" },
                },
              ),
            `Restored @${detail.username}.`,
          )
        }
      />

      <ModerationDialogs
        confirmRemoveIdea={confirmRemoveIdea}
        onCloseRemoveIdea={() => setConfirmRemoveIdea(null)}
        onConfirmRemoveIdea={(target) => {
          setConfirmRemoveIdea(null);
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
        confirmRemoveComment={confirmRemoveComment}
        onCloseRemoveComment={() => setConfirmRemoveComment(null)}
        onConfirmRemoveComment={(target) => {
          setConfirmRemoveComment(null);
          void runAction(
            `cmt:${target.id}`,
            () =>
              apiJson(`/api/admin/comments/${target.id}/status`, {
                method: "PATCH",
                getToken,
                body: { status: "removed" },
              }),
            "Comment hidden.",
          );
        }}
        suspendTarget={suspendTarget}
        suspendReason={suspendReason}
        onSuspendReasonChange={setSuspendReason}
        onCloseSuspend={() => setSuspendTarget(null)}
        onConfirmSuspend={(target, reason) => {
          setSuspendTarget(null);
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
      />
    </div>
  );
}
