/** Presentation formatting. No data fetching happens here. */

export function formatCount(value: number): string {
  if (value < 1000) return String(value);
  if (value < 1_000_000) {
    const k = value / 1000;
    return `${k >= 10 ? Math.round(k) : Number(k.toFixed(1))}k`;
  }
  const m = value / 1_000_000;
  return `${m >= 10 ? Math.round(m) : Number(m.toFixed(1))}m`;
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60 * 1000],
  ["month", 30 * 24 * 60 * 60 * 1000],
  ["week", 7 * 24 * 60 * 60 * 1000],
  ["day", 24 * 60 * 60 * 1000],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
];

export function relativeTime(timestamp: number, now = Date.now()): string {
  const elapsed = now - timestamp;
  if (elapsed < 60 * 1000) return "just now";
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, ms] of UNITS) {
    if (Math.abs(elapsed) >= ms) {
      return formatter.format(-Math.round(elapsed / ms), unit);
    }
  }
  return "just now";
}

/** Percentages that always add up to 100 when there are votes. */
export function splitPercentages(wVotes: number, lVotes: number) {
  const total = wVotes + lVotes;
  if (total === 0) return { w: 0, l: 0, total: 0 };
  const rawW = (wVotes / total) * 100;
  const w = Math.round(rawW);
  return { w, l: 100 - w, total };
}

/** Short summary of the current community verdict. */
export function verdictLabel(wVotes: number, lVotes: number): string {
  const { w, l, total } = splitPercentages(wVotes, lVotes);
  if (total === 0) return "No votes yet";
  if (w === l) return "Split verdict";
  if (w > l) return w >= 65 ? "Strong W" : "Leaning W";
  return l >= 65 ? "Strong L" : "Leaning L";
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function pluralize(count: number, singular: string, plural?: string) {
  return count === 1 ? singular : (plural ?? `${singular}s`);
}

/** First two paragraphs, used for meta descriptions. */
export function summarize(text: string, max = 160): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max - 1).trimEnd()}…`;
}
