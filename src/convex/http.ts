import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { auth } from "./auth";

const http = httpRouter();

auth.addHttpRoutes(http);

// Canonical production origin. Update here and in index.html / README when the
// wl.online domain is connected to a deployment.
const SITE_URL = "https://wl.online";

const STATIC_PATHS = [
  "/",
  "/trending",
  "/new",
  "/featured",
  "/top-w",
  "/top-l",
  "/search",
];

http.route({
  path: "/sitemap.xml",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const ideas = await ctx.runQuery(internal.seo.publishedSlugs, {});

    const entries = [
      ...STATIC_PATHS.map(
        (path) => `  <url><loc>${SITE_URL}${path}</loc></url>`,
      ),
      ...ideas.map(
        (idea) =>
          `  <url><loc>${SITE_URL}/idea/${idea.slug}</loc><lastmod>${new Date(
            idea.updatedAt,
          ).toISOString()}</lastmod></url>`,
      ),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;

    return new Response(xml, {
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=600",
      },
    });
  }),
});

export default http;
