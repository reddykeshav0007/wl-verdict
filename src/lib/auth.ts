/**
 * Centralized auth-linking and admin-check helpers.
 *
 * Pure utility/config surface. No Convex schema is defined here; Convex schema
 * is exclusively owned by `src/convex/schema.ts`.
 */

import type { Role } from "../convex/roles";

/**
 * Linking policy notes (not runtime logic here).
 *
 * - Existing Convex user records are never deleted, renamed, or column-
 *   renames as part of this migration.
 * - The authoritative link from a Convex user record to its current Clerk
 *   identity is the `clerkExternalId` column on the existing `users` table.
 *   It is added only after the baseline migration is reviewed and approved.
 * - Linking is directional and gated:
 *     * Server-side: a Clerk-authenticated request supplies a verified JWT via
 *       `ConvexProviderWithClerk` + `getToken({ template: "convex" })`. From
 *       that JWT we derive the Clerk user id and resolve/upsert the Convex user
 *       record through the Convex backend (not the frontend).
 *     * The backend requires a verified email before any link is made.
 *     * Linking is never produced automatically by email address alone.
 * - Brand-new Clerk users: the Convex backend creates a fresh Convex user
 *   record and stores the Clerk id in `clerkExternalId`, so existing
 *   ideas/votes/comments/reports/profiles attach to a stable internal Convex
 *   user id.
 * - Existing Convex users: a Clerk account is linked to an existing Convex user
 *   only after a verified-match check and any explicit product-level linking
 *   step later added. Email matching alone is not sufficient.
 * - Admin roles remain server-side. Frontend role hints are read-only
 *   decorations; mutation/query authorization always reads the Convex user
 *   record role, not Clerk claims directly.
 */
export { ROLES } from "../convex/roles";
export type { Role } from "../convex/roles";

export const ROLE_KEY = "role";

export function isAdminRole(role: Role | undefined): role is Role {
  return role === "admin";
}

export const LINKING = {
  externalUserIdColumn: "clerkExternalId" as const,
  requireVerifiedEmail: true as const,
  awaitExplicitLinkingForExistingUsers: true as const,
} as const;
