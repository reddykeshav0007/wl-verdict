export type AdminSection =
  | "overview"
  | "ideas"
  | "featured"
  | "users"
  | "comments"
  | "reports"
  | "logs"
  | "settings";

export type PaginationMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type AdminStats = {
  totalIdeas: number;
  publishedIdeas: number;
  hiddenIdeas: number;
  removedIdeas: number;
  featuredIdeas: number;
  totalVotes: number;
  wVotes: number;
  lVotes: number;
  totalComments: number;
  removedComments: number;
  openReports: number;
  reviewedReports: number;
  pendingReports: number;
  totalUsers: number;
  suspendedUsers: number;
  auditEvents24h: number;
  totalAuditEvents: number;
};

export type AdminIdea = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  category: string;
  websiteUrl: string | null;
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

export type AdminIdeaDetail = AdminIdea & {
  description: string;
  updatedAt: string;
  openReportsCount: number;
  recentComments: Array<{
    id: string;
    content: string;
    status: "published" | "removed";
    createdAt: string;
    authorUsername: string;
  }>;
};

export type AdminReport = {
  id: string;
  createdAt: string;
  reason: string;
  details: string | null;
  status: "open" | "reviewed" | "resolved" | "dismissed";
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

export type AdminComment = {
  id: string;
  ideaId: string;
  ideaTitle: string;
  ideaSlug: string;
  content: string;
  status: "published" | "removed";
  openReportsCount: number;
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

export type AdminUser = {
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

export type AdminUserDetail = AdminUser & {
  bio: string | null;
  updatedAt: string;
  reportsAgainstCount: number;
  recentIdeas: Array<{
    id: string;
    title: string;
    slug: string;
    status: "published" | "hidden" | "removed";
    featured: boolean;
    wVotes: number;
    lVotes: number;
    createdAt: string;
  }>;
  recentComments: Array<{
    id: string;
    ideaId: string;
    ideaTitle: string;
    ideaSlug: string;
    content: string;
    status: "published" | "removed";
    createdAt: string;
  }>;
};

export type AdminAuditLog = {
  id: string;
  actorClerkUserId: string;
  actorUsername: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

export type AdminOverviewPayload = {
  stats: AdminStats;
  recentActivity: AdminAuditLog[];
  recentIdeas: AdminIdea[];
};

export type AdminPlatformSettings = {
  environment: {
    nodeEnv: string;
    databaseConfigured: boolean;
    databaseConnected: boolean;
    clerkServerConfigured: boolean;
    clerkPublishableConfigured: boolean;
    adminAllowlistConfigured: boolean;
    adminAllowlistCount: number;
  };
  policies: {
    auditLogMode: string;
    deletionMode: string;
    rateLimits: {
      publicWritesPerMinute: number;
      adminReadsPerMinute: number;
      adminWritesPerMinute: number;
    };
  };
  tables: Array<{
    name: string;
    rowCount: number;
  }>;
};

export const REASON_LABELS: Record<string, string> = {
  spam: "Spam or promotion",
  harassment: "Harassment or abuse",
  misleading: "Misleading or false",
  "off-topic": "Off-topic",
  other: "Something else",
};

export const ACTION_LABELS: Record<string, string> = {
  "idea.hide": "Hid idea",
  "idea.restore": "Restored idea",
  "idea.remove": "Removed idea",
  "idea.feature": "Featured idea",
  "idea.unfeature": "Unfeatured idea",
  "comment.remove": "Hid comment",
  "comment.restore": "Restored comment",
  "report.review": "Reviewed report",
  "report.resolve": "Resolved report",
  "report.dismiss": "Dismissed report",
  "user.suspend": "Suspended user",
  "user.restore": "Restored user",
};
