import { ConvexError, v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import {
  decorateWithAuthors,
  getViewerId,
  getViewer,
  requireViewerId,
  authorForUser,
  bumpStats,
  isAdmin,
} from "./helpers";
import { RANKING_CONFIG, rankIdeas, type RankedSort } from "./ranking";
import { categoryValidator } from "./schema";
import {
  buildSearchText,
  cleanText,
  normalizeOptionalUrl,
  randomSuffix,
  requireLength,
  slugify,
} from "./validation";

export const feedSortValidator = v.union(
  v.literal("trending"),
  v.literal("new"),
  v.literal("featured"),
  v.literal("topW"),
  v.literal("topL"),
);

const MAX_FEED_LIMIT = 50;

function clampLimit(limit: number | undefined) {
  return Math.min(Math.max(Math.trunc(limit ?? 20), 1), MAX_FEED_LIMIT);
}

/**
 * Public feeds. New uses the index directly; every other sort pulls a bounded
 * candidate window of recent ideas and ranks it server-side (see ranking.ts).
 */
export const feed = query({
  args: {
    sort: feedSortValidator,
    category: v.optional(categoryValidator),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = clampLimit(args.limit);
    const category = args.category;

    if (args.sort === "new") {
      const docs = category
        ? await ctx.db
            .query("ideas")
            .withIndex("by_category_status_created", (q) =>
              q.eq("category", category).eq("status", "published"),
            )
            .order("desc")
            .take(limit)
        : await ctx.db
            .query("ideas")
            .withIndex("by_status_created", (q) => q.eq("status", "published"))
            .order("desc")
            .take(limit);
      return await decorateWithAuthors(ctx, docs);
    }

    if (args.sort === "featured") {
      const candidates = category
        ? await ctx.db
            .query("ideas")
            .withIndex("by_category_status_created", (q) =>
              q.eq("category", category).eq("status", "published"),
            )
            .order("desc")
            .take(RANKING_CONFIG.candidateWindow)
        : await ctx.db
            .query("ideas")
            .withIndex("by_status_created", (q) => q.eq("status", "published"))
            .order("desc")
            .take(RANKING_CONFIG.candidateWindow);
      const docs = candidates
        .filter((idea) => idea.featured)
        .sort((a, b) => (b.featuredAt ?? 0) - (a.featuredAt ?? 0))
        .slice(0, limit);
      return await decorateWithAuthors(ctx, docs);
    }

    const candidates = category
      ? await ctx.db
          .query("ideas")
          .withIndex("by_category_status_created", (q) =>
            q.eq("category", category).eq("status", "published"),
          )
          .order("desc")
          .take(RANKING_CONFIG.candidateWindow)
      : args.sort === "trending"
        ? await ctx.db
            .query("ideas")
            .withIndex("by_status_activity", (q) => q.eq("status", "published"))
            .order("desc")
            .take(RANKING_CONFIG.candidateWindow)
        : await ctx.db
            .query("ideas")
            .withIndex("by_status_created", (q) => q.eq("status", "published"))
            .order("desc")
            .take(RANKING_CONFIG.candidateWindow);

    const ranked = rankIdeas(candidates, args.sort as RankedSort).slice(0, limit);
    return await decorateWithAuthors(ctx, ranked);
  },
});

/** One idea by slug. Hidden ideas stay readable to their author and admins. */
export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const idea = await ctx.db
      .query("ideas")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();
    if (!idea) return null;

    const viewerId = await getViewerId(ctx);
    const viewerIsAdmin = await isAdmin(ctx);
    const isOwner = viewerId === idea.userId;
    if (idea.status !== "published" && !isOwner && !viewerIsAdmin) {
      return null;
    }

    return {
      idea,
      author: await authorForUser(ctx, idea.userId),
      isOwner,
      viewerIsAdmin,
    };
  },
});

