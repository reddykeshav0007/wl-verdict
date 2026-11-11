import { ConvexError } from "convex/values";

/** Remove C0/C1 controls while keeping tabs, newlines and carriage returns. */
function stripControlCharacters(input: string): string {
  let out = "";
  for (const char of input) {
    const code = char.codePointAt(0)!;
    const control =
      code <= 8 ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      (code >= 127 && code <= 159);
    if (!control) out += char;
  }
  return out;
}

/** Strip tags, control characters and surrounding whitespace. */
export function cleanText(input: string): string {
  return stripControlCharacters(input)
    .replace(/<[^>]*>/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function requireLength(
  value: string,
  label: string,
  min: number,
  max: number,
): string {
  if (value.length < min) {
    throw new ConvexError(
      `${label} needs at least ${min} character${min === 1 ? "" : "s"}.`,
    );
  }
  if (value.length > max) {
    throw new ConvexError(`${label} must be ${max} characters or fewer.`);
  }
  return value;
}

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64)
    .replace(/^-|-$/g, "");
  return base || "idea";
}

export function randomSuffix(length = 5): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase().replace(/^@/, "");
}

export function isReservedUsername(raw: string): boolean {
  return RESERVED_USERNAMES.has(normalizeUsername(raw));
}

export function assertUsername(raw: string): string {
  const username = normalizeUsername(raw);
  if (!USERNAME_PATTERN.test(username)) {
    throw new ConvexError(
      "Usernames are 3–20 characters: lowercase letters, numbers and underscores.",
    );
  }
  if (RESERVED_USERNAMES.has(username)) {
    throw new ConvexError("That username is reserved.");
  }
  return username;
}

/** Route-level names and impersonation-prone handles. */
const RESERVED_USERNAMES = new Set([
  "admin",
  "wl",
  "w-l",
  "support",
  "official",
  "moderator",
  "mod",
  "help",
  "root",
  "system",
  "api",
  "auth",
]);

export function normalizeOptionalUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(candidate)) {
      throw new ConvexError("Use an http(s) link for the website field.");
    }
    candidate = `https://${candidate}`;
  }
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new ConvexError("That website address doesn't look like a valid URL.");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ConvexError("Use an http(s) link for the website field.");
  }
  if (!parsed.hostname.includes(".")) {
    throw new ConvexError("That website address doesn't look like a valid URL.");
  }
  return parsed.toString().slice(0, 300);
}

export function buildSearchText(parts: (string | undefined)[]): string {
  return parts
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .slice(0, 4000);
}

const REPORT_REASONS = new Set([
  "spam",
  "harassment",
  "misleading",
  "off-topic",
  "other",
]);

export function assertReportReason(reason: string): string {
  if (!REPORT_REASONS.has(reason)) {
    throw new ConvexError("Choose a valid report reason.");
  }
  return reason;
}
