import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "./auth.ts";
import { isDatabaseConfigured } from "./db.ts";
import {
  type DbUserRow,
  ensureUserRecord,
  getAdminAllowlist,
  isBootstrapAdmin,
} from "./schema.ts";

export interface VerifiedAdminContext {
  clerkUserId: string;
  username: string;
  role: "admin";
}

export interface AuthorizedRequest extends AuthenticatedRequest {
  dbUser?: DbUserRow;
  adminContext?: VerifiedAdminContext;
}

export type ResolveUserFn = (
  clerkUserId: string,
  claims: Record<string, unknown>,
) => Promise<DbUserRow>;

export function createRequireActiveUser(deps?: {
  resolveUser?: ResolveUserFn;
  isDbConfigured?: () => boolean;
}) {
  const resolveUser = deps?.resolveUser ?? ensureUserRecord;
  const dbConfiguredFn = deps?.isDbConfigured ?? isDatabaseConfigured;

  return async function requireActiveUser(
    req: AuthorizedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (!req.clerkAuth) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!dbConfiguredFn()) {
      res.status(503).json({
        error:
          "Neon database connection is not configured. Set DATABASE_URL in the server environment.",
        missingEnv: ["DATABASE_URL"],
      });
      return;
    }

    try {
      const user = await resolveUser(
        req.clerkAuth.clerkUserId,
        req.clerkAuth.claims,
      );
      if (user.status === "suspended") {
        res.status(403).json({
          error:
            user.suspended_reason?.trim() ||
            "Your account has been suspended and cannot perform this action.",
          code: "ACCOUNT_SUSPENDED",
        });
        return;
      }
      req.dbUser = user;
      next();
    } catch (err) {
      console.error("[auth] Failed to verify active user status:", err);
      res.status(500).json({
        error: "Failed to verify user account status.",
      });
    }
  };
}

export function createRequireAdmin(deps?: {
  resolveUser?: ResolveUserFn;
  isDbConfigured?: () => boolean;
  isAllowlistedAdmin?: (clerkUserId: string) => boolean;
  isAdminConfigured?: () => boolean;
}) {
  const resolveUser = deps?.resolveUser ?? ensureUserRecord;
  const dbConfiguredFn = deps?.isDbConfigured ?? isDatabaseConfigured;
  const checkAllowlist = deps?.isAllowlistedAdmin ?? isBootstrapAdmin;
  const checkAdminConfigured =
    deps?.isAdminConfigured ??
    (deps?.isAllowlistedAdmin
      ? () => true
      : () => getAdminAllowlist().size > 0);

  return async function requireAdmin(
    req: AuthorizedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    if (!req.clerkAuth) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    if (!checkAdminConfigured()) {
      res.status(403).json({
        error:
          "Administrator access is locked until an initial administrator is configured on the server.",
        code: "ADMIN_NOT_CONFIGURED",
      });
      return;
    }
    if (!dbConfiguredFn()) {
      res.status(503).json({
        error:
          "Neon database connection is not configured. Set DATABASE_URL in the server environment.",
        missingEnv: ["DATABASE_URL"],
      });
      return;
    }

    try {
      const user = await resolveUser(
        req.clerkAuth.clerkUserId,
        req.clerkAuth.claims,
      );

      if (user.status === "suspended") {
        res.status(403).json({
          error: "Suspended accounts cannot access administrator tools.",
          code: "ACCOUNT_SUSPENDED",
        });
        return;
      }

      const allowlisted = checkAllowlist(req.clerkAuth.clerkUserId);
      const isAdmin = allowlisted || user.role === "admin";

      if (!isAdmin) {
        res.status(403).json({
          error: "Forbidden: administrator privileges are required.",
        });
        return;
      }

      req.dbUser = user;
      req.adminContext = {
        clerkUserId: user.clerk_user_id,
        username: user.username,
        role: "admin",
      };
      next();
    } catch (err) {
      console.error("[auth] Failed to verify administrator authorization:", err);
      res.status(500).json({
        error: "Failed to verify administrator authorization.",
      });
    }
  };
}
