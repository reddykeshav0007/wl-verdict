import { useEffect } from "react";

export const SITE_URL = "https://wl.online";

type PageMeta = {
  title: string;
  description?: string;
  /** Absolute path, e.g. /idea/my-idea-a1b2c */
  path?: string;
  image?: string;
  type?: "website" | "article";
};

function upsertMeta(attr: "name" | "property", key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`,
  );
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

/**
 * Per-route document metadata. Idea pages are client rendered, so this is how
 * share previews and browser titles stay accurate. Crawlers that do not run JS
 * still get the site-level tags from index.html.
 */
export function usePageMeta({
  title,
  description,
  path = "/",
  image = "/og.png",
  type = "website",
}: PageMeta) {
  const url = `${SITE_URL}${path}`;

  useEffect(() => {
    document.title = title;
    if (description) {
      upsertMeta("name", "description", description);
      upsertMeta("property", "og:description", description);
      upsertMeta("name", "twitter:description", description);
    }
    upsertMeta("property", "og:title", title);
    upsertMeta("name", "twitter:title", title);
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:type", type);
    upsertMeta("property", "og:image", `${SITE_URL}${image}`);
    upsertMeta("name", "twitter:image", `${SITE_URL}${image}`);

    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [title, description, url, image, type]);
}
