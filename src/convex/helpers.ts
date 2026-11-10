import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { ROLES } from "./schema";

type Ctx = QueryCtx | MutationCtx;

export async function getViewerId(ctx: Ctx): Promise<Id<"users"> | null> {
  return await getAuthUserId(ctx);
}

export async function requireViewerId(ctx: Ctx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (!userId) {
    throw new ConvexError("Sign in to continue.");
  }
  return userId;
}

export async function getViewer(ctx: Ctx): Promise<Doc<"users"> | null> {
  const userId = await getAuthUserId(ctx);
  if (!userId) return null;
  return await ctx.db.get(userId);
}

/** Roles live on the auth-managed user document, never on editable profiles. */
export async function requireAdmin(ctx: Ctx): Promise<Doc<"users">> {
  const user = await getViewer(ctx);
  if (!user || user.role !== ROLES.ADMIN) {
    throw new ConvexError("You do not have access to moderation.");
  }
  return user;
}

export async function isAdmin(ctx: Ctx): Promise<boolean> {
  const user = await getViewer(ctx);
  return user?.role === ROLES.ADMIN;
}

export async function getProfileForUser(ctx: Ctx, userId: Id<"users">) {
  return await ctx.db
    .query("profiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

export type PublicAuthor = {
  username: string;
  displayName: string;
  avatarUrl?: string;
};

const FALLBACK_AUTHOR: PublicAuthor = {
  username: "unknown",
  displayName: "Unknown",
};

/** Author lookup for lists. Falls back gracefully if a profile is missing. */
export async function authorForUser(
  ctx: Ctx,
  userId: Id<"users">,
): Promise<PublicAuthor> {
  const profile = await getProfileForUser(ctx, userId);
  if (profile) {
    return {
      username: profile.username,
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
    };
  }
  const user = await ctx.db.get(userId);
  if (!user) return FALLBACK_AUTHOR;
  return {
    username: `user-${String(userId).slice(-6)}`,
    displayName: user.name ?? "W/L member",
  };
}

export async function decorateWithAuthors<T extends { userId: Id<"users"> }>(
  ctx: Ctx,
  docs: T[],
) {
  return await Promise.all(
    docs.map(async (doc) => ({
      ...doc,
      author: await authorForUser(ctx, doc.userId),
    })),
  );
}

/** Global counters. Missing until the first write. */
export async function readStats(ctx: Ctx) {
  const stats = await ctx.db
    .query("stats")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  return {
    ideaCount: stats?.ideaCount ?? 0,
    voteCount: stats?.voteCount ?? 0,
    commentCount: stats?.commentCount ?? 0,
  };
}

export async function bumpStats(
  ctx: MutationCtx,
  delta: Partial<{ ideas: number; votes: number; comments: number }>,
) {
  const stats = await ctx.db
    .query("stats")
    .withIndex("by_key", (q) => q.eq("key", "global"))
    .unique();
  const next = {
    ideaCount: Math.max(0, (stats?.ideaCount ?? 0) + (delta.ideas ?? 0)),
    voteCount: Math.max(0, (stats?.voteCount ?? 0) + (delta.votes ?? 0)),
    commentCount: Math.max(0, (stats?.commentCount ?? 0) + (delta.comments ?? 0)),
  };
  if (stats) {
    await ctx.db.patch(stats._id, next);
  } else {
    await ctx.db.insert("stats", { key: "global", ...next });
  }
}
