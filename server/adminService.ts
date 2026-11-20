import type { QueryResult, QueryResultRow } from "pg";
import type { VerifiedAdminContext } from "./adminAuth.ts";
import { getDbPool, isDatabaseConfigured } from "./db.ts";
import { HttpError } from "./errors.ts";
import { ensureSchema, getAdminAllowlist } from "./schema.ts";

export interface Queryable {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>;
}

export interface AdminDbAdapter {
  ensureReady(): Promise<void>;
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[],
  ): Promise<QueryResult<T>>;
  withTransaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T>;
}

export function createDefaultAdminDbAdapter(): AdminDbAdapter {
  return {
    async ensureReady() {
      await ensureSchema();
    },
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values: unknown[] = [],
    ) {
      return getDbPool().query<T>(text, values);
    },
    async withTransaction<T>(fn: (tx: Queryable) => Promise<T>): Promise<T> {
      const client = await getDbPool().connect();
      try {
        await client.query("BEGIN");
        const result = await fn(client);
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
  };
}

function assertAdminContext(admin: VerifiedAdminContext): void {
  if (!admin?.clerkUserId || admin.role !== "admin") {
    throw new HttpError(403, "Forbidden: administrator context required.");
  }
}

async function recordAuditLog(
  tx: Queryable,
  admin: VerifiedAdminContext,
  entry: {
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await tx.query(
    `INSERT INTO public.admin_audit_logs (
       actor_clerk_user_id, action, target_type, target_id, metadata
     )
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      admin.clerkUserId,
      entry.action,
      entry.targetType,
      entry.targetId,
      JSON.stringify(entry.metadata ?? {}),
    ],
  );
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

function normalizePagination(
  pageInput?: number,
  limitInput?: number,
  defaultLimit = 20,
  maxLimit = 100,
): { page: number; limit: number; offset: number } {
  const limit = Math.min(Math.max(Math.trunc(limitInput ?? defaultLimit), 1), maxLimit);
  const page = Math.max(Math.trunc(pageInput ?? 1), 1);
  return { page, limit, offset: (page - 1) * limit };
}

function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  const safeTotal = Math.max(total, 0);
  const totalPages = Math.max(Math.ceil(safeTotal / limit), 1);
  return {
    total: safeTotal,
    page: Math.min(page, totalPages),
    limit,
    totalPages,
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export interface AdminStatsSummary {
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
}

export interface AdminIdeaRecord {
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
}

export interface AdminIdeaDetailRecord extends AdminIdeaRecord {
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
}

export interface AdminReportRecord {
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
}

export interface AdminCommentRecord {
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
}

export interface AdminUserRecord {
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
}

export interface AdminUserDetailRecord extends AdminUserRecord {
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
}

export interface AdminAuditLogRecord {
  id: string;
  actorClerkUserId: string;
  actorUsername: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminOverviewPayload {
  stats: AdminStatsSummary;
  recentActivity: AdminAuditLogRecord[];
  recentIdeas: AdminIdeaRecord[];
}

export interface AdminPlatformSettingsPayload {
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
}

export function createAdminService(
  db: AdminDbAdapter = createDefaultAdminDbAdapter(),
) {
  const getAdminStats = async (
    admin: VerifiedAdminContext,
  ): Promise<AdminStatsSummary> => {
    assertAdminContext(admin);
    await db.ensureReady();

    const res = await db.query<{
      total_ideas: string;
      published_ideas: string;
      hidden_ideas: string;
      removed_ideas: string;
      featured_ideas: string;
      total_votes: string;
      w_votes: string;
      l_votes: string;
      total_comments: string;
      removed_comments: string;
      open_reports: string;
      reviewed_reports: string;
      total_users: string;
      suspended_users: string;
      audit_events_24h: string;
      total_audit_events: string;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM public.ideas) AS total_ideas,
        (SELECT COUNT(*) FROM public.ideas WHERE status = 'published') AS published_ideas,
        (SELECT COUNT(*) FROM public.ideas WHERE status = 'hidden') AS hidden_ideas,
        (SELECT COUNT(*) FROM public.ideas WHERE status = 'removed') AS removed_ideas,
        (SELECT COUNT(*) FROM public.ideas WHERE featured = TRUE AND status = 'published') AS featured_ideas,
        (SELECT COUNT(*) FROM public.votes) AS total_votes,
        (SELECT COUNT(*) FROM public.votes WHERE vote_type = 'W') AS w_votes,
        (SELECT COUNT(*) FROM public.votes WHERE vote_type = 'L') AS l_votes,
        (SELECT COUNT(*) FROM public.comments WHERE status = 'published') AS total_comments,
        (SELECT COUNT(*) FROM public.comments WHERE status = 'removed') AS removed_comments,
        (SELECT COUNT(*) FROM public.reports WHERE status = 'open') AS open_reports,
        (SELECT COUNT(*) FROM public.reports WHERE status = 'reviewed') AS reviewed_reports,
        (SELECT COUNT(*) FROM public.users) AS total_users,
        (SELECT COUNT(*) FROM public.users WHERE status = 'suspended') AS suspended_users,
        (SELECT COUNT(*) FROM public.admin_audit_logs WHERE created_at >= NOW() - INTERVAL '24 hours') AS audit_events_24h,
        (SELECT COUNT(*) FROM public.admin_audit_logs) AS total_audit_events
    `);

    const row = res.rows[0]!;
    const openReports = Number(row.open_reports);
    const reviewedReports = Number(row.reviewed_reports);
    return {
      totalIdeas: Number(row.total_ideas),
      publishedIdeas: Number(row.published_ideas),
      hiddenIdeas: Number(row.hidden_ideas),
      removedIdeas: Number(row.removed_ideas),
      featuredIdeas: Number(row.featured_ideas),
      totalVotes: Number(row.total_votes),
      wVotes: Number(row.w_votes),
      lVotes: Number(row.l_votes),
      totalComments: Number(row.total_comments),
      removedComments: Number(row.removed_comments),
      openReports,
      reviewedReports,
      pendingReports: openReports + reviewedReports,
      totalUsers: Number(row.total_users),
      suspendedUsers: Number(row.suspended_users),
      auditEvents24h: Number(row.audit_events_24h),
      totalAuditEvents: Number(row.total_audit_events),
    };
  };

  const listAdminIdeas = async (
    admin: VerifiedAdminContext,
    filters: {
      status?: "all" | "published" | "hidden" | "removed";
      featured?: "all" | "featured" | "unfeatured";
      search?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<PaginatedResult<AdminIdeaRecord>> => {
    assertAdminContext(admin);
    await db.ensureReady();

    const status = filters.status ?? "all";
    const featuredFilter = filters.featured ?? "all";
    const search = filters.search?.trim() ?? "";
    const { page, limit, offset } = normalizePagination(
      filters.page,
      filters.limit,
      20,
      200,
    );

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status !== "all") {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }
    if (featuredFilter === "featured") {
      conditions.push(`i.featured = TRUE`);
    } else if (featuredFilter === "unfeatured") {
      conditions.push(`i.featured = FALSE`);
    }
    if (search) {
      params.push(`%${escapeLikePattern(search)}%`);
      conditions.push(
        `(i.title ILIKE $${params.length} ESCAPE '\\' OR i.category ILIKE $${params.length} ESCAPE '\\' OR u.username ILIKE $${params.length} ESCAPE '\\' OR i.slug ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await db.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM public.ideas i
       JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
       ${whereClause}`,
      params,
    );
    const total = Number(countRes.rows[0]?.cnt ?? 0);

    const orderBy =
      featuredFilter === "featured"
        ? `i.featured_at DESC NULLS LAST, i.created_at DESC`
        : `i.created_at DESC`;

    const dataParams = [...params, limit, offset];
    const res = await db.query<{
      id: string;
      title: string;
      slug: string;
      short_description: string;
      category: string;
      website_url: string | null;
      status: "published" | "hidden" | "removed";
      featured: boolean;
      featured_at: string | null;
      w_votes: number;
      l_votes: number;
      comment_count: number;
      deleted_at: string | null;
      created_at: string;
      clerk_user_id: string;
      username: string;
      display_name: string;
      author_status: "active" | "suspended";
    }>(
      `SELECT
         i.id,
         i.title,
         i.slug,
         i.short_description,
         i.category,
         i.website_url,
         i.status,
         i.featured,
         i.featured_at,
         i.w_votes,
         i.l_votes,
         i.comment_count,
         i.deleted_at,
         i.created_at,
         u.clerk_user_id,
         u.username,
         u.display_name,
         u.status AS author_status
       FROM public.ideas i
       JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams,
    );

    return {
      items: res.rows.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        shortDescription: r.short_description,
        category: r.category,
        websiteUrl: r.website_url,
        status: r.status,
        featured: r.featured,
        featuredAt: r.featured_at,
        wVotes: r.w_votes,
        lVotes: r.l_votes,
        commentCount: r.comment_count,
        deletedAt: r.deleted_at,
        createdAt: r.created_at,
        author: {
          clerkUserId: r.clerk_user_id,
          username: r.username,
          displayName: r.display_name,
          status: r.author_status,
        },
      })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  };

  const listAdminAuditLogs = async (
    admin: VerifiedAdminContext,
    filters: {
      action?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {},
  ): Promise<PaginatedResult<AdminAuditLogRecord>> => {
    assertAdminContext(admin);
    await db.ensureReady();

    const action = filters.action?.trim() ?? "";
    const search = filters.search?.trim() ?? "";
    const { page, limit, offset } = normalizePagination(
      filters.page,
      filters.limit,
      25,
      250,
    );

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (action && action !== "all") {
      params.push(action);
      conditions.push(`l.action = $${params.length}`);
    }
    if (search) {
      params.push(`%${escapeLikePattern(search)}%`);
      conditions.push(
        `(l.action ILIKE $${params.length} ESCAPE '\\' OR l.target_id ILIKE $${params.length} ESCAPE '\\' OR l.actor_clerk_user_id ILIKE $${params.length} ESCAPE '\\' OR COALESCE(u.username, '') ILIKE $${params.length} ESCAPE '\\' OR l.metadata::text ILIKE $${params.length} ESCAPE '\\')`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await db.query<{ cnt: string }>(
      `SELECT COUNT(*)::text AS cnt
       FROM public.admin_audit_logs l
       LEFT JOIN public.users u ON u.clerk_user_id = l.actor_clerk_user_id
       ${whereClause}`,
      params,
    );
    const total = Number(countRes.rows[0]?.cnt ?? 0);

    const dataParams = [...params, limit, offset];
    const res = await db.query<{
      id: string;
      actor_clerk_user_id: string;
      actor_username: string | null;
      action: string;
      target_type: string;
      target_id: string;
      metadata: Record<string, unknown>;
      created_at: string;
    }>(
      `SELECT
         l.id,
         l.actor_clerk_user_id,
         u.username AS actor_username,
         l.action,
         l.target_type,
         l.target_id,
         l.metadata,
         l.created_at
       FROM public.admin_audit_logs l
       LEFT JOIN public.users u ON u.clerk_user_id = l.actor_clerk_user_id
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams,
    );

    return {
      items: res.rows.map((r) => ({
        id: r.id,
        actorClerkUserId: r.actor_clerk_user_id,
        actorUsername: r.actor_username,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        metadata: r.metadata ?? {},
        createdAt: r.created_at,
      })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  };

  return {
    getAdminStats,

    async getAdminOverview(
      admin: VerifiedAdminContext,
    ): Promise<AdminOverviewPayload> {
      assertAdminContext(admin);
      await db.ensureReady();

      const [stats, recentLogs, recentIdeas] = await Promise.all([
        getAdminStats(admin),
        listAdminAuditLogs(admin, { page: 1, limit: 8 }),
        listAdminIdeas(admin, { page: 1, limit: 6 }),
      ]);

      return {
        stats,
        recentActivity: recentLogs.items,
        recentIdeas: recentIdeas.items,
      };
    },

    listAdminIdeas,

    async getAdminIdeaDetail(
      admin: VerifiedAdminContext,
      ideaId: string,
    ): Promise<AdminIdeaDetailRecord> {
      assertAdminContext(admin);
      await db.ensureReady();

      const res = await db.query<{
        id: string;
        title: string;
        slug: string;
        short_description: string;
        description: string;
        category: string;
        website_url: string | null;
        status: "published" | "hidden" | "removed";
        featured: boolean;
        featured_at: string | null;
        w_votes: number;
        l_votes: number;
        comment_count: number;
        deleted_at: string | null;
        created_at: string;
        updated_at: string;
        clerk_user_id: string;
        username: string;
        display_name: string;
        author_status: "active" | "suspended";
        open_reports_count: string;
      }>(
        `SELECT
           i.id,
           i.title,
           i.slug,
           i.short_description,
           i.description,
           i.category,
           i.website_url,
           i.status,
           i.featured,
           i.featured_at,
           i.w_votes,
           i.l_votes,
           i.comment_count,
           i.deleted_at,
           i.created_at,
           i.updated_at,
           u.clerk_user_id,
           u.username,
           u.display_name,
           u.status AS author_status,
           (
             SELECT COUNT(*)
             FROM public.reports r
             WHERE r.target_type = 'idea'
               AND r.target_id = i.id::text
               AND r.status IN ('open', 'reviewed')
           )::text AS open_reports_count
         FROM public.ideas i
         JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
         WHERE i.id = $1
         LIMIT 1`,
        [ideaId],
      );

      const r = res.rows[0];
      if (!r) {
        throw new HttpError(404, "Idea not found.");
      }

      const commentsRes = await db.query<{
        id: string;
        content: string;
        status: "published" | "removed";
        created_at: string;
        username: string;
      }>(
        `SELECT
           c.id,
           c.content,
           c.status,
           c.created_at,
           u.username
         FROM public.comments c
         JOIN public.users u ON u.clerk_user_id = c.clerk_user_id
         WHERE c.idea_id = $1
         ORDER BY c.created_at DESC
         LIMIT 8`,
        [ideaId],
      );

      return {
        id: r.id,
        title: r.title,
        slug: r.slug,
        shortDescription: r.short_description,
        description: r.description,
        category: r.category,
        websiteUrl: r.website_url,
        status: r.status,
        featured: r.featured,
        featuredAt: r.featured_at,
        wVotes: r.w_votes,
        lVotes: r.l_votes,
        commentCount: r.comment_count,
        deletedAt: r.deleted_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        openReportsCount: Number(r.open_reports_count),
        author: {
          clerkUserId: r.clerk_user_id,
          username: r.username,
          displayName: r.display_name,
          status: r.author_status,
        },
        recentComments: commentsRes.rows.map((c) => ({
          id: c.id,
          content: c.content,
          status: c.status,
          createdAt: c.created_at,
          authorUsername: c.username,
        })),
      };
    },

    async setAdminIdeaStatus(
      admin: VerifiedAdminContext,
      ideaId: string,
      nextStatus: "published" | "hidden" | "removed",
      reason?: string,
    ): Promise<{ id: string; status: "published" | "hidden" | "removed" }> {
      assertAdminContext(admin);
      await db.ensureReady();

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          title: string;
          status: "published" | "hidden" | "removed";
          featured: boolean;
        }>(
          `SELECT id, title, status, featured
           FROM public.ideas
           WHERE id = $1
           LIMIT 1`,
          [ideaId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "Idea not found.");
        }

        const updated = await tx.query<{
          id: string;
          status: "published" | "hidden" | "removed";
        }>(
          `UPDATE public.ideas
           SET
             status = $2,
             featured = CASE WHEN $2 != 'published' THEN FALSE ELSE featured END,
             featured_at = CASE WHEN $2 != 'published' THEN NULL ELSE featured_at END,
             deleted_at = CASE WHEN $2 = 'removed' THEN NOW() ELSE NULL END,
             updated_at = NOW()
           WHERE id = $1
           RETURNING id, status`,
          [ideaId, nextStatus],
        );

        const action =
          nextStatus === "removed"
            ? "idea.remove"
            : nextStatus === "hidden"
              ? "idea.hide"
              : "idea.restore";

        await recordAuditLog(tx, admin, {
          action,
          targetType: "idea",
          targetId: ideaId,
          metadata: {
            title: row.title,
            previousStatus: row.status,
            nextStatus,
            ...(reason?.trim() ? { reason: reason.trim() } : {}),
          },
        });

        return updated.rows[0]!;
      });
    },

    async setAdminIdeaFeatured(
      admin: VerifiedAdminContext,
      ideaId: string,
      featured: boolean,
    ): Promise<{ id: string; featured: boolean }> {
      assertAdminContext(admin);
      await db.ensureReady();

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          title: string;
          status: string;
          featured: boolean;
        }>(
          `SELECT id, title, status, featured
           FROM public.ideas
           WHERE id = $1
           LIMIT 1`,
          [ideaId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "Idea not found.");
        }
        if (featured && row.status !== "published") {
          throw new HttpError(
            400,
            "Only published ideas can be featured.",
          );
        }

        const updated = await tx.query<{ id: string; featured: boolean }>(
          `UPDATE public.ideas
           SET
             featured = $2,
             featured_at = CASE WHEN $2 THEN NOW() ELSE NULL END,
             updated_at = NOW()
           WHERE id = $1
           RETURNING id, featured`,
          [ideaId, featured],
        );

        await recordAuditLog(tx, admin, {
          action: featured ? "idea.feature" : "idea.unfeature",
          targetType: "idea",
          targetId: ideaId,
          metadata: {
            title: row.title,
            previousFeatured: row.featured,
            featured,
          },
        });

        return updated.rows[0]!;
      });
    },

    async listAdminReports(
      admin: VerifiedAdminContext,
      filters: {
        status?: "pending" | "open" | "reviewed" | "resolved" | "dismissed" | "all";
        targetType?: "all" | "idea" | "comment" | "user";
        page?: number;
        limit?: number;
      } = {},
    ): Promise<PaginatedResult<AdminReportRecord>> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "open";
      const targetType = filters.targetType ?? "all";
      const { page, limit, offset } = normalizePagination(
        filters.page,
        filters.limit,
        20,
        200,
      );

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status === "pending") {
        conditions.push(`r.status IN ('open', 'reviewed')`);
      } else if (status !== "all") {
        params.push(status);
        conditions.push(`r.status = $${params.length}`);
      }
      if (targetType !== "all") {
        params.push(targetType);
        conditions.push(`r.target_type = $${params.length}`);
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const countRes = await db.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM public.reports r
         ${whereClause}`,
        params,
      );
      const total = Number(countRes.rows[0]?.cnt ?? 0);

      const dataParams = [...params, limit, offset];
      const res = await db.query<{
        id: string;
        created_at: string;
        reason: string;
        details: string | null;
        status: "open" | "reviewed" | "resolved" | "dismissed";
        resolved_by: string | null;
        resolved_at: string | null;
        target_type: "idea" | "comment" | "user";
        target_id: string;
        reporter_clerk_user_id: string;
        reporter_username: string;
        reporter_display_name: string;
        idea_id: string | null;
        idea_title: string | null;
        idea_short: string | null;
        idea_slug: string | null;
        idea_status: string | null;
        comment_id: string | null;
        comment_content: string | null;
        comment_status: string | null;
        comment_idea_slug: string | null;
        target_user_id: string | null;
        target_username: string | null;
        target_display_name: string | null;
        target_user_bio: string | null;
        target_user_status: string | null;
      }>(
        `SELECT
           r.id,
           r.created_at,
           r.reason,
           r.details,
           r.status,
           r.resolved_by,
           r.resolved_at,
           r.target_type,
           r.target_id,
           rep.clerk_user_id AS reporter_clerk_user_id,
           rep.username AS reporter_username,
           rep.display_name AS reporter_display_name,
           i.id::text AS idea_id,
           i.title AS idea_title,
           i.short_description AS idea_short,
           i.slug AS idea_slug,
           i.status AS idea_status,
           c.id::text AS comment_id,
           c.content AS comment_content,
           c.status AS comment_status,
           ci.slug AS comment_idea_slug,
           tu.clerk_user_id AS target_user_id,
           tu.username AS target_username,
           tu.display_name AS target_display_name,
           tu.bio AS target_user_bio,
           tu.status AS target_user_status
         FROM public.reports r
         JOIN public.users rep ON rep.clerk_user_id = r.reporter_clerk_user_id
         LEFT JOIN public.ideas i
           ON r.target_type = 'idea' AND i.id::text = r.target_id
         LEFT JOIN public.comments c
           ON r.target_type = 'comment' AND c.id::text = r.target_id
         LEFT JOIN public.ideas ci
           ON c.idea_id = ci.id
         LEFT JOIN public.users tu
           ON r.target_type = 'user' AND tu.clerk_user_id = r.target_id
         ${whereClause}
         ORDER BY
           CASE
             WHEN r.status = 'open' THEN 0
             WHEN r.status = 'reviewed' THEN 1
             ELSE 2
           END ASC,
           r.created_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      );

      return {
        items: res.rows.map((row) => {
          let target: AdminReportRecord["target"] = null;
          if (row.target_type === "idea" && row.idea_id) {
            target = {
              id: row.idea_id,
              label: row.idea_title ?? "Untitled idea",
              excerpt: row.idea_short ?? "",
              href: row.idea_slug ? `/idea/${row.idea_slug}` : undefined,
              status: row.idea_status ?? "published",
              removed: row.idea_status !== "published",
            };
          } else if (row.target_type === "comment" && row.comment_id) {
            target = {
              id: row.comment_id,
              label: "Comment",
              excerpt: row.comment_content ?? "",
              href: row.comment_idea_slug
                ? `/idea/${row.comment_idea_slug}#discussion`
                : undefined,
              status: row.comment_status ?? "published",
              removed: row.comment_status === "removed",
            };
          } else if (row.target_type === "user" && row.target_user_id) {
            target = {
              id: row.target_user_id,
              label: `${row.target_display_name ?? row.target_username} (@${row.target_username})`,
              excerpt:
                row.target_user_bio?.trim() ||
                `Account status: ${row.target_user_status ?? "active"}`,
              href: row.target_username
                ? `/profile/${row.target_username}`
                : undefined,
              status: row.target_user_status ?? "active",
              removed: row.target_user_status === "suspended",
            };
          }

          return {
            id: row.id,
            createdAt: row.created_at,
            reason: row.reason,
            details: row.details,
            status: row.status,
            resolvedBy: row.resolved_by,
            resolvedAt: row.resolved_at,
            targetType: row.target_type,
            targetId: row.target_id,
            reporter: {
              clerkUserId: row.reporter_clerk_user_id,
              username: row.reporter_username,
              displayName: row.reporter_display_name,
            },
            target,
          };
        }),
        pagination: buildPaginationMeta(total, page, limit),
      };
    },

    async resolveAdminReport(
      admin: VerifiedAdminContext,
      reportId: string,
      status: "reviewed" | "resolved" | "dismissed",
      note?: string,
    ): Promise<{ id: string; status: "reviewed" | "resolved" | "dismissed" }> {
      assertAdminContext(admin);
      await db.ensureReady();

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          status: "open" | "reviewed" | "resolved" | "dismissed";
          target_type: string;
          target_id: string;
          reason: string;
        }>(
          `SELECT id, status, target_type, target_id, reason
           FROM public.reports
           WHERE id = $1
           LIMIT 1
           FOR UPDATE`,
          [reportId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "Report not found.");
        }

        if (row.status === "resolved" || row.status === "dismissed") {
          throw new HttpError(
            409,
            `This report has already been ${row.status}.`,
          );
        }

        if (row.status === "reviewed" && status === "reviewed") {
          return { id: row.id, status: "reviewed" };
        }

        const updated = await tx.query<{
          id: string;
          status: "reviewed" | "resolved" | "dismissed";
        }>(
          `UPDATE public.reports
           SET
             status = $2,
             resolved_by = $3,
             resolved_at = NOW()
           WHERE id = $1
           RETURNING id, status`,
          [reportId, status, admin.clerkUserId],
        );

        const action =
          status === "reviewed"
            ? "report.review"
            : status === "resolved"
              ? "report.resolve"
              : "report.dismiss";

        await recordAuditLog(tx, admin, {
          action,
          targetType: "report",
          targetId: reportId,
          metadata: {
            reportTargetType: row.target_type,
            reportTargetId: row.target_id,
            reason: row.reason,
            previousStatus: row.status,
            nextStatus: status,
            ...(note?.trim() ? { note: note.trim() } : {}),
          },
        });

        return updated.rows[0]!;
      });
    },

    async listAdminComments(
      admin: VerifiedAdminContext,
      filters: {
        status?: "all" | "published" | "removed";
        reportedOnly?: boolean;
        search?: string;
        page?: number;
        limit?: number;
      } = {},
    ): Promise<PaginatedResult<AdminCommentRecord>> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "all";
      const reportedOnly = Boolean(filters.reportedOnly);
      const search = filters.search?.trim() ?? "";
      const { page, limit, offset } = normalizePagination(
        filters.page,
        filters.limit,
        20,
        200,
      );

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`c.status = $${params.length}`);
      }
      if (reportedOnly) {
        conditions.push(
          `EXISTS (
             SELECT 1 FROM public.reports r
             WHERE r.target_type = 'comment'
               AND r.target_id = c.id::text
               AND r.status IN ('open', 'reviewed')
           )`,
        );
      }
      if (search) {
        params.push(`%${escapeLikePattern(search)}%`);
        conditions.push(
          `(c.content ILIKE $${params.length} ESCAPE '\\' OR u.username ILIKE $${params.length} ESCAPE '\\' OR i.title ILIKE $${params.length} ESCAPE '\\')`,
        );
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const countRes = await db.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM public.comments c
         JOIN public.ideas i ON i.id = c.idea_id
         JOIN public.users u ON u.clerk_user_id = c.clerk_user_id
         ${whereClause}`,
        params,
      );
      const total = Number(countRes.rows[0]?.cnt ?? 0);

      const dataParams = [...params, limit, offset];
      const res = await db.query<{
        id: string;
        idea_id: string;
        idea_title: string;
        idea_slug: string;
        content: string;
        status: "published" | "removed";
        open_reports_count: string;
        deleted_at: string | null;
        deleted_by: string | null;
        created_at: string;
        clerk_user_id: string;
        username: string;
        display_name: string;
        author_status: "active" | "suspended";
      }>(
        `SELECT
           c.id,
           c.idea_id,
           i.title AS idea_title,
           i.slug AS idea_slug,
           c.content,
           c.status,
           COALESCE(rc.cnt, 0)::text AS open_reports_count,
           c.deleted_at,
           c.deleted_by,
           c.created_at,
           u.clerk_user_id,
           u.username,
           u.display_name,
           u.status AS author_status
         FROM public.comments c
         JOIN public.ideas i ON i.id = c.idea_id
         JOIN public.users u ON u.clerk_user_id = c.clerk_user_id
         LEFT JOIN (
           SELECT target_id, COUNT(*) AS cnt
           FROM public.reports
           WHERE target_type = 'comment' AND status IN ('open', 'reviewed')
           GROUP BY target_id
         ) rc ON rc.target_id = c.id::text
         ${whereClause}
         ORDER BY c.created_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      );

      return {
        items: res.rows.map((r) => ({
          id: r.id,
          ideaId: r.idea_id,
          ideaTitle: r.idea_title,
          ideaSlug: r.idea_slug,
          content: r.content,
          status: r.status,
          openReportsCount: Number(r.open_reports_count),
          deletedAt: r.deleted_at,
          deletedBy: r.deleted_by,
          createdAt: r.created_at,
          author: {
            clerkUserId: r.clerk_user_id,
            username: r.username,
            displayName: r.display_name,
            status: r.author_status,
          },
        })),
        pagination: buildPaginationMeta(total, page, limit),
      };
    },

    async setAdminCommentStatus(
      admin: VerifiedAdminContext,
      commentId: string,
      nextStatus: "published" | "removed",
      reason?: string,
    ): Promise<{ id: string; status: "published" | "removed" }> {
      assertAdminContext(admin);
      await db.ensureReady();

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          idea_id: string;
          status: "published" | "removed";
          content: string;
        }>(
          `SELECT id, idea_id, status, content
           FROM public.comments
           WHERE id = $1
           LIMIT 1`,
          [commentId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "Comment not found.");
        }

        const updated = await tx.query<{
          id: string;
          status: "published" | "removed";
        }>(
          `UPDATE public.comments
           SET
             status = $2,
             deleted_at = CASE WHEN $2 = 'removed' THEN NOW() ELSE NULL END,
             deleted_by = CASE WHEN $2 = 'removed' THEN $3 ELSE NULL END,
             updated_at = NOW()
           WHERE id = $1
           RETURNING id, status`,
          [commentId, nextStatus, admin.clerkUserId],
        );

        if (row.status !== nextStatus) {
          await tx.query(
            `UPDATE public.ideas
             SET comment_count = (
               SELECT COUNT(*)::int
               FROM public.comments
               WHERE idea_id = $1 AND status = 'published'
             )
             WHERE id = $1`,
            [row.idea_id],
          );
        }

        await recordAuditLog(tx, admin, {
          action:
            nextStatus === "removed" ? "comment.remove" : "comment.restore",
          targetType: "comment",
          targetId: commentId,
          metadata: {
            ideaId: row.idea_id,
            excerpt: row.content.slice(0, 120),
            previousStatus: row.status,
            nextStatus,
            ...(reason?.trim() ? { reason: reason.trim() } : {}),
          },
        });

        return updated.rows[0]!;
      });
    },

    async listAdminUsers(
      admin: VerifiedAdminContext,
      filters: {
        status?: "all" | "active" | "suspended";
        search?: string;
        page?: number;
        limit?: number;
      } = {},
    ): Promise<PaginatedResult<AdminUserRecord>> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "all";
      const search = filters.search?.trim() ?? "";
      const { page, limit, offset } = normalizePagination(
        filters.page,
        filters.limit,
        20,
        200,
      );

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`u.status = $${params.length}`);
      }
      if (search) {
        params.push(`%${escapeLikePattern(search)}%`);
        conditions.push(
          `(u.username ILIKE $${params.length} ESCAPE '\\' OR u.display_name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(u.email, '') ILIKE $${params.length} ESCAPE '\\' OR u.clerk_user_id ILIKE $${params.length} ESCAPE '\\')`,
        );
      }

      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const countRes = await db.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM public.users u
         ${whereClause}`,
        params,
      );
      const total = Number(countRes.rows[0]?.cnt ?? 0);

      const dataParams = [...params, limit, offset];
      const res = await db.query<{
        clerk_user_id: string;
        email: string | null;
        username: string;
        display_name: string;
        avatar_url: string | null;
        role: "user" | "admin";
        status: "active" | "suspended";
        suspended_at: string | null;
        suspended_reason: string | null;
        created_at: string;
        ideas_count: string;
        votes_count: string;
        comments_count: string;
      }>(
        `SELECT
           u.clerk_user_id,
           u.email,
           u.username,
           u.display_name,
           u.avatar_url,
           u.role,
           u.status,
           u.suspended_at,
           u.suspended_reason,
           u.created_at,
           COALESCE(ic.cnt, 0)::text AS ideas_count,
           COALESCE(vc.cnt, 0)::text AS votes_count,
           COALESCE(cc.cnt, 0)::text AS comments_count
         FROM public.users u
         LEFT JOIN (
           SELECT clerk_user_id, COUNT(*) AS cnt
           FROM public.ideas
           WHERE status != 'removed'
           GROUP BY clerk_user_id
         ) ic ON ic.clerk_user_id = u.clerk_user_id
         LEFT JOIN (
           SELECT clerk_user_id, COUNT(*) AS cnt
           FROM public.votes
           GROUP BY clerk_user_id
         ) vc ON vc.clerk_user_id = u.clerk_user_id
         LEFT JOIN (
           SELECT clerk_user_id, COUNT(*) AS cnt
           FROM public.comments
           WHERE status = 'published'
           GROUP BY clerk_user_id
         ) cc ON cc.clerk_user_id = u.clerk_user_id
         ${whereClause}
         ORDER BY u.created_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      );

      return {
        items: res.rows.map((r) => ({
          clerkUserId: r.clerk_user_id,
          email: r.email,
          username: r.username,
          displayName: r.display_name,
          avatarUrl: r.avatar_url,
          role: r.role,
          status: r.status,
          suspendedAt: r.suspended_at,
          suspendedReason: r.suspended_reason,
          createdAt: r.created_at,
          ideasCount: Number(r.ideas_count),
          votesCount: Number(r.votes_count),
          commentsCount: Number(r.comments_count),
        })),
        pagination: buildPaginationMeta(total, page, limit),
      };
    },

    async getAdminUserDetail(
      admin: VerifiedAdminContext,
      targetClerkUserId: string,
    ): Promise<AdminUserDetailRecord> {
      assertAdminContext(admin);
      await db.ensureReady();

      const userRes = await db.query<{
        clerk_user_id: string;
        email: string | null;
        username: string;
        display_name: string;
        avatar_url: string | null;
        bio: string | null;
        role: "user" | "admin";
        status: "active" | "suspended";
        suspended_at: string | null;
        suspended_reason: string | null;
        created_at: string;
        updated_at: string;
        ideas_count: string;
        votes_count: string;
        comments_count: string;
        reports_against_count: string;
      }>(
        `SELECT
           u.clerk_user_id,
           u.email,
           u.username,
           u.display_name,
           u.avatar_url,
           u.bio,
           u.role,
           u.status,
           u.suspended_at,
           u.suspended_reason,
           u.created_at,
           u.updated_at,
           (SELECT COUNT(*) FROM public.ideas WHERE clerk_user_id = u.clerk_user_id AND status != 'removed')::text AS ideas_count,
           (SELECT COUNT(*) FROM public.votes WHERE clerk_user_id = u.clerk_user_id)::text AS votes_count,
           (SELECT COUNT(*) FROM public.comments WHERE clerk_user_id = u.clerk_user_id AND status = 'published')::text AS comments_count,
           (SELECT COUNT(*) FROM public.reports WHERE target_type = 'user' AND target_id = u.clerk_user_id)::text AS reports_against_count
         FROM public.users u
         WHERE u.clerk_user_id = $1
         LIMIT 1`,
        [targetClerkUserId],
      );

      const u = userRes.rows[0];
      if (!u) {
        throw new HttpError(404, "User account not found.");
      }

      const [ideasRes, commentsRes] = await Promise.all([
        db.query<{
          id: string;
          title: string;
          slug: string;
          status: "published" | "hidden" | "removed";
          featured: boolean;
          w_votes: number;
          l_votes: number;
          created_at: string;
        }>(
          `SELECT id, title, slug, status, featured, w_votes, l_votes, created_at
           FROM public.ideas
           WHERE clerk_user_id = $1
           ORDER BY created_at DESC
           LIMIT 6`,
          [targetClerkUserId],
        ),
        db.query<{
          id: string;
          idea_id: string;
          idea_title: string;
          idea_slug: string;
          content: string;
          status: "published" | "removed";
          created_at: string;
        }>(
          `SELECT c.id, c.idea_id, i.title AS idea_title, i.slug AS idea_slug, c.content, c.status, c.created_at
           FROM public.comments c
           JOIN public.ideas i ON i.id = c.idea_id
           WHERE c.clerk_user_id = $1
           ORDER BY c.created_at DESC
           LIMIT 6`,
          [targetClerkUserId],
        ),
      ]);

      return {
        clerkUserId: u.clerk_user_id,
        email: u.email,
        username: u.username,
        displayName: u.display_name,
        avatarUrl: u.avatar_url,
        bio: u.bio,
        role: u.role,
        status: u.status,
        suspendedAt: u.suspended_at,
        suspendedReason: u.suspended_reason,
        createdAt: u.created_at,
        updatedAt: u.updated_at,
        ideasCount: Number(u.ideas_count),
        votesCount: Number(u.votes_count),
        commentsCount: Number(u.comments_count),
        reportsAgainstCount: Number(u.reports_against_count),
        recentIdeas: ideasRes.rows.map((i) => ({
          id: i.id,
          title: i.title,
          slug: i.slug,
          status: i.status,
          featured: i.featured,
          wVotes: i.w_votes,
          lVotes: i.l_votes,
          createdAt: i.created_at,
        })),
        recentComments: commentsRes.rows.map((c) => ({
          id: c.id,
          ideaId: c.idea_id,
          ideaTitle: c.idea_title,
          ideaSlug: c.idea_slug,
          content: c.content,
          status: c.status,
          createdAt: c.created_at,
        })),
      };
    },

    async setAdminUserStatus(
      admin: VerifiedAdminContext,
      targetClerkUserId: string,
      nextStatus: "active" | "suspended",
      reason?: string,
    ): Promise<{
      clerkUserId: string;
      status: "active" | "suspended";
      suspendedReason: string | null;
    }> {
      assertAdminContext(admin);
      await db.ensureReady();

      if (
        targetClerkUserId === admin.clerkUserId &&
        nextStatus === "suspended"
      ) {
        throw new HttpError(
          400,
          "Administrators cannot suspend their own account.",
        );
      }

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          clerk_user_id: string;
          username: string;
          role: string;
          status: "active" | "suspended";
        }>(
          `SELECT clerk_user_id, username, role, status
           FROM public.users
           WHERE clerk_user_id = $1
           LIMIT 1`,
          [targetClerkUserId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "User account not found.");
        }

        const normalizedReason =
          nextStatus === "suspended" ? reason?.trim() || null : null;

        const updated = await tx.query<{
          clerk_user_id: string;
          status: "active" | "suspended";
          suspended_reason: string | null;
        }>(
          `UPDATE public.users
           SET
             status = $2,
             suspended_at = CASE WHEN $2 = 'suspended' THEN NOW() ELSE NULL END,
             suspended_reason = $3,
             updated_at = NOW()
           WHERE clerk_user_id = $1
           RETURNING clerk_user_id, status, suspended_reason`,
          [targetClerkUserId, nextStatus, normalizedReason],
        );

        await recordAuditLog(tx, admin, {
          action:
            nextStatus === "suspended" ? "user.suspend" : "user.restore",
          targetType: "user",
          targetId: targetClerkUserId,
          metadata: {
            username: row.username,
            previousStatus: row.status,
            nextStatus,
            ...(normalizedReason ? { reason: normalizedReason } : {}),
          },
        });

        const result = updated.rows[0]!;
        return {
          clerkUserId: result.clerk_user_id,
          status: result.status,
          suspendedReason: result.suspended_reason,
        };
      });
    },

    listAdminAuditLogs,

    async getAdminPlatformInfo(
      admin: VerifiedAdminContext,
    ): Promise<AdminPlatformSettingsPayload> {
      assertAdminContext(admin);
      await db.ensureReady();

      const countsRes = await db.query<{
        users_cnt: string;
        ideas_cnt: string;
        votes_cnt: string;
        comments_cnt: string;
        reports_cnt: string;
        logs_cnt: string;
      }>(`
        SELECT
          (SELECT COUNT(*) FROM public.users)::text AS users_cnt,
          (SELECT COUNT(*) FROM public.ideas)::text AS ideas_cnt,
          (SELECT COUNT(*) FROM public.votes)::text AS votes_cnt,
          (SELECT COUNT(*) FROM public.comments)::text AS comments_cnt,
          (SELECT COUNT(*) FROM public.reports)::text AS reports_cnt,
          (SELECT COUNT(*) FROM public.admin_audit_logs)::text AS logs_cnt
      `);

      const row = countsRes.rows[0]!;
      const allowlist = getAdminAllowlist();

      return {
        environment: {
          nodeEnv: process.env.NODE_ENV || "development",
          databaseConfigured: isDatabaseConfigured(),
          databaseConnected: true,
          clerkServerConfigured: Boolean(
            process.env.CLERK_SECRET_KEY?.trim() ||
              process.env.CLERK_JWT_KEY?.trim(),
          ),
          clerkPublishableConfigured: Boolean(
            process.env.VITE_CLERK_PUBLISHABLE_KEY?.trim(),
          ),
          adminAllowlistConfigured: allowlist.size > 0,
          adminAllowlistCount: allowlist.size,
        },
        policies: {
          auditLogMode: "Append-only (INSERT + SELECT)",
          deletionMode: "Soft deletion on ideas and comments",
          rateLimits: {
            publicWritesPerMinute: 60,
            adminReadsPerMinute: 180,
            adminWritesPerMinute: 60,
          },
        },
        tables: [
          { name: "public.users", rowCount: Number(row.users_cnt) },
          { name: "public.ideas", rowCount: Number(row.ideas_cnt) },
          { name: "public.votes", rowCount: Number(row.votes_cnt) },
          { name: "public.comments", rowCount: Number(row.comments_cnt) },
          { name: "public.reports", rowCount: Number(row.reports_cnt) },
          { name: "public.admin_audit_logs", rowCount: Number(row.logs_cnt) },
        ],
      };
    },
  };
}
