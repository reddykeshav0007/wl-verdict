/** Client copy of the category list. Keep in sync with src/convex/schema.ts. */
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

export const FEED_TABS = [
  { value: "trending", label: "Trending" },
  { value: "new", label: "New" },
  { value: "controversial", label: "Controversial" },
  { value: "topW", label: "Top W" },
  { value: "topL", label: "Top L" },
] as const;

export type FeedSort = (typeof FEED_TABS)[number]["value"];
