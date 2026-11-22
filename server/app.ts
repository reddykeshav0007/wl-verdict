import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { ZodError, z } from "zod";
import { CATEGORIES } from "../src/lib/categories.ts";
import {
  type AuthorizedRequest,
  type ResolveUserFn,
  createRequireActiveUser,
  createRequireAdmin,
} from "./adminAuth.ts";
import { createAdminService } from "./adminService.ts";
import {
  type AuthenticatedRequest,
  type ClerkVerificationConfig,
  createOptionalClerkAuth,
  createRequireClerkAuth,
} from "./auth.ts";
import {
  checkDatabaseConnection,
  isDatabaseConfigured,
  listPublicTablesReadOnly,
  lookupClerkIdentityReadOnly,
  type ReadOnlyIdentityRecord,
} from "./db.ts";
import { HttpError } from "./errors.ts";
import { createPublicService } from "./publicService.ts";
import { createRateLimiter } from "./rateLimit.ts";
import { ensureUserRecord, getAdminAllowlist, isBootstrapAdmin } from "./schema.ts";

export interface AppDependencies {
  clerkConfig?: ClerkVerificationConfig;
  checkDb?: () => Promise<boolean>;
  listTables?: () => Promise<string[]>;
  lookupIdentity?: (
    clerkUserId: string,
  ) => Promise<ReadOnlyIdentityRecord | null>;
  isDbConfigured?: () => boolean;
  resolveUser?: ResolveUserFn;
  isAllowlistedAdmin?: (clerkUserId: string) => boolean;
  isAdminConfigured?: () => boolean;
  adminService?: ReturnType<typeof createAdminService>;
  publicService?: ReturnType<typeof createPublicService>;
  disableRateLimit?: boolean;
}

const uuidSchema = z.string().uuid("Invalid identifier format.");

const optionalWebsiteUrlSchema = z
  .string()
  .trim()
  .max(300, "Keep the URL under 300 characters.")
  .refine(
    (val) => val === "" || /^https?:\/\/.+/i.test(val),
    "Website URL must start with http:// or https://.",
  )
  .optional();

const optionalAvatarUrlSchema = z
  .string()
  .trim()
  .max(500, "Avatar URL is too long.")
  .refine(
    (val) => val === "" || /^https:\/\/.+/i.test(val),
    "Profile picture URL must start with https://.",
  )
  .optional();

const ideaInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Give the idea a name of at least 3 characters.")
    .max(100, "Idea names are limited to 100 characters."),
  shortDescription: z
    .string()
    .trim()
    .min(10, "The short pitch needs at least 10 characters.")
    .max(200, "Short pitches are limited to 200 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Make the case in at least 20 characters.")
    .max(2500, "Descriptions are limited to 2,500 characters."),
  category: z.enum(CATEGORIES),
  websiteUrl: optionalWebsiteUrlSchema,
});

const profileUpdateSchema = z
  .object({
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9_]{3,20}$/,
        "Username must be 3-20 lowercase letters, numbers, or underscores.",
      )
      .optional(),
    displayName: z
      .string()
      .trim()
      .min(1, "Display name cannot be empty.")
      .max(40, "Display name is limited to 40 characters.")
      .optional(),
    bio: z.string().trim().max(200, "Byline is limited to 200 characters.").optional(),
    avatarUrl: optionalAvatarUrlSchema,
  })
  .strict();

const voteSchema = z.object({
  ideaId: uuidSchema,
  voteType: z.enum(["W", "L"]),
});

const commentCreateSchema = z.object({
  ideaId: uuidSchema,
  content: z
    .string()
    .trim()
    .min(1, "Write something before posting.")
    .max(1000, "Comments are limited to 1,000 characters."),
});

const commentUpdateSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(1000, "Comments are limited to 1,000 characters."),
});

