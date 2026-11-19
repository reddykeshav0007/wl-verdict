/**
 * Centralized auth-linking and admin-check helpers.
 */

export const ROLES = {
  ADMIN: "admin",
} as const;

export type Role = (typeof ROLES)["ADMIN"] extends string ? (typeof ROLES)["ADMIN"] : never;

export const ROLE_KEY = "role";

export function isAdminRole(role: Role | undefined): role is Role {
  return role === "admin";
}

export const LINKING = {
  externalUserIdColumn: "clerkExternalId" as const,
  requireVerifiedEmail: true as const,
  awaitExplicitLinkingForExistingUsers: true as const,
} as const;
