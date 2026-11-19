import type { QueryResult, QueryResultRow } from "pg";
import type { VerifiedAdminContext } from "./adminAuth.ts";
import { getDbPool } from "./db.ts";
import { HttpError } from "./errors.ts";
import { ensureSchema } from "./schema.ts";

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

export interface AdminStatsSummary {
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
}

export interface AdminIdeaRecord {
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
}

export interface AdminReportRecord {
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
}

export interface AdminCommentRecord {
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

export function createAdminService(
  db: AdminDbAdapter = createDefaultAdminDbAdapter(),
) {
  return {
    async getAdminStats(
      admin: VerifiedAdminContext,
    ): Promise<AdminStatsSummary> {
      assertAdminContext(admin);
      await db.ensureReady();

      const res = await db.query<{
        total_ideas: string;
        published_ideas: string;
        hidden_ideas: string;
        removed_ideas: string;
        featured_ideas: string;
        total_votes: string;
        total_comments: string;
        removed_comments: string;
        open_reports: string;
        total_users: string;
        suspended_users: string;
        audit_events_24h: string;
      }>(`
        SELECT
          (SELECT COUNT(*) FROM public.ideas) AS total_ideas,
          (SELECT COUNT(*) FROM public.ideas WHERE status = 'published') AS published_ideas,
          (SELECT COUNT(*) FROM public.ideas WHERE status = 'hidden') AS hidden_ideas,
          (SELECT COUNT(*) FROM public.ideas WHERE status = 'removed') AS removed_ideas,
          (SELECT COUNT(*) FROM public.ideas WHERE featured = TRUE AND status != 'removed') AS featured_ideas,
          (SELECT COUNT(*) FROM public.votes) AS total_votes,
          (SELECT COUNT(*) FROM public.comments WHERE status = 'published') AS total_comments,
          (SELECT COUNT(*) FROM public.comments WHERE status = 'removed') AS removed_comments,
          (SELECT COUNT(*) FROM public.reports WHERE status = 'open') AS open_reports,
          (SELECT COUNT(*) FROM public.users) AS total_users,
          (SELECT COUNT(*) FROM public.users WHERE status = 'suspended') AS suspended_users,
          (SELECT COUNT(*) FROM public.admin_audit_logs WHERE created_at >= NOW() - INTERVAL '24 hours') AS audit_events_24h
      `);

      const row = res.rows[0]!;
      return {
        totalIdeas: Number(row.total_ideas),
        publishedIdeas: Number(row.published_ideas),
        hiddenIdeas: Number(row.hidden_ideas),
        removedIdeas: Number(row.removed_ideas),
        featuredIdeas: Number(row.featured_ideas),
        totalVotes: Number(row.total_votes),
        totalComments: Number(row.total_comments),
        removedComments: Number(row.removed_comments),
        openReports: Number(row.open_reports),
        totalUsers: Number(row.total_users),
        suspendedUsers: Number(row.suspended_users),
        auditEvents24h: Number(row.audit_events_24h),
      };
    },

    async listAdminIdeas(
      admin: VerifiedAdminContext,
      filters: {
        status?: "all" | "published" | "hidden" | "removed";
        search?: string;
        limit?: number;
      } = {},
    ): Promise<AdminIdeaRecord[]> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "all";
      const search = filters.search?.trim() ?? "";
      const limit = Math.min(Math.max(filters.limit ?? 60, 1), 200);

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`i.status = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        conditions.push(
          `(i.title ILIKE $${params.length} OR i.category ILIKE $${params.length} OR u.username ILIKE $${params.length})`,
        );
      }

      params.push(limit);
      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const res = await db.query<{
        id: string;
        title: string;
        slug: string;
        short_description: string;
        category: string;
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
         ORDER BY i.created_at DESC
         LIMIT $${params.length}`,
        params,
      );

      return res.rows.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        shortDescription: r.short_description,
        category: r.category,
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
      }));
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
             featured = CASE WHEN $2 = 'removed' THEN FALSE ELSE featured END,
             featured_at = CASE WHEN $2 = 'removed' THEN NULL ELSE featured_at END,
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
        status?: "open" | "resolved" | "dismissed" | "all";
        targetType?: "all" | "idea" | "comment" | "user";
        limit?: number;
      } = {},
    ): Promise<AdminReportRecord[]> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "open";
      const targetType = filters.targetType ?? "all";
      const limit = Math.min(Math.max(filters.limit ?? 80, 1), 200);

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`r.status = $${params.length}`);
      }
      if (targetType !== "all") {
        params.push(targetType);
        conditions.push(`r.target_type = $${params.length}`);
      }

      params.push(limit);
      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const res = await db.query<{
        id: string;
        created_at: string;
        reason: string;
        details: string | null;
        status: "open" | "resolved" | "dismissed";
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
           CASE WHEN r.status = 'open' THEN 0 ELSE 1 END ASC,
           r.created_at DESC
         LIMIT $${params.length}`,
        params,
      );

      return res.rows.map((row) => {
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
      });
    },

    async resolveAdminReport(
      admin: VerifiedAdminContext,
      reportId: string,
      status: "resolved" | "dismissed",
      note?: string,
    ): Promise<{ id: string; status: "resolved" | "dismissed" }> {
      assertAdminContext(admin);
      await db.ensureReady();

      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          status: string;
          target_type: string;
          target_id: string;
          reason: string;
        }>(
          `SELECT id, status, target_type, target_id, reason
           FROM public.reports
           WHERE id = $1
           LIMIT 1`,
          [reportId],
        );

        const row = existing.rows[0];
        if (!row) {
          throw new HttpError(404, "Report not found.");
        }

        const updated = await tx.query<{
          id: string;
          status: "resolved" | "dismissed";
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

        await recordAuditLog(tx, admin, {
          action: status === "resolved" ? "report.resolve" : "report.dismiss",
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
        search?: string;
        limit?: number;
      } = {},
    ): Promise<AdminCommentRecord[]> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "all";
      const search = filters.search?.trim() ?? "";
      const limit = Math.min(Math.max(filters.limit ?? 80, 1), 200);

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`c.status = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        conditions.push(
          `(c.content ILIKE $${params.length} OR u.username ILIKE $${params.length} OR i.title ILIKE $${params.length})`,
        );
      }

      params.push(limit);
      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

      const res = await db.query<{
        id: string;
        idea_id: string;
        idea_title: string;
        idea_slug: string;
        content: string;
        status: "published" | "removed";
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
         ${whereClause}
         ORDER BY c.created_at DESC
         LIMIT $${params.length}`,
        params,
      );

      return res.rows.map((r) => ({
        id: r.id,
        ideaId: r.idea_id,
        ideaTitle: r.idea_title,
        ideaSlug: r.idea_slug,
        content: r.content,
        status: r.status,
        deletedAt: r.deleted_at,
        deletedBy: r.deleted_by,
        createdAt: r.created_at,
        author: {
          clerkUserId: r.clerk_user_id,
          username: r.username,
          displayName: r.display_name,
          status: r.author_status,
        },
      }));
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
        limit?: number;
      } = {},
    ): Promise<AdminUserRecord[]> {
      assertAdminContext(admin);
      await db.ensureReady();

      const status = filters.status ?? "all";
      const search = filters.search?.trim() ?? "";
      const limit = Math.min(Math.max(filters.limit ?? 80, 1), 200);

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (status !== "all") {
        params.push(status);
        conditions.push(`u.status = $${params.length}`);
      }
      if (search) {
        params.push(`%${search}%`);
        conditions.push(
          `(u.username ILIKE $${params.length} OR u.display_name ILIKE $${params.length} OR COALESCE(u.email, '') ILIKE $${params.length} OR u.clerk_user_id ILIKE $${params.length})`,
        );
      }

      params.push(limit);
      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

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
         LIMIT $${params.length}`,
        params,
      );

      return res.rows.map((r) => ({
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
      }));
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

    async listAdminAuditLogs(
      admin: VerifiedAdminContext,
      filters: { action?: string; limit?: number } = {},
    ): Promise<AdminAuditLogRecord[]> {
      assertAdminContext(admin);
      await db.ensureReady();

      const action = filters.action?.trim() ?? "";
      const limit = Math.min(Math.max(filters.limit ?? 100, 1), 250);

      const conditions: string[] = [];
      const params: unknown[] = [];

      if (action && action !== "all") {
        params.push(action);
        conditions.push(`l.action = $${params.length}`);
      }

      params.push(limit);
      const whereClause =
        conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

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
         LIMIT $${params.length}`,
        params,
      );

      return res.rows.map((r) => ({
        id: r.id,
        actorClerkUserId: r.actor_clerk_user_id,
        actorUsername: r.actor_username,
        action: r.action,
        targetType: r.target_type,
        targetId: r.target_id,
        metadata: r.metadata ?? {},
        createdAt: r.created_at,
      }));
    },
  };
}
