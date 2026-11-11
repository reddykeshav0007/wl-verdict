import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";
import {
  authorForUser,
  bumpStats,
  decorateWithAuthors,
  requireAdmin,
} from "./helpers";
import { ideaStatusValidator } from "./schema";

/** All moderation reads and writes are gated by the server-side admin role. */
export const listReports = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const reports = await ctx.db
      .query("reports")
      .withIndex("by_status", (q) => q.eq("status", "open"))
      .order("desc")
      .take(100);

    return await Promise.all(
      reports.map(async (report) => {
        const reporter = await authorForUser(ctx, report.reporterId);
        let target:
          | {
              id: string;
              label: string;
              href: string;
              excerpt: string;
              removed: boolean;
            }
          | null = null;

        if (report.targetType === "idea") {
          const ideaId = ctx.db.normalizeId("ideas", report.targetId);
          const idea = ideaId ? await ctx.db.get(ideaId) : null;
          target = idea
            ? {
                id: idea._id,
                label: idea.title,
                href: `/idea/${idea.slug}`,
                excerpt: idea.shortDescription,
                removed: idea.status === "hidden",
              }
            : null;
        } else {
          const commentId = ctx.db.normalizeId("comments", report.targetId);
          const comment = commentId ? await ctx.db.get(commentId) : null;
          const parent = comment ? await ctx.db.get(comment.ideaId) : null;
          target = comment
            ? {
                id: comment._id,
                label: parent?.title ?? "Comment",
                href: parent ? `/idea/${parent.slug}` : "",
                excerpt: comment.content,
                removed: false,
              }
            : null;
        }

        return { ...report, reporter, target };
      }),
    );
  },
});

export const listIdeas = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const ideas: Doc<"ideas">[] = await ctx.db
      .query("ideas")
      .order("desc")
      .take(100);
    return await decorateWithAuthors(ctx, ideas);
  },
});

export const setIdeaStatus = mutation({
  args: { ideaId: v.id("ideas"), status: ideaStatusValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) throw new ConvexError("That idea no longer exists.");
    await ctx.db.patch(idea._id, {
      status: args.status,
      updatedAt: Date.now(),
    });
    return null;
  },
});

/** Editorial featuring. Server-side admin only; hidden ideas can also be featured. */
export const setFeatured = mutation({
  args: { ideaId: v.id("ideas"), featured: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) throw new ConvexError("That idea no longer exists.");
    await ctx.db.patch(idea._id, {
      featured: args.featured,
      featuredAt: args.featured ? Date.now() : undefined,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const deleteComment = mutation({
  args: { commentId: v.id("comments") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const comment = await ctx.db.get(args.commentId);
    if (!comment) return null;
    const idea = await ctx.db.get(comment.ideaId);
    await ctx.db.delete(comment._id);
    if (idea) {
      await ctx.db.patch(idea._id, {
        commentCount: Math.max(0, idea.commentCount - 1),
      });
    }
    await bumpStats(ctx, { comments: -1 });
    return null;
  },
});

export const resolveReport = mutation({
  args: {
    reportId: v.id("reports"),
    status: v.union(v.literal("resolved"), v.literal("dismissed")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const report = await ctx.db.get(args.reportId);
    if (!report) throw new ConvexError("That report no longer exists.");
    await ctx.db.patch(report._id, { status: args.status });
    return null;
  },
});
