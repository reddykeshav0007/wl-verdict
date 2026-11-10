import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { requireViewerId } from "./helpers";
import { reportTargetValidator } from "./schema";
import { assertReportReason, cleanText } from "./validation";

/**
 * Reports are write-only from the client. Reading them requires an admin role
 * (see admin.ts).
 */
export const create = mutation({
  args: {
    targetType: reportTargetValidator,
    targetId: v.string(),
    reason: v.string(),
    details: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const reporterId = await requireViewerId(ctx);
    const reason = assertReportReason(args.reason);

    const ideaId =
      args.targetType === "idea"
        ? ctx.db.normalizeId("ideas", args.targetId)
        : null;
    const commentId =
      args.targetType === "comment"
        ? ctx.db.normalizeId("comments", args.targetId)
        : null;

    if (args.targetType === "idea") {
      if (!ideaId || !(await ctx.db.get(ideaId))) {
        throw new ConvexError("That idea no longer exists.");
      }
    }
    if (args.targetType === "comment") {
      if (!commentId || !(await ctx.db.get(commentId))) {
        throw new ConvexError("That comment no longer exists.");
      }
    }

    const details = args.details ? cleanText(args.details) : "";
    if (details.length > 500) {
      throw new ConvexError("Report details must be 500 characters or fewer.");
    }

    const targetId = (ideaId ?? commentId)!;

    const existing = await ctx.db
      .query("reports")
      .withIndex("by_reporter", (q) => q.eq("reporterId", reporterId))
      .take(50);
    if (
      existing.some(
        (report) =>
          report.targetType === args.targetType &&
          report.targetId === targetId &&
          report.status === "open",
      )
    ) {
      throw new ConvexError("You've already reported this. Our team is on it.");
    }
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (existing.filter((report) => report._creationTime > dayAgo).length >= 10) {
      throw new ConvexError("You've reached today's report limit.");
    }

    await ctx.db.insert("reports", {
      reporterId,
      targetType: args.targetType,
      targetId,
      reason,
      details: details || undefined,
      status: "open",
    });
    return null;
  },
});
