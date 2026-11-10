import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { bumpStats, requireViewerId } from "./helpers";
import { voteTypeValidator } from "./schema";

/**
 * Cast or change a vote. The (ideaId, userId) pair is read through a unique
 * index inside one serialisable mutation, so a duplicate can never be inserted —
 * concurrent double-clicks collapse into a single vote.
 */
export const cast = mutation({
  args: { ideaId: v.id("ideas"), voteType: voteTypeValidator },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const idea = await ctx.db.get(args.ideaId);
    if (!idea) throw new ConvexError("That idea no longer exists.");
    if (idea.status !== "published") {
      throw new ConvexError("Voting is closed on this idea.");
    }

    const existing = await ctx.db
      .query("votes")
      .withIndex("by_idea_user", (q) =>
        q.eq("ideaId", args.ideaId).eq("userId", userId),
      )
      .unique();

    const now = Date.now();

    if (existing) {
      if (existing.voteType === args.voteType) {
        return {
          voteType: existing.voteType,
          wVotes: idea.wVotes,
          lVotes: idea.lVotes,
          changed: false,
        };
      }

      const wVotes = idea.wVotes + (args.voteType === "W" ? 1 : 0) - (existing.voteType === "W" ? 1 : 0);
      const lVotes = idea.lVotes + (args.voteType === "L" ? 1 : 0) - (existing.voteType === "L" ? 1 : 0);

      await ctx.db.patch(existing._id, {
        voteType: args.voteType,
        updatedAt: now,
      });
      await ctx.db.patch(idea._id, {
        wVotes: Math.max(0, wVotes),
        lVotes: Math.max(0, lVotes),
        lastActivityAt: now,
      });

      return {
        voteType: args.voteType,
        wVotes: Math.max(0, wVotes),
        lVotes: Math.max(0, lVotes),
        changed: true,
      };
    }

    await ctx.db.insert("votes", {
      ideaId: args.ideaId,
      userId,
      voteType: args.voteType,
      updatedAt: now,
    });

    const wVotes = idea.wVotes + (args.voteType === "W" ? 1 : 0);
    const lVotes = idea.lVotes + (args.voteType === "L" ? 1 : 0);

    await ctx.db.patch(idea._id, { wVotes, lVotes, lastActivityAt: now });
    await bumpStats(ctx, { votes: 1 });

    return { voteType: args.voteType, wVotes, lVotes, changed: true };
  },
});

/** The viewer's vote on one idea. */
export const myVote = query({
  args: { ideaId: v.id("ideas") },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const vote = await ctx.db
      .query("votes")
      .withIndex("by_idea_user", (q) =>
        q.eq("ideaId", args.ideaId).eq("userId", userId),
      )
      .unique();
    return vote?.voteType ?? null;
  },
});

/**
 * All of the viewer's votes, as a lookup for feed cards. One subscription
 * instead of one query per card.
 */
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const userId = await requireViewerId(ctx);
    const votes = await ctx.db
      .query("votes")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .take(1000);
    return votes.map((vote) => ({
      ideaId: vote.ideaId,
      voteType: vote.voteType,
      updatedAt: vote.updatedAt,
    }));
  },
});