/** Ideas owned by the signed-in user, including hidden ones. */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const viewerId = await getViewerId(ctx);
    if (!viewerId) return [];
    const docs = await ctx.db
      .query("ideas")
      .withIndex("by_user", (q) => q.eq("userId", viewerId))
      .order("desc")
      .take(100);
    return docs;
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    shortDescription: v.string(),
    description: v.string(),
    category: categoryValidator,
    websiteUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);

    const title = requireLength(cleanText(args.title), "Idea name", 3, 100);
    const shortDescription = requireLength(
      cleanText(args.shortDescription),
      "Short pitch",
      10,
      200,
    );
    const description = requireLength(
      cleanText(args.description),
      "Full description",
      20,
      2500,
    );
    const websiteUrl = normalizeOptionalUrl(args.websiteUrl);
    const category = args.category;

    // Simple abuse guard: five submissions per rolling 24 hours per account.
    const recent = await ctx.db
      .query("ideas")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(6);
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (recent.filter((idea) => idea._creationTime > dayAgo).length >= 5) {
      throw new ConvexError(
        "You've published five ideas in the last 24 hours. Try again tomorrow.",
      );
    }

    const base = slugify(title);
    let slug = `${base}-${randomSuffix()}`;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const clash = await ctx.db
        .query("ideas")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (!clash) break;
      slug = `${base}-${randomSuffix(7)}`;
    }

    const now = Date.now();
    await ctx.db.insert("ideas", {
      userId,
      title,
      slug,
      shortDescription,
      description,
      category,
      websiteUrl,
      status: "published",
      wVotes: 0,
      lVotes: 0,
      commentCount: 0,
      lastActivityAt: now,
      searchText: buildSearchText([
        title,
        shortDescription,
        description,
        category,
      ]),
      updatedAt: now,
    });
    await bumpStats(ctx, { ideas: 1 });

    return { slug };
  },
});

export const update = mutation({
  args: {
    ideaId: v.id("ideas"),
    title: v.string(),
    shortDescription: v.string(),
    description: v.string(),
    category: categoryValidator,
    websiteUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) throw new ConvexError("That idea no longer exists.");
    if (idea.userId !== userId) {
      throw new ConvexError("You can only edit your own ideas.");
    }
    if (idea.status === "hidden") {
      throw new ConvexError("This idea is under moderation and can't be edited.");
    }

    const title = requireLength(cleanText(args.title), "Idea name", 3, 100);
    const shortDescription = requireLength(
      cleanText(args.shortDescription),
      "Short pitch",
      10,
      200,
    );
    const description = requireLength(
      cleanText(args.description),
      "Full description",
      20,
      2500,
    );

    await ctx.db.patch(idea._id, {
      title,
      shortDescription,
      description,
      category: args.category,
      websiteUrl: normalizeOptionalUrl(args.websiteUrl),
      searchText: buildSearchText([
        title,
        shortDescription,
        description,
        args.category,
      ]),
      updatedAt: Date.now(),
    });

    return { slug: idea.slug };
  },
});

/** Full-text search over title, pitch, description and category. */
export const search = query({
  args: { term: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const term = args.term.trim().slice(0, 120);
    if (term.length < 2) return [];
    const docs = await ctx.db
      .query("ideas")
      .withSearchIndex("search_text", (q) =>
        q.search("searchText", term).eq("status", "published"),
      )
      .take(clampLimit(args.limit ?? 24));
    return await decorateWithAuthors(ctx, docs);
  },
});

/** Homepage counters, derived from real writes only. */
export const communityStats = query({
  args: {},
  handler: async (ctx) => {
    const stats = await ctx.db
      .query("stats")
      .withIndex("by_key", (q) => q.eq("key", "global"))
      .first();
    return {
      ideas: stats?.ideaCount ?? 0,
      votes: stats?.voteCount ?? 0,
      comments: stats?.commentCount ?? 0,
      hasVerdicts: (stats?.voteCount ?? 0) > 0,
    };
  },
});

/** Author's own view of one idea, used by the edit dialog. */
export const getMineById = query({
  args: { ideaId: v.id("ideas") },
  handler: async (ctx, args): Promise<Doc<"ideas"> | null> => {
    const userId = await getViewerId(ctx);
    if (!userId) return null;
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) return null;
    const viewer = await getViewer(ctx);
    if (idea.userId !== userId && viewer?.role !== "admin") return null;
    return idea;
  },
});
