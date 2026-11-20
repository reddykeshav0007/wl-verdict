import { createClerkClient } from "@clerk/backend";
import { getDbPool, isDatabaseConfigured } from "./db.ts";

let schemaPromise: Promise<void> | null = null;

export function getAdminAllowlist(): Set<string> {
  const raw = process.env.ADMIN_CLERK_USER_ID ?? "";
  return new Set(
    raw
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean),
  );
}

export function isBootstrapAdmin(clerkUserId: string): boolean {
  if (!clerkUserId) return false;
  return getAdminAllowlist().has(clerkUserId);
}

/**
 * Idempotently ensures the canonical W/L PostgreSQL tables and indexes exist.
 * Never drops, truncates, or destructively modifies existing data.
 */
export async function ensureSchema(): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error(
      "Neon database connection is not configured. Set DATABASE_URL in the server environment.",
    );
  }

  if (!schemaPromise) {
    schemaPromise = (async () => {
      const db = getDbPool();
      await db.query(`
        CREATE EXTENSION IF NOT EXISTS pgcrypto;

        CREATE TABLE IF NOT EXISTS public.users (
          clerk_user_id TEXT PRIMARY KEY,
          email TEXT,
          username TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          avatar_url TEXT,
          bio TEXT,
          role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
          status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
          suspended_at TIMESTAMPTZ,
          suspended_reason TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS public.ideas (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          clerk_user_id TEXT NOT NULL REFERENCES public.users (clerk_user_id) ON DELETE RESTRICT,
          title TEXT NOT NULL,
          slug TEXT NOT NULL UNIQUE,
          short_description TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL,
          website_url TEXT,
          status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden', 'removed')),
          featured BOOLEAN NOT NULL DEFAULT FALSE,
          featured_at TIMESTAMPTZ,
          w_votes INTEGER NOT NULL DEFAULT 0,
          l_votes INTEGER NOT NULL DEFAULT 0,
          comment_count INTEGER NOT NULL DEFAULT 0,
          last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          deleted_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS ideas_status_created_idx
          ON public.ideas (status, created_at DESC);
        CREATE INDEX IF NOT EXISTS ideas_category_status_created_idx
          ON public.ideas (category, status, created_at DESC);
        CREATE INDEX IF NOT EXISTS ideas_user_idx
          ON public.ideas (clerk_user_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS ideas_featured_idx
          ON public.ideas (featured_at DESC)
          WHERE featured = TRUE;

        CREATE TABLE IF NOT EXISTS public.votes (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          idea_id UUID NOT NULL REFERENCES public.ideas (id) ON DELETE CASCADE,
          clerk_user_id TEXT NOT NULL REFERENCES public.users (clerk_user_id) ON DELETE CASCADE,
          vote_type TEXT NOT NULL CHECK (vote_type IN ('W', 'L')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT votes_one_per_user_per_idea UNIQUE (idea_id, clerk_user_id)
        );

        CREATE INDEX IF NOT EXISTS votes_idea_idx ON public.votes (idea_id);
        CREATE INDEX IF NOT EXISTS votes_user_idx ON public.votes (clerk_user_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS public.comments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          idea_id UUID NOT NULL REFERENCES public.ideas (id) ON DELETE CASCADE,
          clerk_user_id TEXT NOT NULL REFERENCES public.users (clerk_user_id) ON DELETE CASCADE,
          content TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'removed')),
          deleted_at TIMESTAMPTZ,
          deleted_by TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS comments_idea_status_idx
          ON public.comments (idea_id, status, created_at DESC);
        CREATE INDEX IF NOT EXISTS comments_user_idx
          ON public.comments (clerk_user_id, created_at DESC);

        CREATE TABLE IF NOT EXISTS public.reports (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          reporter_clerk_user_id TEXT NOT NULL REFERENCES public.users (clerk_user_id) ON DELETE CASCADE,
          target_type TEXT NOT NULL CHECK (target_type IN ('idea', 'comment', 'user')),
          target_id TEXT NOT NULL,
          reason TEXT NOT NULL CHECK (reason IN ('spam', 'harassment', 'misleading', 'off-topic', 'other')),
          details TEXT,
          status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
          resolved_by TEXT,
          resolved_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        DO $$
        DECLARE
          c_name text;
        BEGIN
          SELECT conname INTO c_name
          FROM pg_constraint
          WHERE conrelid = 'public.reports'::regclass
            AND contype = 'c'
            AND pg_get_constraintdef(oid) LIKE '%status%'
            AND pg_get_constraintdef(oid) NOT LIKE '%reviewed%';
          IF c_name IS NOT NULL THEN
            EXECUTE format('ALTER TABLE public.reports DROP CONSTRAINT %I', c_name);
            ALTER TABLE public.reports
              ADD CONSTRAINT reports_status_check
              CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed'));
          END IF;
        END $$;

        CREATE INDEX IF NOT EXISTS reports_status_created_idx
          ON public.reports (status, created_at DESC);
        CREATE UNIQUE INDEX IF NOT EXISTS reports_open_unique_idx
          ON public.reports (reporter_clerk_user_id, target_type, target_id)
          WHERE status IN ('open', 'reviewed');

        CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          actor_clerk_user_id TEXT NOT NULL,
          action TEXT NOT NULL,
          target_type TEXT NOT NULL,
          target_id TEXT NOT NULL,
          metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS admin_audit_logs_created_idx
          ON public.admin_audit_logs (created_at DESC);
        CREATE INDEX IF NOT EXISTS admin_audit_logs_actor_idx
          ON public.admin_audit_logs (actor_clerk_user_id, created_at DESC);
      `);
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

export function resetSchemaCacheForTests(): void {
  schemaPromise = null;
}

export interface DbUserRow {
  clerk_user_id: string;
  email: string | null;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string | null;
  role: "user" | "admin";
  status: "active" | "suspended";
  suspended_at: string | null;
  suspended_reason: string | null;
  created_at: string;
  updated_at: string;
}

function sanitizeUsernameBase(seed: string): string {
  const cleaned = seed.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 15);
  return cleaned.length >= 3 ? cleaned : "member";
}

async function fetchClerkProfileFallback(clerkUserId: string): Promise<{
  email: string | null;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
}> {
  const secretKey = process.env.CLERK_SECRET_KEY?.trim();
  if (!secretKey || !clerkUserId.startsWith("user_")) {
    return { email: null, displayName: null, username: null, avatarUrl: null };
  }

  try {
    const client = createClerkClient({ secretKey });
    const clerkUser = await Promise.race([
      client.users.getUser(clerkUserId),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Clerk profile lookup timed out")), 2500),
      ),
    ]);

    const primaryEmailObj =
      clerkUser.emailAddresses?.find(
        (addr) => addr.id === clerkUser.primaryEmailAddressId,
      ) ?? clerkUser.emailAddresses?.[0];
    const email = primaryEmailObj?.emailAddress?.trim().toLowerCase() ?? null;

    const fullName = [clerkUser.firstName?.trim(), clerkUser.lastName?.trim()]
      .filter(Boolean)
      .join(" ")
      .trim();
    const displayName =
      fullName ||
      clerkUser.username?.trim() ||
      (email ? email.split("@")[0] : null);

    return {
      email,
      displayName: displayName ? displayName.slice(0, 40) : null,
      username: clerkUser.username?.trim() ?? null,
      avatarUrl: clerkUser.hasImage && clerkUser.imageUrl ? clerkUser.imageUrl : null,
    };
  } catch {
    return { email: null, displayName: null, username: null, avatarUrl: null };
  }
}

/**
 * Ensures a verified Clerk user has a server-side record in `public.users`.
 * Bootstraps `role = 'admin'` ONLY when `clerkUserId` matches the server-side
 * `ADMIN_CLERK_USER_ID` allowlist. Never accepts role from client input.
 */
export async function ensureUserRecord(
  clerkUserId: string,
  claims: Record<string, unknown> = {},
): Promise<DbUserRow> {
  await ensureSchema();
  const db = getDbPool();
  const allowlistedAdmin = isBootstrapAdmin(clerkUserId);

  const existing = await db.query<DbUserRow>(
    `SELECT * FROM public.users WHERE clerk_user_id = $1 LIMIT 1`,
    [clerkUserId],
  );

  if (existing.rows[0]) {
    const current = existing.rows[0];
    if (allowlistedAdmin && current.role !== "admin") {
      const promoted = await db.query<DbUserRow>(
        `UPDATE public.users
         SET role = 'admin', updated_at = NOW()
         WHERE clerk_user_id = $1
         RETURNING *`,
        [clerkUserId],
      );
      return promoted.rows[0]!;
    }
    return current;
  }

  let email =
    typeof claims.email === "string"
      ? claims.email.trim().toLowerCase()
      : null;
  let rawName =
    typeof claims.name === "string" && claims.name.trim()
      ? claims.name.trim().slice(0, 40)
      : null;
  let claimUsername =
    typeof claims.username === "string" && claims.username.trim()
      ? claims.username.trim()
      : null;
  let avatarUrl: string | null = null;

  if (!email || !rawName) {
    const enriched = await fetchClerkProfileFallback(clerkUserId);
    email = email ?? enriched.email;
    rawName = rawName ?? enriched.displayName;
    claimUsername = claimUsername ?? enriched.username;
    avatarUrl = enriched.avatarUrl;
  }

  const seed = email?.split("@")[0] ?? claimUsername ?? clerkUserId.slice(-8);
  const base = sanitizeUsernameBase(seed);

  for (let attempt = 0; attempt < 25; attempt++) {
    const suffix = attempt === 0 ? "" : String(attempt);
    const candidate = `${base.slice(0, 20 - suffix.length)}${suffix}`;
    const displayName = rawName ?? candidate;
    try {
      const inserted = await db.query<DbUserRow>(
        `INSERT INTO public.users (
           clerk_user_id, email, username, display_name, avatar_url, role, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'active')
         ON CONFLICT (clerk_user_id) DO UPDATE
           SET role = CASE
             WHEN $6 = 'admin' THEN 'admin'
             ELSE public.users.role
           END
         RETURNING *`,
        [
          clerkUserId,
          email,
          candidate,
          displayName,
          avatarUrl,
          allowlistedAdmin ? "admin" : "user",
        ],
      );
      return inserted.rows[0]!;
    } catch (err) {
      const pgCode =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (pgCode === "23505") {
        // Check whether conflict was on clerk_user_id (race) or username
        const raced = await db.query<DbUserRow>(
          `SELECT * FROM public.users WHERE clerk_user_id = $1 LIMIT 1`,
          [clerkUserId],
        );
        if (raced.rows[0]) return raced.rows[0];
        continue;
      }
      throw err;
    }
  }

  const fallbackUsername = `member_${clerkUserId.replace(/[^a-z0-9]/gi, "").toLowerCase().slice(-10)}`;
  const inserted = await db.query<DbUserRow>(
    `INSERT INTO public.users (
       clerk_user_id, email, username, display_name, avatar_url, role, status
     )
     VALUES ($1, $2, $3, $4, $5, $6, 'active')
     ON CONFLICT (clerk_user_id) DO UPDATE
       SET updated_at = NOW()
     RETURNING *`,
    [
      clerkUserId,
      email,
      fallbackUsername,
      rawName ?? fallbackUsername,
      avatarUrl,
      allowlistedAdmin ? "admin" : "user",
    ],
  );
  return inserted.rows[0]!;
}
