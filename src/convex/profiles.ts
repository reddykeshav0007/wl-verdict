import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { getProfileForUser, getViewerId, requireViewerId } from "./helpers";
import {
  assertUsername,
  cleanText,
  isReservedUsername,
  normalizeOptionalUrl,
  randomSuffix,
  requireLength,
} from "./validation";

const USERNAME_FALLBACK = "member";

function usernameBase(user: { name?: string; email?: string } | null) {
  const source = user?.name?.trim() || user?.email?.split("@")[0] || "";
  const cleaned = source
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 15);
  return cleaned.length >= 3 ? cleaned : USERNAME_FALLBACK;
}

async function uniqueUsername(
  ctx: Parameters<typeof getProfileForUser>[0],
  desired: string,
  currentProfileId?: string,
) {
  let candidate = assertUsername(desired).slice(0, 20);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const clash = await ctx.db
      .query("profiles")
      .withIndex("by_username", (q) => q.eq("username", candidate))
      .unique();
    if (!clash || clash._id === currentProfileId) return candidate;
    const suffix = randomSuffix(4);
    candidate = `${desired.slice(0, 20 - suffix.length - 1)}_${suffix}`;
  }
  return `${desired.slice(0, 11)}_${randomSuffix(8)}`;
}

/**
 * Every authenticated visitor gets a public identity. Runs once from the app
 * shell; safe to call repeatedly.
 */
export const ensure = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await requireViewerId(ctx);
    const existing = await getProfileForUser(ctx, userId);
    if (existing) return existing;

    const user = await ctx.db.get(userId);
    const rawBase = usernameBase(user);
    // Auto-generated handles may collide with route/reserved words; nudge them
    // rather than failing profile creation for someone called "Admin".
    const base = isReservedUsername(rawBase) ? `${rawBase}_` : rawBase;
    const username = await uniqueUsername(ctx, base);
    const displayName =
      user?.name?.trim().slice(0, 40) ||
      (base === USERNAME_FALLBACK ? "W/L member" : base);

    const id = await ctx.db.insert("profiles", {
      userId,
      username,
      displayName,
      updatedAt: Date.now(),
    });
    const profile = await ctx.db.get(id);
    if (!profile) throw new ConvexError("Could not create your profile.");
    return profile;
  },
});

export const current = query({
  args: {},
  handler: async (ctx) => {
    const viewerId = await getViewerId(ctx);
    if (!viewerId) return null;
    return await getProfileForUser(ctx, viewerId);
  },
});

export const update = mutation({
  args: {
    username: v.string(),
    displayName: v.string(),
    bio: v.optional(v.string()),
    avatarUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await requireViewerId(ctx);
    const profile = await getProfileForUser(ctx, userId);
    if (!profile) throw new ConvexError("Finish setting up your profile first.");

    const username = await uniqueUsername(
      ctx,
      args.username.replace(/^@/, ""),
      profile._id,
    );
    const displayName = requireLength(
      cleanText(args.displayName),
      "Display name",
      1,
      40,
    );
    const bio = args.bio ? cleanText(args.bio) : "";
    if (bio.length > 200) {
      throw new ConvexError("Your bio must be 200 characters or fewer.");
    }
    const avatarUrl = normalizeOptionalUrl(args.avatarUrl);
    if (avatarUrl && !avatarUrl.startsWith("https://")) {
      throw new ConvexError("Profile pictures must use an https:// link.");
    }

    await ctx.db.patch(profile._id, {
      username,
      displayName,
      bio: bio || undefined,
      avatarUrl,
      updatedAt: Date.now(),
    });
    return { username };
  },
});

/** Public profile with real counts derived from this user's own content. */
export const byUsername = query({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const username = args.username.trim().toLowerCase().replace(/^@/, "");
    const profile = await ctx.db
      .query("profiles")
      .withIndex("by_username", (q) => q.eq("username", username))
      .unique();
    if (!profile) return null;

    const viewerId = await getViewerId(ctx);
    const isOwner = viewerId === profile.userId;

    const allIdeas = await ctx.db
      .query("ideas")
      .withIndex("by_user", (q) => q.eq("userId", profile.userId))
      .order("desc")
      .take(100);

    const ideas = allIdeas.filter(
      (idea) => idea.status === "published" || isOwner,
    );

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_user", (q) => q.eq("userId", profile.userId))
      .take(1000);

    const wVotes = ideas.reduce((sum, idea) => sum + idea.wVotes, 0);
    const lVotes = ideas.reduce((sum, idea) => sum + idea.lVotes, 0);

    return {
      profile,
      isOwner,
      ideas,
      stats: {
        ideas: allIdeas.filter((idea) => idea.status === "published").length,
        votesCast: votes.length,
        votesReceived: wVotes + lVotes,
        wVotes,
        lVotes,
      },
    };
  },
});

/** Lightweight list of author handles used by the search page. */
export const searchByUsername = query({
  args: { term: v.string() },
  handler: async (ctx, args) => {
    const term = args.term.trim().toLowerCase().replace(/^@/, "");
    if (term.length < 2) return [];
    const profiles = await ctx.db.query("profiles").take(500);
    return profiles
      .filter(
        (profile) =>
          profile.username.includes(term) ||
          profile.displayName.toLowerCase().includes(term),
      )
      .slice(0, 8)
      .map((profile) => ({
        username: profile.username,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl,
      }));
  },
});

export type ProfileId = Id<"profiles">;
