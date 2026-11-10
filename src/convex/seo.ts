import { internalQuery } from "./_generated/server";

/** Powers /sitemap.xml so idea URLs are discoverable without a separate host. */
export const publishedSlugs = internalQuery({
  args: {},
  handler: async (ctx) => {
    const ideas = await ctx.db
      .query("ideas")
      .withIndex("by_status_created", (q) => q.eq("status", "published"))
      .order("desc")
      .take(2000);
    return ideas.map((idea) => ({
      slug: idea.slug,
      updatedAt: idea.updatedAt,
    }));
  },
});
