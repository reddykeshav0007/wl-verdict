import { authTables } from "@convex-dev/auth/server";
import { defineSchema, defineTable } from "convex/server";
import { Infer, v } from "convex/values";

// default user roles. can add / remove based on the project as needed
export const ROLES = {
  ADMIN: "admin",
  USER: "user",
  MEMBER: "member",
} as const;

export const roleValidator = v.union(
  v.literal(ROLES.ADMIN),
  v.literal(ROLES.USER),
  v.literal(ROLES.MEMBER),
);
export type Role = Infer<typeof roleValidator>;

/** Keep in sync with src/lib/categories.ts (client presentation copy). */
export const CATEGORIES = [
  "AI & Technology",
  "SaaS",
  "Consumer",
  "Fintech",
  "Health",
  "Education",
  "E-commerce",
  "Marketplace",
  "Social",
  "Productivity",
  "Climate",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const categoryValidator = v.union(
  v.literal("AI & Technology"),
  v.literal("SaaS"),
  v.literal("Consumer"),
  v.literal("Fintech"),
  v.literal("Health"),
  v.literal("Education"),
  v.literal("E-commerce"),
  v.literal("Marketplace"),
  v.literal("Social"),
  v.literal("Productivity"),
  v.literal("Climate"),
  v.literal("Other"),
);

export const voteTypeValidator = v.union(v.literal("W"), v.literal("L"));
export type VoteType = Infer<typeof voteTypeValidator>;

/**
 * `published` is the only publicly visible state. `hidden` covers ideas that an
 * admin has taken down; the author and admins can still read them.
 */
export const ideaStatusValidator = v.union(
  v.literal("published"),
  v.literal("hidden"),
);
export type IdeaStatus = Infer<typeof ideaStatusValidator>;

export const reportTargetValidator = v.union(
  v.literal("idea"),
  v.literal("comment"),
);
export const reportStatusValidator = v.union(
  v.literal("open"),
  v.literal("resolved"),
  v.literal("dismissed"),
);

const schema = defineSchema(
  {
    // default auth tables using convex auth.
    ...authTables, // do not remove or modify

    // the users table is the default users table that is brought in by the authTables
    users: defineTable({
      name: v.optional(v.string()), // name of the user. do not remove
      image: v.optional(v.string()), // image of the user. do not remove
      email: v.optional(v.string()), // email of the user. do not remove
      emailVerificationTime: v.optional(v.number()), // email verification time. do not remove
      isAnonymous: v.optional(v.boolean()), // is the user anonymous. do not remove

      // Server-managed only. There is no mutation that writes this field from
      // the client, so a user cannot promote themselves to admin.
      role: v.optional(roleValidator), // role of the user. do not remove
    }).index("email", ["email"]), // index for the email. do not remove or modify

    // Public identity. Created automatically on first authenticated visit.
    profiles: defineTable({
      userId: v.id("users"),
      username: v.string(), // lowercase, unique, immutable URL key
      displayName: v.string(),
      bio: v.optional(v.string()),
      avatarUrl: v.optional(v.string()),
      updatedAt: v.number(),
    })
      .index("by_user", ["userId"])
      .index("by_username", ["username"]),

    ideas: defineTable({
      userId: v.id("users"),
      title: v.string(),
      slug: v.string(),
      shortDescription: v.string(),
      description: v.string(),
      category: categoryValidator,
      websiteUrl: v.optional(v.string()),
      status: ideaStatusValidator,
      // Editorial featuring is set only by admins. `featuredAt` controls the
      // order of the featured feed and is cleared when an idea is unfeatured.
      featured: v.optional(v.boolean()),
      featuredAt: v.optional(v.number()),
      // Denormalised tallies keep feeds and rankings to a single table scan and
      // are only ever written in the same transaction as the vote/comment.
      wVotes: v.number(),
      lVotes: v.number(),
      commentCount: v.number(),
      lastActivityAt: v.number(),
      searchText: v.string(),
      updatedAt: v.number(),
    })
      .index("by_slug", ["slug"])
      .index("by_user", ["userId"])
      // Convex appends _creationTime to every index, so a [status] index is
      // already ordered by submission time within that status.
      .index("by_status_created", ["status"])
      .index("by_category_status_created", ["category", "status"])
      .index("by_status_activity", ["status", "lastActivityAt"])
      .searchIndex("search_text", {
        searchField: "searchText",
        filterFields: ["status", "category"],
      }),

    votes: defineTable({
      ideaId: v.id("ideas"),
      userId: v.id("users"),
      voteType: voteTypeValidator,
      updatedAt: v.number(),
    })
      // One active vote per (idea, user). Every write path reads through this
      // index inside a serialisable mutation before inserting.
      .index("by_idea_user", ["ideaId", "userId"])
      .index("by_user", ["userId"])
      .index("by_idea", ["ideaId"]),

    comments: defineTable({
      ideaId: v.id("ideas"),
      userId: v.id("users"),
      content: v.string(),
      updatedAt: v.number(),
    })
      .index("by_idea", ["ideaId"])
      .index("by_user", ["userId"]),

    reports: defineTable({
      reporterId: v.id("users"),
      targetType: reportTargetValidator,
      targetId: v.string(),
      reason: v.string(),
      details: v.optional(v.string()),
      status: reportStatusValidator,
    })
      .index("by_status", ["status"])
      .index("by_reporter", ["reporterId"]),

    // Single-row counters for honest platform totals in the UI.
    stats: defineTable({
      key: v.string(),
      ideaCount: v.number(),
      voteCount: v.number(),
      commentCount: v.number(),
    }).index("by_key", ["key"]),
  },
  {
    schemaValidation: false,
  },
);

export default schema;
