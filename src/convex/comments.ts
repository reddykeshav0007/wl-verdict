import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  authorForUser,
  bumpStats,
  getViewer,
  getViewerId,
  requireViewerId,
} from "./helpers";
import { cleanText, requireLength } from "./validation";

const MAX_COMMENT_LENGTH = 1000;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_IN_WINDOW = 8;

export const list = query({
  args: { ideaId: v.id("ideas") },
  handler: async (ctx, args) => {
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) return [];

    // Hidden ideas are not public, so neither are their threads.
    if (idea.status !== "published") {
      const viewerId = await getViewerId(ctx);
      const viewer = viewerId ? await ctx.db.get(viewerId) : null;
      if (viewerId !== idea.userId && viewer?.role !== "admin") return [];
    }

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_idea", (q) => q.eq("ideaId", args.ideaId))
      .order("desc")
      .take(200);

    return await Promise.all(
      comments.map(async (comment) => ({
        ...comment,
        author: await authorForUser(ctx, comment.userId),
      })),
    );
  },
});

export const add = mutation({
  args: { ideaId: v.id("ideas"), content: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) throw new ConvexError("That idea no longer exists.");
    if (idea.status !== "published") {
      throw new ConvexError("This idea is closed for discussion.");
    }

    const content = requireLength(
      cleanText(args.content),
      "Comment",
      1,
      MAX_COMMENT_LENGTH,
    );

    const recent = await ctx.db
      .query("comments")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(RATE_MAX_IN_WINDOW);
    const windowStart = Date.now() - RATE_WINDOW_MS;
    if (recent.filter((c) => c._creationTime > windowStart).length >= RATE_MAX_IN_WINDOW) {
      throw new ConvexError(
        "You're commenting quickly. Take a breath and try again in a few minutes.",
      );
    }

    const now = Date.now();
    const id = await ctx.db.insert("comments", {
      ideaId: args.ideaId,
      userId,
      content,
      updatedAt: now,
    });
    await ctx.db.patch(idea._id, {
      commentCount: idea.commentCount + 1,
      lastActivityAt: now,
    });
    await bumpStats(ctx, { comments: 1 });

    return { id };
  },
});

export const edit = mutation({
  args: { commentId: v.id("comments"), content: v.string() },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const comment = await ctx.db.get(args.commentId);
    if (!comment) throw new ConvexError("That comment no longer exists.");
    if (comment.userId !== userId) {
      throw new ConvexError("You can only edit your own comments.");
    }
    const content = requireLength(
      cleanText(args.content),
      "Comment",
      1,
      MAX_COMMENT_LENGTH,
    );
    await ctx.db.patch(comment._id, { content, updatedAt: Date.now() });
    return null;
  },
});

export const remove = mutation({
  args: { commentId: v.id("comments") },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const viewer = await getViewer(ctx);
    const comment = await ctx.db.get(args.commentId);
    if (!comment) return null;
    if (comment.userId !== userId && viewer?.role !== "admin") {
      throw new ConvexError("You can only delete your own comments.");
    }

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