const reportCreateSchema = z.object({
  targetType: z.enum(["idea", "comment", "user"]),
  targetId: z.string().trim().min(1).max(128),
  reason: z.enum(["spam", "harassment", "misleading", "off-topic", "other"]),
  details: z
    .string()
    .trim()
    .max(500, "Details are limited to 500 characters.")
    .optional(),
});

const adminIdeaStatusSchema = z.object({
  status: z.enum(["published", "hidden", "removed"]),
  reason: z.string().trim().max(300).optional(),
});

const adminIdeaFeaturedSchema = z.object({
  featured: z.boolean(),
});

const adminCommentStatusSchema = z.object({
  status: z.enum(["published", "removed"]),
  reason: z.string().trim().max(300).optional(),
});

const adminReportResolutionSchema = z.object({
  status: z.enum(["reviewed", "resolved", "dismissed"]),
  note: z.string().trim().max(300).optional(),
});

const adminUserStatusSchema = z.object({
  status: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(300).optional(),
});

const noopLimiter = (_req: Request, _res: Response, next: NextFunction) => next();

export function createApiApp(deps: AppDependencies = {}) {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  const requireClerkAuth = createRequireClerkAuth(deps.clerkConfig);
  const optionalClerkAuth = createOptionalClerkAuth(deps.clerkConfig);
  const checkDb = deps.checkDb ?? checkDatabaseConnection;
  const listTables = deps.listTables ?? listPublicTablesReadOnly;
  const lookupIdentity = deps.lookupIdentity ?? lookupClerkIdentityReadOnly;
  const dbConfiguredFn = deps.isDbConfigured ?? isDatabaseConfigured;
  const resolveUser = deps.resolveUser ?? ensureUserRecord;
  const isAllowlistedAdmin = deps.isAllowlistedAdmin ?? isBootstrapAdmin;
  const checkAdminConfigured =
    deps.isAdminConfigured ??
    (deps.isAllowlistedAdmin
      ? () => true
      : () => getAdminAllowlist().size > 0);

  const requireActiveUser = createRequireActiveUser({
    resolveUser,
    isDbConfigured: dbConfiguredFn,
  });
  const requireAdmin = createRequireAdmin({
    resolveUser,
    isDbConfigured: dbConfiguredFn,
    isAllowlistedAdmin,
    isAdminConfigured: checkAdminConfigured,
  });

  const adminService = deps.adminService ?? createAdminService();
  const publicService = deps.publicService ?? createPublicService();

  const publicWriteLimiter = deps.disableRateLimit
    ? noopLimiter
    : createRateLimiter({ windowMs: 60_000, max: 60, keyPrefix: "pub-write" });
  const adminReadLimiter = deps.disableRateLimit
    ? noopLimiter
    : createRateLimiter({ windowMs: 60_000, max: 180, keyPrefix: "adm-read" });
  const adminWriteLimiter = deps.disableRateLimit
    ? noopLimiter
    : createRateLimiter({ windowMs: 60_000, max: 60, keyPrefix: "adm-write" });

  app.get("/api/health", async (_req, res) => {
    const databaseConfigured = dbConfiguredFn();
    let databaseConnected = false;
    let publicTables: string[] = [];
    let databaseError: string | null = null;

    if (databaseConfigured) {
      try {
        databaseConnected = await checkDb();
        if (databaseConnected) {
          publicTables = await listTables();
        }
      } catch (err) {
        console.error("[health] Database check failed:", err);
        databaseError = "Database connectivity check failed.";
      }
    }

    res.json({
      ok: true,
      clerkPublishableConfigured: Boolean(
        process.env.VITE_CLERK_PUBLISHABLE_KEY?.trim(),
      ),
      clerkServerConfigured: Boolean(
        process.env.CLERK_SECRET_KEY?.trim() ||
          process.env.CLERK_JWT_KEY?.trim(),
      ),
      databaseConfigured,
      databaseConnected,
      adminConfigured: checkAdminConfigured(),
      publicTables,
      ...(databaseError ? { databaseError } : {}),
    });
  });

  app.get(
    "/api/auth/session",
    requireClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const auth = req.clerkAuth!;
        const databaseConfigured = dbConfiguredFn();
        const adminConfigured = checkAdminConfigured();

        if (!databaseConfigured) {
          res.json({
            authenticated: true,
            clerkUserId: auth.clerkUserId,
            sessionId: auth.sessionId,
            databaseConfigured: false,
            databaseConnected: false,
            adminConfigured,
            identity: null,
            user: null,
          });
          return;
        }

        const databaseConnected = await checkDb();
        let dbUser = null;
        if (databaseConnected) {
          dbUser = await resolveUser(auth.clerkUserId, auth.claims);
        }

        const role =
          !adminConfigured || dbUser?.status === "suspended"
            ? "user"
            : isAllowlistedAdmin(auth.clerkUserId) || dbUser?.role === "admin"
              ? "admin"
              : "user";

        res.json({
          authenticated: true,
          clerkUserId: auth.clerkUserId,
          sessionId: auth.sessionId,
          databaseConfigured: true,
          databaseConnected,
          adminConfigured,
          identity: dbUser
            ? {
                clerkUserId: dbUser.clerk_user_id,
                email: dbUser.email,
              }
            : null,
          user: dbUser
            ? {
                clerkUserId: dbUser.clerk_user_id,
                username: dbUser.username,
                displayName: dbUser.display_name,
                avatarUrl: dbUser.avatar_url,
                bio: dbUser.bio,
                role,
                status: dbUser.status,
                suspendedReason: dbUser.suspended_reason,
              }
            : null,
        });
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/protected/me",
    requireClerkAuth,
    async (req: AuthenticatedRequest, res) => {
      const auth = req.clerkAuth!;
      if (!dbConfiguredFn()) {
        res.status(503).json({
          error:
            "Neon database connection is not configured. Set DATABASE_URL in the server environment.",
          missingEnv: ["DATABASE_URL"],
        });
        return;
      }

      try {
        const connected = await checkDb();
        const identity = connected
          ? await lookupIdentity(auth.clerkUserId)
          : null;

        res.json({
          authenticated: true,
          clerkUserId: auth.clerkUserId,
          sessionId: auth.sessionId,
          databaseConnected: connected,
          identity,
        });
      } catch (err) {
        console.error("[protected/me] Database lookup failed:", err);
        res.status(500).json({
          error: "Protected database verification failed.",
        });
      }
    },
  );

  // -------------------- Public & Authenticated Ledger APIs --------------------

  app.get("/api/stats", async (_req, res, next) => {
    try {
      if (!dbConfiguredFn()) {
        res.json({ ideas: 0, votes: 0, comments: 0 });
        return;
      }
      const stats = await publicService.getPlatformStats();
      res.json(stats);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/ideas", async (req, res, next) => {
    try {
      if (!dbConfiguredFn()) {
        res.json([]);
        return;
      }
      const query = z
        .object({
          sort: z
            .enum(["trending", "new", "featured", "topW", "topL"])
            .optional(),
          category: z.string().trim().max(60).optional(),
          limit: z.coerce.number().int().min(1).max(50).optional(),
        })
        .parse(req.query);

      const ideas = await publicService.listPublicIdeas(query);
      res.json(ideas);
    } catch (err) {
      next(err);
    }
  });

  app.get(
    "/api/ideas/mine",
    requireClerkAuth,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const ideas = await publicService.listMyIdeas(
          req.clerkAuth!.clerkUserId,
        );
        res.json(ideas);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/ideas/:slug",
    optionalClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!dbConfiguredFn()) {
          res.status(404).json({ error: "Idea not found." });
          return;
        }
        const slug = z.string().trim().min(1).max(160).parse(req.params.slug);
        let isAdmin = false;
        if (req.clerkAuth && checkAdminConfigured()) {
          try {
            const dbUser = await resolveUser(
              req.clerkAuth.clerkUserId,
              req.clerkAuth.claims,
            );
            isAdmin =
              dbUser.status !== "suspended" &&
              (isAllowlistedAdmin(req.clerkAuth.clerkUserId) ||
                dbUser.role === "admin");
          } catch {
            isAdmin = false;
          }
        }
        const detail = await publicService.getIdeaBySlug(slug, {
          clerkUserId: req.clerkAuth?.clerkUserId,
          isAdmin,
        });
        if (!detail) {
          res.status(404).json({ error: "Idea not found." });
          return;
        }
        res.json(detail);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/ideas/:id/comments",
    optionalClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!dbConfiguredFn()) {
          res.json([]);
          return;
        }
        const ideaId = uuidSchema.parse(req.params.id);
        let isAdmin = false;
        if (req.clerkAuth && checkAdminConfigured()) {
          try {
            const dbUser = await resolveUser(
              req.clerkAuth.clerkUserId,
              req.clerkAuth.claims,
            );
            isAdmin =
              dbUser.status !== "suspended" &&
              (isAllowlistedAdmin(req.clerkAuth.clerkUserId) ||
                dbUser.role === "admin");
          } catch {
            isAdmin = false;
          }
        }
        const comments = await publicService.listIdeaComments(ideaId, {
          clerkUserId: req.clerkAuth?.clerkUserId,
          isAdmin,
        });
        res.json(comments);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/ideas",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const input = ideaInputSchema.parse(req.body);
        const created = await publicService.createIdea(
          req.clerkAuth!.clerkUserId,
          input,
        );
        res.status(201).json(created);
      } catch (err) {
        next(err);
      }
    },
  );

  app.patch(
    "/api/ideas/:id",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const ideaId = uuidSchema.parse(req.params.id);
        const input = ideaInputSchema.parse(req.body);
        const updated = await publicService.updateOwnIdea(
          req.clerkAuth!.clerkUserId,
          ideaId,
          input,
        );
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/votes/mine",
    requireClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!dbConfiguredFn()) {
          res.json({ votesMap: {}, recentVotes: [] });
          return;
        }
        await resolveUser(req.clerkAuth!.clerkUserId, req.clerkAuth!.claims);
        const data = await publicService.getMyVotes(req.clerkAuth!.clerkUserId);
        res.json(data);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/votes",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const input = voteSchema.parse(req.body);
        const result = await publicService.castVote(
          req.clerkAuth!.clerkUserId,
          input.ideaId,
          input.voteType,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/comments",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const input = commentCreateSchema.parse(req.body);
        const created = await publicService.createComment(
          req.clerkAuth!.clerkUserId,
          input.ideaId,
          input.content,
        );
        res.status(201).json(created);
      } catch (err) {
        next(err);
      }
    },
  );

  app.patch(
    "/api/comments/:id",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const commentId = uuidSchema.parse(req.params.id);
        const input = commentUpdateSchema.parse(req.body);
        const result = await publicService.updateOwnComment(
          req.clerkAuth!.clerkUserId,
          commentId,
          input.content,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  app.delete(
    "/api/comments/:id",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const commentId = uuidSchema.parse(req.params.id);
        const isAdmin =
          checkAdminConfigured() &&
          req.dbUser!.status !== "suspended" &&
          (isAllowlistedAdmin(req.clerkAuth!.clerkUserId) ||
            req.dbUser!.role === "admin");
        const result = await publicService.deleteComment(
          req.clerkAuth!.clerkUserId,
          commentId,
          isAdmin,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  app.post(
    "/api/reports",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const input = reportCreateSchema.parse(req.body);
        const result = await publicService.createReport(
          req.clerkAuth!.clerkUserId,
          input,
        );
        res.status(201).json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/profile",
    requireClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!dbConfiguredFn()) {
          res.json(null);
          return;
        }
        await resolveUser(req.clerkAuth!.clerkUserId, req.clerkAuth!.claims);
        const profile = await publicService.getMyProfile(
          req.clerkAuth!.clerkUserId,
        );
        res.json(profile);
      } catch (err) {
        next(err);
      }
    },
  );

  app.patch(
    "/api/profile",
    requireClerkAuth,
    publicWriteLimiter,
    requireActiveUser,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const input = profileUpdateSchema.parse(req.body);
        const updated = await publicService.updateMyProfile(
          req.clerkAuth!.clerkUserId,
          input,
        );
        res.json(updated);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get(
    "/api/profiles/:username",
    optionalClerkAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        if (!dbConfiguredFn()) {
          res.status(404).json({ error: "Profile not found." });
          return;
        }
        const username = z
          .string()
          .trim()
          .min(1)
          .max(40)
          .parse(req.params.username);
        const profile = await publicService.getPublicProfile(
          username,
          req.clerkAuth?.clerkUserId,
        );
        if (!profile) {
          res.status(404).json({ error: "Profile not found." });
          return;
        }
        res.json(profile);
      } catch (err) {
        next(err);
      }
    },
  );

  app.get("/api/search", async (req, res, next) => {
    try {
      if (!dbConfiguredFn()) {
        res.json({ ideas: [], people: [] });
        return;
      }
      const { q } = z
        .object({
          q: z.string().trim().min(2).max(100),
        })
        .parse(req.query);
      const results = await publicService.searchLedger(q);
      res.json(results);
    } catch (err) {
      next(err);
    }
  });

  // -------------------- Protected Admin APIs (/api/admin/*) --------------------

  const adminRouter = express.Router();
  adminRouter.use(requireClerkAuth);
  adminRouter.use(requireAdmin);

  adminRouter.get(
    "/stats",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const stats = await adminService.getAdminStats(req.adminContext!);
        res.json(stats);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/overview",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const overview = await adminService.getAdminOverview(req.adminContext!);
        res.json(overview);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/ideas",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const query = z
          .object({
            status: z
              .enum(["all", "published", "hidden", "removed"])
              .optional(),
            featured: z.enum(["all", "featured", "unfeatured"]).optional(),
            search: z.string().trim().max(120).optional(),
            page: z.coerce.number().int().min(1).max(1000).optional(),
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .parse(req.query);
        const result = await adminService.listAdminIdeas(
          req.adminContext!,
          query,
        );
        res.json({ ideas: result.items, pagination: result.pagination });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/ideas/:id",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const ideaId = uuidSchema.parse(req.params.id);
        const idea = await adminService.getAdminIdeaDetail(
          req.adminContext!,
          ideaId,
        );
        res.json({ idea });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.patch(
    "/ideas/:id/status",
    adminWriteLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const ideaId = uuidSchema.parse(req.params.id);
        const body = adminIdeaStatusSchema.parse(req.body);
        const result = await adminService.setAdminIdeaStatus(
          req.adminContext!,
          ideaId,
          body.status,
          body.reason,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.patch(
    "/ideas/:id/featured",
    adminWriteLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const ideaId = uuidSchema.parse(req.params.id);
        const body = adminIdeaFeaturedSchema.parse(req.body);
        const result = await adminService.setAdminIdeaFeatured(
          req.adminContext!,
          ideaId,
          body.featured,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/reports",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const query = z
          .object({
            status: z
              .enum(["pending", "open", "reviewed", "resolved", "dismissed", "all"])
              .optional(),
            targetType: z.enum(["all", "idea", "comment", "user"]).optional(),
            page: z.coerce.number().int().min(1).max(1000).optional(),
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .parse(req.query);
        const result = await adminService.listAdminReports(
          req.adminContext!,
          query,
        );
        res.json({ reports: result.items, pagination: result.pagination });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.patch(
    "/reports/:id",
    adminWriteLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const reportId = uuidSchema.parse(req.params.id);
        const body = adminReportResolutionSchema.parse(req.body);
        const result = await adminService.resolveAdminReport(
          req.adminContext!,
          reportId,
          body.status,
          body.note,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/comments",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const rawQuery = z
          .object({
            status: z.enum(["all", "published", "removed"]).optional(),
            reportedOnly: z.enum(["true", "false"]).optional(),
            search: z.string().trim().max(120).optional(),
            page: z.coerce.number().int().min(1).max(1000).optional(),
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .parse(req.query);
        const result = await adminService.listAdminComments(
          req.adminContext!,
          {
            status: rawQuery.status,
            reportedOnly: rawQuery.reportedOnly === "true",
            search: rawQuery.search,
            page: rawQuery.page,
            limit: rawQuery.limit,
          },
        );
        res.json({ comments: result.items, pagination: result.pagination });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.patch(
    "/comments/:id/status",
    adminWriteLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const commentId = uuidSchema.parse(req.params.id);
        const body = adminCommentStatusSchema.parse(req.body);
        const result = await adminService.setAdminCommentStatus(
          req.adminContext!,
          commentId,
          body.status,
          body.reason,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/users",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const query = z
          .object({
            status: z.enum(["all", "active", "suspended"]).optional(),
            search: z.string().trim().max(120).optional(),
            page: z.coerce.number().int().min(1).max(1000).optional(),
            limit: z.coerce.number().int().min(1).max(200).optional(),
          })
          .parse(req.query);
        const result = await adminService.listAdminUsers(
          req.adminContext!,
          query,
        );
        res.json({ users: result.items, pagination: result.pagination });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/users/:clerkUserId",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const targetClerkUserId = z
          .string()
          .trim()
          .min(1)
          .max(128)
          .parse(req.params.clerkUserId);
        const user = await adminService.getAdminUserDetail(
          req.adminContext!,
          targetClerkUserId,
        );
        res.json({ user });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.patch(
    "/users/:clerkUserId/status",
    adminWriteLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const targetClerkUserId = z
          .string()
          .trim()
          .min(1)
          .max(128)
          .parse(req.params.clerkUserId);
        const body = adminUserStatusSchema.parse(req.body);
        const result = await adminService.setAdminUserStatus(
          req.adminContext!,
          targetClerkUserId,
          body.status,
          body.reason,
        );
        res.json(result);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/audit-logs",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const query = z
          .object({
            action: z.string().trim().max(64).optional(),
            search: z.string().trim().max(120).optional(),
            page: z.coerce.number().int().min(1).max(1000).optional(),
            limit: z.coerce.number().int().min(1).max(250).optional(),
          })
          .parse(req.query);
        const result = await adminService.listAdminAuditLogs(
          req.adminContext!,
          query,
        );
        res.json({ logs: result.items, pagination: result.pagination });
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.get(
    "/settings",
    adminReadLimiter,
    async (req: AuthorizedRequest, res, next) => {
      try {
        const settings = await adminService.getAdminPlatformInfo(
          req.adminContext!,
        );
        res.json(settings);
      } catch (err) {
        next(err);
      }
    },
  );

  adminRouter.use((_req, res) => {
    res.status(404).json({ error: "Admin endpoint not found." });
  });

  app.use("/api/admin", adminRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  // Safe JSON error handler — never leaks DATABASE_URL or secret credentials
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) {
      _next(err);
      return;
    }

    if (err instanceof ZodError) {
      res.status(400).json({
        error: err.issues[0]?.message ?? "Invalid request parameters.",
        issues: err.issues,
      });
      return;
    }

    if (err instanceof HttpError) {
      res.status(err.status).json({
        error: err.message,
        ...(err.code ? { code: err.code } : {}),
      });
      return;
    }

    console.error("[api error]", err);
    res.status(500).json({
      error: "An unexpected server error occurred.",
    });
  });

  return app;
}
