import crypto from "node:crypto";
import type { AdminDbAdapter } from "./adminService.ts";
import { createDefaultAdminDbAdapter } from "./adminService.ts";
import { HttpError, isPgUniqueViolation } from "./errors.ts";

export interface PublicIdeaItem {
  _id: string;
  _creationTime: number;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  websiteUrl?: string;
  status: "published" | "hidden" | "removed";
  featured: boolean;
  wVotes: number;
  lVotes: number;
  commentCount: number;
  author: {
    username: string;
    displayName: string;
    avatarUrl?: string;
  };
}

function toMs(iso: string | Date): number {
  return new Date(iso).getTime();
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "idea"}-${suffix}`;
}

export function createPublicService(
  db: AdminDbAdapter = createDefaultAdminDbAdapter(),
) {
  return {
    async getPlatformStats(): Promise<{
      ideas: number;
      votes: number;
      comments: number;
    }> {
      await db.ensureReady();
      const res = await db.query<{
        ideas: string;
        votes: string;
        comments: string;
      }>(`
        SELECT
          (SELECT COUNT(*) FROM public.ideas WHERE status = 'published') AS ideas,
          (SELECT COUNT(*) FROM public.votes v JOIN public.ideas i ON i.id = v.idea_id WHERE i.status = 'published') AS votes,
          (SELECT COUNT(*) FROM public.comments c JOIN public.ideas i ON i.id = c.idea_id WHERE c.status = 'published' AND i.status = 'published') AS comments
      `);
      const row = res.rows[0]!;
      return {
        ideas: Number(row.ideas),
        votes: Number(row.votes),
        comments: Number(row.comments),
      };
    },

    async listPublicIdeas(params: {
      sort?: "trending" | "new" | "featured" | "topW" | "topL";
      category?: string;
      limit?: number;
    }): Promise<PublicIdeaItem[]> {
      await db.ensureReady();
      const sort = params.sort ?? "trending";
      const category = params.category?.trim() || null;
      const limit = Math.min(Math.max(params.limit ?? 20, 1), 50);

      const conditions = [`i.status = 'published'`];
      const values: unknown[] = [];

      if (sort === "featured") {
        conditions.push(`i.featured = TRUE`);
      }
      if (category) {
        values.push(category);
        conditions.push(`i.category = $${values.length}`);
      }

      let orderBy =
        "(i.w_votes + i.l_votes + i.comment_count * 2) DESC, i.last_activity_at DESC";
      if (sort === "new") {
        orderBy = "i.created_at DESC";
      } else if (sort === "featured") {
        orderBy = "i.featured_at DESC NULLS LAST, i.created_at DESC";
      } else if (sort === "topW") {
        orderBy = "i.w_votes DESC, i.created_at DESC";
      } else if (sort === "topL") {
        orderBy = "i.l_votes DESC, i.created_at DESC";
      }

      values.push(limit);

      const res = await db.query<{
        id: string;
        created_at: string;
        title: string;
        slug: string;
        short_description: string;
        description: string;
        category: string;
        website_url: string | null;
        status: "published" | "hidden" | "removed";
        featured: boolean;
        w_votes: number;
        l_votes: number;
        comment_count: number;
        username: string;
        display_name: string;
        avatar_url: string | null;
      }>(
        `SELECT
           i.id,
           i.created_at,
           i.title,
           i.slug,
           i.short_description,
           i.description,
           i.category,
           i.website_url,
           i.status,
           i.featured,
           i.w_votes,
           i.l_votes,
           i.comment_count,
           u.username,
           u.display_name,
           u.avatar_url
         FROM public.ideas i
         JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
         WHERE ${conditions.join(" AND ")}
         ORDER BY ${orderBy}
         LIMIT $${values.length}`,
        values,
      );

      return res.rows.map((r) => ({
        _id: r.id,
        _creationTime: toMs(r.created_at),
        title: r.title,
        slug: r.slug,
        shortDescription: r.short_description,
        description: r.description,
        category: r.category,
        websiteUrl: r.website_url ?? undefined,
        status: r.status,
        featured: r.featured,
        wVotes: r.w_votes,
        lVotes: r.l_votes,
        commentCount: r.comment_count,
        author: {
          username: r.username,
          displayName: r.display_name,
          avatarUrl: r.avatar_url ?? undefined,
        },
      }));
    },

    async getIdeaBySlug(
      slug: string,
      viewer?: { clerkUserId?: string; isAdmin?: boolean },
    ) {
      await db.ensureReady();
      const res = await db.query<{
        id: string;
        created_at: string;
        clerk_user_id: string;
        title: string;
        slug: string;
        short_description: string;
        description: string;
        category: string;
        website_url: string | null;
        status: "published" | "hidden" | "removed";
        featured: boolean;
        w_votes: number;
        l_votes: number;
        comment_count: number;
        username: string;
        display_name: string;
        avatar_url: string | null;
        bio: string | null;
      }>(
        `SELECT
           i.id,
           i.created_at,
           i.clerk_user_id,
           i.title,
           i.slug,
           i.short_description,
           i.description,
           i.category,
           i.website_url,
           i.status,
           i.featured,
           i.w_votes,
           i.l_votes,
           i.comment_count,
           u.username,
           u.display_name,
           u.avatar_url,
           u.bio
         FROM public.ideas i
         JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
         WHERE i.slug = $1
         LIMIT 1`,
        [slug],
      );

      const row = res.rows[0];
      if (!row || row.status === "removed") {
        return null;
      }

      const isOwner = Boolean(
        viewer?.clerkUserId && viewer.clerkUserId === row.clerk_user_id,
      );
      const viewerIsAdmin = Boolean(viewer?.isAdmin);

      if (row.status === "hidden" && !isOwner && !viewerIsAdmin) {
        return null;
      }

      const countRes = await db.query<{ cnt: string }>(
        `SELECT COUNT(*)::text AS cnt
         FROM public.ideas
         WHERE clerk_user_id = $1 AND status = 'published'`,
        [row.clerk_user_id],
      );

      const relatedRes = await this.listPublicIdeas({
        category: row.category,
        sort: "trending",
        limit: 4,
      });

      return {
        idea: {
          _id: row.id,
          _creationTime: toMs(row.created_at),
          title: row.title,
          slug: row.slug,
          shortDescription: row.short_description,
          description: row.description,
          category: row.category,
          websiteUrl: row.website_url ?? undefined,
          status: row.status,
          featured: row.featured,
          wVotes: row.w_votes,
          lVotes: row.l_votes,
          commentCount: row.comment_count,
        },
        author: {
          clerkUserId: row.clerk_user_id,
          username: row.username,
          displayName: row.display_name,
          avatarUrl: row.avatar_url ?? undefined,
          bio: row.bio ?? undefined,
          ideasCount: Number(countRes.rows[0]?.cnt ?? 0),
        },
        isOwner,
        viewerIsAdmin,
        related: relatedRes.filter((item) => item._id !== row.id).slice(0, 3),
      };
    },

    async listIdeaComments(
      ideaId: string,
      viewer?: { clerkUserId?: string; isAdmin?: boolean },
    ) {
      await db.ensureReady();
      const ideaRes = await db.query<{
        id: string;
        clerk_user_id: string;
        status: "published" | "hidden" | "removed";
      }>(
        `SELECT id, clerk_user_id, status
         FROM public.ideas
         WHERE id = $1
         LIMIT 1`,
        [ideaId],
      );
      const idea = ideaRes.rows[0];
      if (!idea || idea.status === "removed") {
        return [];
      }
      const isOwner = Boolean(
        viewer?.clerkUserId && viewer.clerkUserId === idea.clerk_user_id,
      );
      if (idea.status === "hidden" && !isOwner && !viewer?.isAdmin) {
        return [];
      }

      const res = await db.query<{
        id: string;
        created_at: string;
        updated_at: string;
        clerk_user_id: string;
        content: string;
        username: string;
        display_name: string;
        avatar_url: string | null;
      }>(
        `SELECT
           c.id,
           c.created_at,
           c.updated_at,
           c.clerk_user_id,
           c.content,
           u.username,
           u.display_name,
           u.avatar_url
         FROM public.comments c
         JOIN public.users u ON u.clerk_user_id = c.clerk_user_id
         WHERE c.idea_id = $1 AND c.status = 'published'
         ORDER BY c.created_at DESC`,
        [ideaId],
      );

      return res.rows.map((r) => ({
        _id: r.id,
        _creationTime: toMs(r.created_at),
        updatedAt: toMs(r.updated_at),
        userId: r.clerk_user_id,
        content: r.content,
        author: {
          username: r.username,
          displayName: r.display_name,
          avatarUrl: r.avatar_url ?? undefined,
        },
      }));
    },

    async searchLedger(term: string) {
      await db.ensureReady();
      const escaped = term.trim().replace(/[\\%_]/g, (ch) => `\\${ch}`);
      const q = `%${escaped}%`;

      const [ideasRes, peopleRes] = await Promise.all([
        db.query<{
          id: string;
          created_at: string;
          title: string;
          slug: string;
          short_description: string;
          description: string;
          category: string;
          website_url: string | null;
          status: "published" | "hidden" | "removed";
          featured: boolean;
          w_votes: number;
          l_votes: number;
          comment_count: number;
          username: string;
          display_name: string;
          avatar_url: string | null;
        }>(
          `SELECT
             i.id,
             i.created_at,
             i.title,
             i.slug,
             i.short_description,
             i.description,
             i.category,
             i.website_url,
             i.status,
             i.featured,
             i.w_votes,
             i.l_votes,
             i.comment_count,
             u.username,
             u.display_name,
             u.avatar_url
           FROM public.ideas i
           JOIN public.users u ON u.clerk_user_id = i.clerk_user_id
           WHERE i.status = 'published'
             AND (
               i.title ILIKE $1 ESCAPE '\\'
               OR i.short_description ILIKE $1 ESCAPE '\\'
               OR i.description ILIKE $1 ESCAPE '\\'
               OR i.category ILIKE $1 ESCAPE '\\'
             )
           ORDER BY (i.w_votes + i.l_votes) DESC, i.created_at DESC
           LIMIT 25`,
          [q],
        ),
        db.query<{
          username: string;
          display_name: string;
          avatar_url: string | null;
        }>(
          `SELECT username, display_name, avatar_url
           FROM public.users
           WHERE status = 'active'
             AND (username ILIKE $1 ESCAPE '\\' OR display_name ILIKE $1 ESCAPE '\\')
           ORDER BY created_at DESC
           LIMIT 15`,
          [q],
        ),
      ]);

      return {
        ideas: ideasRes.rows.map((r) => ({
          _id: r.id,
          _creationTime: toMs(r.created_at),
          title: r.title,
          slug: r.slug,
          shortDescription: r.short_description,
          description: r.description,
          category: r.category,
          websiteUrl: r.website_url ?? undefined,
          status: r.status,
          featured: r.featured,
          wVotes: r.w_votes,
          lVotes: r.l_votes,
          commentCount: r.comment_count,
          author: {
            username: r.username,
            displayName: r.display_name,
            avatarUrl: r.avatar_url ?? undefined,
          },
        })),
        people: peopleRes.rows.map((u) => ({
          username: u.username,
          displayName: u.display_name,
          avatarUrl: u.avatar_url ?? undefined,
        })),
      };
    },

    async getPublicProfile(username: string, viewerClerkUserId?: string) {
      await db.ensureReady();
      const normalized = username.trim().toLowerCase();
      const userRes = await db.query<{
        clerk_user_id: string;
        username: string;
        display_name: string;
        bio: string | null;
        avatar_url: string | null;
        created_at: string;
      }>(
        `SELECT clerk_user_id, username, display_name, bio, avatar_url, created_at
         FROM public.users
         WHERE LOWER(username) = $1
         LIMIT 1`,
        [normalized],
      );

      const userRow = userRes.rows[0];
      if (!userRow) return null;

      const isOwner = Boolean(
        viewerClerkUserId && viewerClerkUserId === userRow.clerk_user_id,
      );

      const [ideasRes, votesCastRes] = await Promise.all([
        db.query<{
          id: string;
          created_at: string;
          title: string;
          slug: string;
          short_description: string;
          description: string;
          category: string;
          website_url: string | null;
          status: "published" | "hidden" | "removed";
          featured: boolean;
          w_votes: number;
          l_votes: number;
          comment_count: number;
        }>(
          `SELECT
             id, created_at, title, slug, short_description, description,
             category, website_url, status, featured, w_votes, l_votes, comment_count
           FROM public.ideas
           WHERE clerk_user_id = $1
             AND status != 'removed'
             ${isOwner ? "" : "AND status = 'published'"}
           ORDER BY created_at DESC`,
          [userRow.clerk_user_id],
        ),
        db.query<{ cnt: string }>(
          `SELECT COUNT(*)::text AS cnt FROM public.votes WHERE clerk_user_id = $1`,
          [userRow.clerk_user_id],
        ),
      ]);

      const publishedIdeas = ideasRes.rows.filter(
        (i) => i.status === "published",
      );
      const wVotes = publishedIdeas.reduce((sum, i) => sum + i.w_votes, 0);
      const lVotes = publishedIdeas.reduce((sum, i) => sum + i.l_votes, 0);

      return {
        profile: {
          clerkUserId: userRow.clerk_user_id,
          username: userRow.username,
          displayName: userRow.display_name,
          bio: userRow.bio ?? undefined,
          avatarUrl: userRow.avatar_url ?? undefined,
          _creationTime: toMs(userRow.created_at),
        },
        stats: {
          ideas: publishedIdeas.length,
          votesReceived: wVotes + lVotes,
          wVotes,
          lVotes,
          votesCast: Number(votesCastRes.rows[0]?.cnt ?? 0),
        },
        isOwner,
        ideas: ideasRes.rows.map((r) => ({
          _id: r.id,
          _creationTime: toMs(r.created_at),
          title: r.title,
          slug: r.slug,
          shortDescription: r.short_description,
          description: r.description,
          category: r.category,
          websiteUrl: r.website_url ?? undefined,
          status: r.status as "published" | "hidden",
          featured: r.featured,
          wVotes: r.w_votes,
          lVotes: r.l_votes,
          commentCount: r.comment_count,
        })),
      };
    },

    async getMyProfile(clerkUserId: string) {
      await db.ensureReady();
      const res = await db.query<{
        username: string;
        display_name: string;
        bio: string | null;
        avatar_url: string | null;
        created_at: string;
        updated_at: string;
      }>(
        `SELECT username, display_name, bio, avatar_url, created_at, updated_at
         FROM public.users
         WHERE clerk_user_id = $1
         LIMIT 1`,
        [clerkUserId],
      );
      const r = res.rows[0];
      if (!r) return null;
      return {
        username: r.username,
        displayName: r.display_name,
        bio: r.bio ?? undefined,
        avatarUrl: r.avatar_url ?? undefined,
        _creationTime: toMs(r.created_at),
        updatedAt: toMs(r.updated_at),
      };
    },

    /**
     * Updates ONLY safe public profile fields (`username`, `displayName`, `bio`, `avatarUrl`).
     * Never modifies `role` or `status`.
     */
    async updateMyProfile(
      clerkUserId: string,
      input: {
        username?: string;
        displayName?: string;
        bio?: string;
        avatarUrl?: string;
      },
    ) {
      await db.ensureReady();

      const existing = await db.query<{
        username: string;
        display_name: string;
        bio: string | null;
        avatar_url: string | null;
      }>(
        `SELECT username, display_name, bio, avatar_url
         FROM public.users
         WHERE clerk_user_id = $1
         LIMIT 1`,
        [clerkUserId],
      );
      const current = existing.rows[0];
      if (!current) {
        throw new HttpError(404, "User profile not found.");
      }

      const nextUsername =
        input.username !== undefined
          ? input.username.trim().toLowerCase()
          : current.username;
      const nextDisplayName =
        input.displayName !== undefined
          ? input.displayName.trim()
          : current.display_name;
      const nextBio =
        input.bio !== undefined ? input.bio.trim() || null : current.bio;
      const nextAvatarUrl =
        input.avatarUrl !== undefined
          ? input.avatarUrl.trim() || null
          : current.avatar_url;

      try {
        const updated = await db.query<{
          username: string;
          display_name: string;
          bio: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        }>(
          `UPDATE public.users
           SET
             username = $2,
             display_name = $3,
             bio = $4,
             avatar_url = $5,
             updated_at = NOW()
           WHERE clerk_user_id = $1
           RETURNING username, display_name, bio, avatar_url, created_at, updated_at`,
          [clerkUserId, nextUsername, nextDisplayName, nextBio, nextAvatarUrl],
        );
        const r = updated.rows[0]!;
        return {
          username: r.username,
          displayName: r.display_name,
          bio: r.bio ?? undefined,
          avatarUrl: r.avatar_url ?? undefined,
          _creationTime: toMs(r.created_at),
          updatedAt: toMs(r.updated_at),
        };
      } catch (err) {
        if (isPgUniqueViolation(err)) {
          throw new HttpError(409, "That username is already taken.");
        }
        throw err;
      }
    },

    async listMyIdeas(clerkUserId: string) {
      await db.ensureReady();
      const res = await db.query<{
        id: string;
        created_at: string;
        title: string;
        slug: string;
        short_description: string;
        description: string;
        category: string;
        website_url: string | null;
        status: "published" | "hidden" | "removed";
        w_votes: number;
        l_votes: number;
        comment_count: number;
      }>(
        `SELECT
           id, created_at, title, slug, short_description, description,
           category, website_url, status, w_votes, l_votes, comment_count
         FROM public.ideas
         WHERE clerk_user_id = $1 AND status != 'removed'
         ORDER BY created_at DESC`,
        [clerkUserId],
      );

      return res.rows.map((r) => ({
        _id: r.id,
        _creationTime: toMs(r.created_at),
        title: r.title,
        slug: r.slug,
        shortDescription: r.short_description,
        description: r.description,
        category: r.category,
        websiteUrl: r.website_url ?? undefined,
        status: r.status as "published" | "hidden",
        wVotes: r.w_votes,
        lVotes: r.l_votes,
        commentCount: r.comment_count,
      }));
    },

    async getMyVotes(clerkUserId: string) {
      await db.ensureReady();
      const res = await db.query<{
        idea_id: string;
        vote_type: "W" | "L";
        updated_at: string;
        idea_title: string;
        idea_slug: string;
        idea_category: string;
      }>(
        `SELECT
           v.idea_id,
           v.vote_type,
           v.updated_at,
           i.title AS idea_title,
           i.slug AS idea_slug,
           i.category AS idea_category
         FROM public.votes v
         JOIN public.ideas i ON i.id = v.idea_id
         WHERE v.clerk_user_id = $1 AND i.status = 'published'
         ORDER BY v.updated_at DESC`,
        [clerkUserId],
      );

      const votesMap: Record<string, "W" | "L"> = {};
      const recentVotes = res.rows.map((r) => {
        votesMap[r.idea_id] = r.vote_type;
        return {
          ideaId: r.idea_id,
          voteType: r.vote_type,
          votedAt: toMs(r.updated_at),
          ideaTitle: r.idea_title,
          ideaSlug: r.idea_slug,
          ideaCategory: r.idea_category,
        };
      });

      return { votesMap, recentVotes };
    },

    async createIdea(
      clerkUserId: string,
      input: {
        title: string;
        shortDescription: string;
        description: string;
        category: string;
        websiteUrl?: string;
      },
    ) {
      await db.ensureReady();
      const slug = slugifyTitle(input.title);
      const res = await db.query<{ id: string; slug: string }>(
        `INSERT INTO public.ideas (
           clerk_user_id, title, slug, short_description, description, category, website_url
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, slug`,
        [
          clerkUserId,
          input.title.trim(),
          slug,
          input.shortDescription.trim(),
          input.description.trim(),
          input.category,
          input.websiteUrl?.trim() || null,
        ],
      );
      return res.rows[0]!;
    },

    async updateOwnIdea(
      clerkUserId: string,
      ideaId: string,
      input: {
        title: string;
        shortDescription: string;
        description: string;
        category: string;
        websiteUrl?: string;
      },
    ) {
      await db.ensureReady();
      const existing = await db.query<{
        id: string;
        clerk_user_id: string;
        status: string;
      }>(
        `SELECT id, clerk_user_id, status FROM public.ideas WHERE id = $1 LIMIT 1`,
        [ideaId],
      );
      const row = existing.rows[0];
      if (!row || row.status === "removed") {
        throw new HttpError(404, "Idea not found.");
      }
      if (row.clerk_user_id !== clerkUserId) {
        throw new HttpError(403, "You can only edit your own ideas.");
      }

      const updated = await db.query<{ id: string; slug: string }>(
        `UPDATE public.ideas
         SET
           title = $2,
           short_description = $3,
           description = $4,
           category = $5,
           website_url = $6,
           updated_at = NOW()
         WHERE id = $1
         RETURNING id, slug`,
        [
          ideaId,
          input.title.trim(),
          input.shortDescription.trim(),
          input.description.trim(),
          input.category,
          input.websiteUrl?.trim() || null,
        ],
      );
      return updated.rows[0]!;
    },

    async castVote(
      clerkUserId: string,
      ideaId: string,
      voteType: "W" | "L",
    ): Promise<{
      ideaId: string;
      voteType: "W" | "L" | null;
      wVotes: number;
      lVotes: number;
    }> {
      await db.ensureReady();
      return db.withTransaction(async (tx) => {
        const ideaRes = await tx.query<{ id: string; status: string }>(
          `SELECT id, status FROM public.ideas WHERE id = $1 LIMIT 1`,
          [ideaId],
        );
        const idea = ideaRes.rows[0];
        if (!idea || idea.status !== "published") {
          throw new HttpError(404, "Idea not available for voting.");
        }

        const existingRes = await tx.query<{
          id: string;
          vote_type: "W" | "L";
        }>(
          `SELECT id, vote_type FROM public.votes
           WHERE idea_id = $1 AND clerk_user_id = $2
           LIMIT 1`,
          [ideaId, clerkUserId],
        );

        let finalVote: "W" | "L" | null = voteType;
        const existing = existingRes.rows[0];

        if (existing) {
          if (existing.vote_type === voteType) {
            await tx.query(`DELETE FROM public.votes WHERE id = $1`, [
              existing.id,
            ]);
            finalVote = null;
          } else {
            await tx.query(
              `UPDATE public.votes
               SET vote_type = $2, updated_at = NOW()
               WHERE id = $1`,
              [existing.id, voteType],
            );
          }
        } else {
          await tx.query(
            `INSERT INTO public.votes (idea_id, clerk_user_id, vote_type)
             VALUES ($1, $2, $3)`,
            [ideaId, clerkUserId, voteType],
          );
        }

        const countsRes = await tx.query<{ w_votes: number; l_votes: number }>(
          `UPDATE public.ideas
           SET
             w_votes = (SELECT COUNT(*)::int FROM public.votes WHERE idea_id = $1 AND vote_type = 'W'),
             l_votes = (SELECT COUNT(*)::int FROM public.votes WHERE idea_id = $1 AND vote_type = 'L'),
             last_activity_at = NOW(),
             updated_at = NOW()
           WHERE id = $1
           RETURNING w_votes, l_votes`,
          [ideaId],
        );

        const counts = countsRes.rows[0]!;
        return {
          ideaId,
          voteType: finalVote,
          wVotes: counts.w_votes,
          lVotes: counts.l_votes,
        };
      });
    },

    async createComment(
      clerkUserId: string,
      ideaId: string,
      content: string,
    ) {
      await db.ensureReady();
      return db.withTransaction(async (tx) => {
        const ideaRes = await tx.query<{ id: string; status: string }>(
          `SELECT id, status FROM public.ideas WHERE id = $1 LIMIT 1`,
          [ideaId],
        );
        const idea = ideaRes.rows[0];
        if (!idea || idea.status !== "published") {
          throw new HttpError(404, "Idea not available for commenting.");
        }

        const inserted = await tx.query<{ id: string; created_at: string }>(
          `INSERT INTO public.comments (idea_id, clerk_user_id, content)
           VALUES ($1, $2, $3)
           RETURNING id, created_at`,
          [ideaId, clerkUserId, content.trim()],
        );

        await tx.query(
          `UPDATE public.ideas
           SET
             comment_count = (SELECT COUNT(*)::int FROM public.comments WHERE idea_id = $1 AND status = 'published'),
             last_activity_at = NOW(),
             updated_at = NOW()
           WHERE id = $1`,
          [ideaId],
        );

        return {
          id: inserted.rows[0]!.id,
          createdAt: toMs(inserted.rows[0]!.created_at),
        };
      });
    },

    async updateOwnComment(
      clerkUserId: string,
      commentId: string,
      content: string,
    ) {
      await db.ensureReady();
      const existing = await db.query<{
        id: string;
        clerk_user_id: string;
        status: string;
      }>(
        `SELECT id, clerk_user_id, status FROM public.comments WHERE id = $1 LIMIT 1`,
        [commentId],
      );
      const row = existing.rows[0];
      if (!row || row.status !== "published") {
        throw new HttpError(404, "Comment not found.");
      }
      if (row.clerk_user_id !== clerkUserId) {
        throw new HttpError(403, "You can only edit your own comments.");
      }

      await db.query(
        `UPDATE public.comments
         SET content = $2, updated_at = NOW()
         WHERE id = $1`,
        [commentId, content.trim()],
      );
      return { ok: true };
    },

    async deleteComment(
      actorClerkUserId: string,
      commentId: string,
      isAdmin: boolean,
    ) {
      await db.ensureReady();
      return db.withTransaction(async (tx) => {
        const existing = await tx.query<{
          id: string;
          idea_id: string;
          clerk_user_id: string;
          status: string;
          content: string;
        }>(
          `SELECT id, idea_id, clerk_user_id, status, content
           FROM public.comments
           WHERE id = $1
           LIMIT 1`,
          [commentId],
        );
        const row = existing.rows[0];
        if (!row || row.status === "removed") {
          throw new HttpError(404, "Comment not found.");
        }

        const isOwner = row.clerk_user_id === actorClerkUserId;
        if (!isOwner && !isAdmin) {
          throw new HttpError(403, "You can only remove your own comments.");
        }

        await tx.query(
          `UPDATE public.comments
           SET status = 'removed', deleted_at = NOW(), deleted_by = $2, updated_at = NOW()
           WHERE id = $1`,
          [commentId, actorClerkUserId],
        );

        await tx.query(
          `UPDATE public.ideas
           SET comment_count = (
             SELECT COUNT(*)::int FROM public.comments
             WHERE idea_id = $1 AND status = 'published'
           ),
           updated_at = NOW()
           WHERE id = $1`,
          [row.idea_id],
        );

        if (!isOwner && isAdmin) {
          await tx.query(
            `INSERT INTO public.admin_audit_logs (
               actor_clerk_user_id, action, target_type, target_id, metadata
             )
             VALUES ($1, 'comment.remove', 'comment', $2, $3::jsonb)`,
            [
              actorClerkUserId,
              commentId,
              JSON.stringify({
                ideaId: row.idea_id,
                excerpt: row.content.slice(0, 120),
              }),
            ],
          );
        }

        return { ok: true };
      });
    },

    async createReport(
      reporterClerkUserId: string,
      input: {
        targetType: "idea" | "comment" | "user";
        targetId: string;
        reason: "spam" | "harassment" | "misleading" | "off-topic" | "other";
        details?: string;
      },
    ) {
      await db.ensureReady();

      if (input.targetType === "user" && input.targetId === reporterClerkUserId) {
        throw new HttpError(400, "You cannot report your own account.");
      }

      if (input.targetType === "idea") {
        const res = await db.query<{ id: string }>(
          `SELECT id FROM public.ideas WHERE id::text = $1 AND status != 'removed' LIMIT 1`,
          [input.targetId],
        );
        if (!res.rows[0]) throw new HttpError(404, "Reported idea not found.");
      } else if (input.targetType === "comment") {
        const res = await db.query<{ id: string }>(
          `SELECT id FROM public.comments WHERE id::text = $1 AND status != 'removed' LIMIT 1`,
          [input.targetId],
        );
        if (!res.rows[0]) {
          throw new HttpError(404, "Reported comment not found.");
        }
      } else if (input.targetType === "user") {
        const res = await db.query<{ clerk_user_id: string }>(
          `SELECT clerk_user_id FROM public.users WHERE clerk_user_id = $1 LIMIT 1`,
          [input.targetId],
        );
        if (!res.rows[0]) {
          throw new HttpError(404, "Reported user account not found.");
        }
      }

      try {
        const inserted = await db.query<{ id: string }>(
          `INSERT INTO public.reports (
             reporter_clerk_user_id, target_type, target_id, reason, details
           )
           VALUES ($1, $2, $3, $4, $5)
           RETURNING id`,
          [
            reporterClerkUserId,
            input.targetType,
            input.targetId,
            input.reason,
            input.details?.trim() || null,
          ],
        );
        return { id: inserted.rows[0]!.id };
      } catch (err) {
        if (isPgUniqueViolation(err)) {
          throw new HttpError(
            409,
            "You already have an open report on this item.",
          );
        }
        throw err;
      }
    },
  };
}
