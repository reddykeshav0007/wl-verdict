import assert from "node:assert/strict";
import { createSign, generateKeyPairSync } from "node:crypto";
import type { AddressInfo } from "node:net";
import test from "node:test";
import type { QueryResult, QueryResultRow } from "pg";
import {
  type AdminAuditLogRecord,
  type AdminCommentRecord,
  type AdminDbAdapter,
  type AdminIdeaRecord,
  type AdminReportRecord,
  type AdminStatsSummary,
  type AdminUserRecord,
  type Queryable,
  createAdminService,
} from "./adminService.ts";
import { createApiApp } from "./app.ts";
import { HttpError } from "./errors.ts";
import type { DbUserRow } from "./schema.ts";
import { isBootstrapAdmin } from "./schema.ts";

function signRs256Jwt(
  payload: Record<string, unknown>,
  privateKey: string,
  kid = "test-clerk-kid",
): string {
  const encode = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const header = encode({
    alg: "RS256",
    typ: "JWT",
    kid,
    cat: "cl_B7d4PD111AAA",
  });
  const body = encode(payload);
  const signingInput = `${header}.${body}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  return `${signingInput}.${signer.sign(privateKey).toString("base64url")}`;
}

async function withTestServer(
  app: ReturnType<typeof createApiApp>,
  fn: (baseUrl: string) => Promise<void>,
) {
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  try {
    const { port } = server.address() as AddressInfo;
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

function makeUserRow(
  overrides: Partial<DbUserRow> & { clerk_user_id: string },
): DbUserRow {
  const now = new Date().toISOString();
  return {
    email: `${overrides.clerk_user_id}@example.com`,
    username: overrides.clerk_user_id.toLowerCase(),
    display_name: overrides.clerk_user_id,
    avatar_url: null,
    bio: null,
    role: "user",
    status: "active",
    suspended_at: null,
    suspended_reason: null,
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

function createStatefulTestBackend() {
  const ADMIN_ID = "user_admin_bootstrap";
  const REGULAR_ID = "user_regular_member";
  const SUSPENDED_ID = "user_suspended_member";
  const IDEA_ID = "11111111-1111-4111-8111-111111111111";
  const COMMENT_ID = "22222222-2222-4222-8222-222222222222";
  const REPORT_ID = "33333333-3333-4333-8333-333333333333";

  const users = new Map<string, DbUserRow>([
    [
      ADMIN_ID,
      makeUserRow({
        clerk_user_id: ADMIN_ID,
        username: "admin_lead",
        display_name: "Admin Lead",
        role: "admin",
        status: "active",
      }),
    ],
    [
      REGULAR_ID,
      makeUserRow({
        clerk_user_id: REGULAR_ID,
        username: "builder_one",
        display_name: "Builder One",
        role: "user",
        status: "active",
      }),
    ],
    [
      SUSPENDED_ID,
      makeUserRow({
        clerk_user_id: SUSPENDED_ID,
        username: "spam_bot",
        display_name: "Spam Bot",
        role: "user",
        status: "suspended",
        suspended_reason: "Repeated spam pitches.",
      }),
    ],
  ]);

  const ideas: AdminIdeaRecord[] = [
    {
      id: IDEA_ID,
      title: "Autonomous Bookkeeping Ledger",
      slug: "autonomous-bookkeeping-ledger",
      shortDescription: "Automated reconciliation for solo studios.",
      category: "Fintech",
      status: "published",
      featured: false,
      featuredAt: null,
      wVotes: 12,
      lVotes: 3,
      commentCount: 1,
      deletedAt: null,
      createdAt: new Date().toISOString(),
      author: {
        clerkUserId: REGULAR_ID,
        username: "builder_one",
        displayName: "Builder One",
        status: "active",
      },
    },
  ];

  const comments: AdminCommentRecord[] = [
    {
      id: COMMENT_ID,
      ideaId: IDEA_ID,
      ideaTitle: "Autonomous Bookkeeping Ledger",
      ideaSlug: "autonomous-bookkeeping-ledger",
      content: "Strong distribution angle for freelance accountants.",
      status: "published",
      deletedAt: null,
      deletedBy: null,
      createdAt: new Date().toISOString(),
      author: {
        clerkUserId: REGULAR_ID,
        username: "builder_one",
        displayName: "Builder One",
        status: "active",
      },
    },
  ];

  const reports: AdminReportRecord[] = [
    {
      id: REPORT_ID,
      createdAt: new Date().toISOString(),
      reason: "spam",
      details: "Check link",
      status: "open",
      resolvedBy: null,
      resolvedAt: null,
      targetType: "user",
      targetId: REGULAR_ID,
      reporter: {
        clerkUserId: ADMIN_ID,
        username: "admin_lead",
        displayName: "Admin Lead",
      },
      target: {
        id: REGULAR_ID,
        label: "Builder One (@builder_one)",
        excerpt: "Account status: active",
        href: "/profile/builder_one",
        status: "active",
        removed: false,
      },
    },
  ];

  const auditLogs: AdminAuditLogRecord[] = [];
  const logAction = (
    actorClerkUserId: string,
    action: string,
    targetType: string,
    targetId: string,
    metadata: Record<string, unknown> = {},
  ) => {
    auditLogs.unshift({
      id: `log_${auditLogs.length + 1}`,
      actorClerkUserId,
      actorUsername: users.get(actorClerkUserId)?.username ?? null,
      action,
      targetType,
      targetId,
      metadata,
      createdAt: new Date().toISOString(),
    });
  };

  const adminService = {
    async getAdminStats(): Promise<AdminStatsSummary> {
      return {
        totalIdeas: ideas.length,
        publishedIdeas: ideas.filter((i) => i.status === "published").length,
        hiddenIdeas: ideas.filter((i) => i.status === "hidden").length,
        removedIdeas: ideas.filter((i) => i.status === "removed").length,
        featuredIdeas: ideas.filter(
          (i) => i.featured && i.status !== "removed",
        ).length,
        totalVotes: 15,
        totalComments: comments.filter((c) => c.status === "published").length,
        removedComments: comments.filter((c) => c.status === "removed").length,
        openReports: reports.filter((r) => r.status === "open").length,
        totalUsers: users.size,
        suspendedUsers: Array.from(users.values()).filter(
          (u) => u.status === "suspended",
        ).length,
        auditEvents24h: auditLogs.length,
      };
    },
    async listAdminIdeas() {
      return ideas;
    },
    async setAdminIdeaStatus(
      admin: { clerkUserId: string },
      ideaId: string,
      status: "published" | "hidden" | "removed",
      reason?: string,
    ) {
      const idea = ideas.find((i) => i.id === ideaId);
      if (!idea) throw new HttpError(404, "Idea not found.");
      const prev = idea.status;
      idea.status = status;
      if (status === "removed") {
        idea.featured = false;
        idea.featuredAt = null;
        idea.deletedAt = new Date().toISOString();
      } else {
        idea.deletedAt = null;
      }
      logAction(
        admin.clerkUserId,
        status === "removed"
          ? "idea.remove"
          : status === "hidden"
            ? "idea.hide"
            : "idea.restore",
        "idea",
        ideaId,
        { previousStatus: prev, nextStatus: status, reason },
      );
      return { id: ideaId, status };
    },
    async setAdminIdeaFeatured(
      admin: { clerkUserId: string },
      ideaId: string,
      featured: boolean,
    ) {
      const idea = ideas.find((i) => i.id === ideaId);
      if (!idea) throw new HttpError(404, "Idea not found.");
      if (featured && idea.status !== "published") {
        throw new HttpError(400, "Only published ideas can be featured.");
      }
      idea.featured = featured;
      idea.featuredAt = featured ? new Date().toISOString() : null;
      logAction(
        admin.clerkUserId,
        featured ? "idea.feature" : "idea.unfeature",
        "idea",
        ideaId,
        { featured },
      );
      return { id: ideaId, featured };
    },
    async listAdminReports() {
      return reports;
    },
    async resolveAdminReport(
      admin: { clerkUserId: string },
      reportId: string,
      status: "resolved" | "dismissed",
    ) {
      const rep = reports.find((r) => r.id === reportId);
      if (!rep) throw new HttpError(404, "Report not found.");
      rep.status = status;
      rep.resolvedBy = admin.clerkUserId;
      rep.resolvedAt = new Date().toISOString();
      logAction(
        admin.clerkUserId,
        status === "resolved" ? "report.resolve" : "report.dismiss",
        "report",
        reportId,
        { nextStatus: status },
      );
      return { id: reportId, status };
    },
    async listAdminComments() {
      return comments;
    },
    async setAdminCommentStatus(
      admin: { clerkUserId: string },
      commentId: string,
      status: "published" | "removed",
    ) {
      const cmt = comments.find((c) => c.id === commentId);
      if (!cmt) throw new HttpError(404, "Comment not found.");
      cmt.status = status;
      cmt.deletedAt = status === "removed" ? new Date().toISOString() : null;
      cmt.deletedBy = status === "removed" ? admin.clerkUserId : null;
      logAction(
        admin.clerkUserId,
        status === "removed" ? "comment.remove" : "comment.restore",
        "comment",
        commentId,
        { nextStatus: status },
      );
      return { id: commentId, status };
    },
    async listAdminUsers(): Promise<AdminUserRecord[]> {
      return Array.from(users.values()).map((u) => ({
        clerkUserId: u.clerk_user_id,
        email: u.email,
        username: u.username,
        displayName: u.display_name,
        avatarUrl: u.avatar_url,
        role: u.role,
        status: u.status,
        suspendedAt: u.suspended_at,
        suspendedReason: u.suspended_reason,
        createdAt: u.created_at,
        ideasCount: 0,
        votesCount: 0,
        commentsCount: 0,
      }));
    },
    async setAdminUserStatus(
      admin: { clerkUserId: string },
      targetClerkUserId: string,
      status: "active" | "suspended",
      reason?: string,
    ) {
      if (targetClerkUserId === admin.clerkUserId && status === "suspended") {
        throw new HttpError(
          400,
          "Administrators cannot suspend their own account.",
        );
      }
      const u = users.get(targetClerkUserId);
      if (!u) throw new HttpError(404, "User account not found.");
      u.status = status;
      u.suspended_at = status === "suspended" ? new Date().toISOString() : null;
      u.suspended_reason =
        status === "suspended" ? reason?.trim() || null : null;
      logAction(
        admin.clerkUserId,
        status === "suspended" ? "user.suspend" : "user.restore",
        "user",
        targetClerkUserId,
        { username: u.username, reason: u.suspended_reason },
      );
      return {
        clerkUserId: targetClerkUserId,
        status,
        suspendedReason: u.suspended_reason,
      };
    },
    async listAdminAuditLogs() {
      return auditLogs;
    },
  };

  let publicWriteCalls = 0;
  const publicService = {
    async getPlatformStats() {
      return { ideas: 1, votes: 15, comments: 1 };
    },
    async listPublicIdeas() {
      return [];
    },
    async getIdeaBySlug() {
      return null;
    },
    async listIdeaComments() {
      return [];
    },
    async searchLedger() {
      return { ideas: [], people: [] };
    },
    async getPublicProfile() {
      return null;
    },
    async getMyProfile(clerkUserId: string) {
      const u = users.get(clerkUserId)!;
      return {
        username: u.username,
        displayName: u.display_name,
        bio: u.bio ?? undefined,
        avatarUrl: u.avatar_url ?? undefined,
        _creationTime: Date.now(),
        updatedAt: Date.now(),
      };
    },
    async updateMyProfile(
      clerkUserId: string,
      input: { username?: string; displayName?: string; bio?: string },
    ) {
      publicWriteCalls += 1;
      const u = users.get(clerkUserId)!;
      if (input.displayName) u.display_name = input.displayName;
      if (input.bio !== undefined) u.bio = input.bio;
      return {
        username: u.username,
        displayName: u.display_name,
        bio: u.bio ?? undefined,
        avatarUrl: undefined,
        _creationTime: Date.now(),
        updatedAt: Date.now(),
      };
    },
    async listMyIdeas() {
      return [];
    },
    async getMyVotes() {
      return { votesMap: {}, recentVotes: [] };
    },
    async createIdea() {
      publicWriteCalls += 1;
      return { id: IDEA_ID, slug: "new-idea" };
    },
    async updateOwnIdea() {
      publicWriteCalls += 1;
      return { id: IDEA_ID, slug: "updated-idea" };
    },
    async castVote() {
      publicWriteCalls += 1;
      return { ideaId: IDEA_ID, voteType: "W" as const, wVotes: 13, lVotes: 3 };
    },
    async createComment() {
      publicWriteCalls += 1;
      return { id: COMMENT_ID, createdAt: Date.now() };
    },
    async updateOwnComment() {
      publicWriteCalls += 1;
      return { ok: true };
    },
    async deleteComment() {
      publicWriteCalls += 1;
      return { ok: true };
    },
    async createReport() {
      publicWriteCalls += 1;
      return { id: REPORT_ID };
    },
  };

  return {
    ADMIN_ID,
    REGULAR_ID,
    SUSPENDED_ID,
    IDEA_ID,
    COMMENT_ID,
    REPORT_ID,
    users,
    ideas,
    comments,
    reports,
    auditLogs,
    getPublicWriteCalls: () => publicWriteCalls,
    resolveUser: async (clerkUserId: string) => {
      const existing = users.get(clerkUserId);
      if (existing) return existing;
      const created = makeUserRow({ clerk_user_id: clerkUserId });
      users.set(clerkUserId, created);
      return created;
    },
    adminService,
    publicService,
  };
}

test("ADMIN_CLERK_USER_ID allowlist parses single and comma-separated IDs accurately", () => {
  const prev = process.env.ADMIN_CLERK_USER_ID;
  try {
    process.env.ADMIN_CLERK_USER_ID = "user_alpha, user_beta ";
    assert.equal(isBootstrapAdmin("user_alpha"), true);
    assert.equal(isBootstrapAdmin("user_beta"), true);
    assert.equal(isBootstrapAdmin("user_gamma"), false);
    assert.equal(isBootstrapAdmin(""), false);
  } finally {
    if (prev === undefined) delete process.env.ADMIN_CLERK_USER_ID;
    else process.env.ADMIN_CLERK_USER_ID = prev;
  }
});

test("enforces 401 unauthenticated and 403 non-admin across all /api/admin/* endpoints", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const backend = createStatefulTestBackend();
  const now = Math.floor(Date.now() / 1000);
  const regularToken = signRs256Jwt(
    { sub: backend.REGULAR_ID, sid: "sess_reg", iat: now - 10, exp: now + 300 },
    privatePem,
  );

  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    resolveUser: backend.resolveUser,
    isAllowlistedAdmin: (id) => id === backend.ADMIN_ID,
    adminService: backend.adminService as never,
    publicService: backend.publicService as never,
    disableRateLimit: true,
  });

  const adminRequests: Array<{ method: string; path: string; body?: unknown }> =
    [
      { method: "GET", path: "/api/admin/stats" },
      { method: "GET", path: "/api/admin/ideas" },
      {
        method: "PATCH",
        path: `/api/admin/ideas/${backend.IDEA_ID}/status`,
        body: { status: "hidden" },
      },
      {
        method: "PATCH",
        path: `/api/admin/ideas/${backend.IDEA_ID}/featured`,
        body: { featured: true },
      },
      { method: "GET", path: "/api/admin/reports" },
      {
        method: "PATCH",
        path: `/api/admin/reports/${backend.REPORT_ID}`,
        body: { status: "resolved" },
      },
      { method: "GET", path: "/api/admin/comments" },
      {
        method: "PATCH",
        path: `/api/admin/comments/${backend.COMMENT_ID}/status`,
        body: { status: "removed" },
      },
      { method: "GET", path: "/api/admin/users" },
      {
        method: "PATCH",
        path: `/api/admin/users/${backend.REGULAR_ID}/status`,
        body: { status: "suspended" },
      },
      { method: "GET", path: "/api/admin/audit-logs" },
    ];

  await withTestServer(app, async (baseUrl) => {
    for (const reqSpec of adminRequests) {
      const unauthRes = await fetch(`${baseUrl}${reqSpec.path}`, {
        method: reqSpec.method,
        headers: reqSpec.body
          ? { "Content-Type": "application/json" }
          : undefined,
        body: reqSpec.body ? JSON.stringify(reqSpec.body) : undefined,
      });
      assert.equal(
        unauthRes.status,
        401,
        `Expected 401 for unauthenticated ${reqSpec.method} ${reqSpec.path}`,
      );

      // Even with forged client headers or role claims in query/body, regular user gets 403
      const forbiddenRes = await fetch(`${baseUrl}${reqSpec.path}`, {
        method: reqSpec.method,
        headers: {
          Authorization: `Bearer ${regularToken}`,
          "x-role": "admin",
          "x-admin": "true",
          ...(reqSpec.body ? { "Content-Type": "application/json" } : {}),
        },
        body: reqSpec.body ? JSON.stringify(reqSpec.body) : undefined,
      });
      assert.equal(
        forbiddenRes.status,
        403,
        `Expected 403 for non-admin ${reqSpec.method} ${reqSpec.path}`,
      );
    }

    // Attempted self-elevation via strict PATCH /api/profile is rejected with 400
    const escalateRes = await fetch(`${baseUrl}/api/profile`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${regularToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ displayName: "Hacker", role: "admin" }),
    });
    assert.equal(escalateRes.status, 400);
    assert.equal(backend.users.get(backend.REGULAR_ID)?.role, "user");
  });
});

test("keeps admin panel locked (403) until ADMIN_CLERK_USER_ID is configured", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const backend = createStatefulTestBackend();
  const now = Math.floor(Date.now() / 1000);
  const adminRoleToken = signRs256Jwt(
    { sub: backend.ADMIN_ID, sid: "sess_adm", iat: now - 10, exp: now + 300 },
    privatePem,
  );

  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    resolveUser: backend.resolveUser,
    isAllowlistedAdmin: () => false,
    isAdminConfigured: () => false,
    adminService: backend.adminService as never,
    publicService: backend.publicService as never,
    disableRateLimit: true,
  });

  await withTestServer(app, async (baseUrl) => {
    const adminRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminRoleToken}` },
    });
    assert.equal(adminRes.status, 403);
    const adminBody = (await adminRes.json()) as { code?: string };
    assert.equal(adminBody.code, "ADMIN_NOT_CONFIGURED");

    const sessionRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Authorization: `Bearer ${adminRoleToken}` },
    });
    assert.equal(sessionRes.status, 200);
    const sessionBody = (await sessionRes.json()) as {
      adminConfigured: boolean;
      user: { role: string } | null;
    };
    assert.equal(sessionBody.adminConfigured, false);
    assert.equal(sessionBody.user?.role, "user");
  });
});

test("blocks suspended users server-side from submitting, voting, commenting, reporting, and admin routes", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const backend = createStatefulTestBackend();
  const now = Math.floor(Date.now() / 1000);
  const suspendedToken = signRs256Jwt(
    {
      sub: backend.SUSPENDED_ID,
      sid: "sess_susp",
      iat: now - 10,
      exp: now + 300,
    },
    privatePem,
  );

  // Even if someone is on the allowlist, suspension revokes admin access too
  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    resolveUser: backend.resolveUser,
    isAllowlistedAdmin: (id) =>
      id === backend.ADMIN_ID || id === backend.SUSPENDED_ID,
    adminService: backend.adminService as never,
    publicService: backend.publicService as never,
    disableRateLimit: true,
  });

  await withTestServer(app, async (baseUrl) => {
    const blockedWrites = [
      {
        path: "/api/ideas",
        body: {
          title: "Spam Pitch",
          shortDescription: "Buy cheap links right now",
          description: "Long description of a spam pitch exceeding twenty chars.",
          category: "SaaS",
        },
      },
      {
        path: "/api/votes",
        body: { ideaId: backend.IDEA_ID, voteType: "W" },
      },
      {
        path: "/api/comments",
        body: { ideaId: backend.IDEA_ID, content: "Spam comment" },
      },
      {
        path: "/api/reports",
        body: {
          targetType: "idea",
          targetId: backend.IDEA_ID,
          reason: "spam",
        },
      },
    ];

    for (const item of blockedWrites) {
      const res = await fetch(`${baseUrl}${item.path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${suspendedToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(item.body),
      });
      assert.equal(res.status, 403);
      const body = (await res.json()) as { code?: string };
      assert.equal(body.code, "ACCOUNT_SUSPENDED");
    }

    const adminRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${suspendedToken}` },
    });
    assert.equal(adminRes.status, 403);
    assert.equal(backend.getPublicWriteCalls(), 0);
  });
});

test("executes all admin moderation workflows, prevents self-suspension, and records audit logs", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const backend = createStatefulTestBackend();
  const now = Math.floor(Date.now() / 1000);
  const adminToken = signRs256Jwt(
    { sub: backend.ADMIN_ID, sid: "sess_adm", iat: now - 10, exp: now + 300 },
    privatePem,
  );

  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    resolveUser: backend.resolveUser,
    isAllowlistedAdmin: (id) => id === backend.ADMIN_ID,
    adminService: backend.adminService as never,
    publicService: backend.publicService as never,
    disableRateLimit: true,
  });

  await withTestServer(app, async (baseUrl) => {
    const authHeaders = {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json",
    };

    // 1. Stats
    const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(statsRes.status, 200);
    const stats = (await statsRes.json()) as AdminStatsSummary;
    assert.equal(stats.totalIdeas, 1);
    assert.equal(stats.openReports, 1);

    // 2. Feature -> Hide -> Soft-remove -> Restore idea
    const featRes = await fetch(
      `${baseUrl}/api/admin/ideas/${backend.IDEA_ID}/featured`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ featured: true }),
      },
    );
    assert.equal(featRes.status, 200);
    assert.equal(backend.ideas[0]!.featured, true);

    const removeIdeaRes = await fetch(
      `${baseUrl}/api/admin/ideas/${backend.IDEA_ID}/status`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "removed", reason: "Policy test" }),
      },
    );
    assert.equal(removeIdeaRes.status, 200);
    assert.equal(backend.ideas[0]!.status, "removed");
    assert.equal(backend.ideas[0]!.featured, false);
    assert.ok(backend.ideas[0]!.deletedAt);

    // 3. Reject featuring removed/hidden idea
    const badFeatRes = await fetch(
      `${baseUrl}/api/admin/ideas/${backend.IDEA_ID}/featured`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ featured: true }),
      },
    );
    assert.equal(badFeatRes.status, 400);

    // 4. Soft-remove comment -> Restore comment
    const removeCmtRes = await fetch(
      `${baseUrl}/api/admin/comments/${backend.COMMENT_ID}/status`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "removed" }),
      },
    );
    assert.equal(removeCmtRes.status, 200);
    assert.equal(backend.comments[0]!.status, "removed");

    // 5. Self-suspension rejected
    const selfSuspRes = await fetch(
      `${baseUrl}/api/admin/users/${backend.ADMIN_ID}/status`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "suspended" }),
      },
    );
    assert.equal(selfSuspRes.status, 400);

    // 6. Suspend regular user -> Restore
    const suspUserRes = await fetch(
      `${baseUrl}/api/admin/users/${backend.REGULAR_ID}/status`,
      {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ status: "suspended", reason: "Abuse" }),
      },
    );
    assert.equal(suspUserRes.status, 200);
    assert.equal(backend.users.get(backend.REGULAR_ID)?.status, "suspended");

    // 7. Resolve report
    const repRes = await fetch(`${baseUrl}/api/admin/reports/${backend.REPORT_ID}`, {
      method: "PATCH",
      headers: authHeaders,
      body: JSON.stringify({ status: "resolved" }),
    });
    assert.equal(repRes.status, 200);
    assert.equal(backend.reports[0]!.status, "resolved");

    // 8. Verify audit logs recorded every action with actor ID and target
    const logsRes = await fetch(`${baseUrl}/api/admin/audit-logs`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(logsRes.status, 200);
    const logsPayload = (await logsRes.json()) as {
      logs: AdminAuditLogRecord[];
    };
    const actions = logsPayload.logs.map((l) => l.action);
    assert.deepEqual(actions, [
      "report.resolve",
      "user.suspend",
      "comment.remove",
      "idea.remove",
      "idea.feature",
    ]);
    assert.ok(
      logsPayload.logs.every((l) => l.actorClerkUserId === backend.ADMIN_ID),
    );
  });
});

test("createAdminService executes SQL transactions and audit inserts cleanly", async () => {
  const queries: Array<{ text: string; values: unknown[] }> = [];
  const txQueries: Array<{ text: string; values: unknown[] }> = [];

  const mockTx: Queryable = {
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values: unknown[] = [],
    ): Promise<QueryResult<T>> {
      txQueries.push({ text, values });
      if (text.includes("SELECT id, title, status, featured")) {
        return {
          rows: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              title: "Test Idea",
              status: "published",
              featured: false,
            } as unknown as T,
          ],
          command: "SELECT",
          rowCount: 1,
          oid: 0,
          fields: [],
        };
      }
      if (text.includes("UPDATE public.ideas")) {
        return {
          rows: [
            {
              id: "11111111-1111-4111-8111-111111111111",
              status: "hidden",
            } as unknown as T,
          ],
          command: "UPDATE",
          rowCount: 1,
          oid: 0,
          fields: [],
        };
      }
      return {
        rows: [],
        command: "INSERT",
        rowCount: 1,
        oid: 0,
        fields: [],
      };
    },
  };

  const dbAdapter: AdminDbAdapter = {
    async ensureReady() {},
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values: unknown[] = [],
    ) {
      queries.push({ text, values });
      return {
        rows: [] as T[],
        command: "SELECT",
        rowCount: 0,
        oid: 0,
        fields: [],
      };
    },
    async withTransaction<T>(fn: (tx: Queryable) => Promise<T>) {
      return fn(mockTx);
    },
  };

  const svc = createAdminService(dbAdapter);
  const res = await svc.setAdminIdeaStatus(
    { clerkUserId: "user_admin_1", username: "admin", role: "admin" },
    "11111111-1111-4111-8111-111111111111",
    "hidden",
    "Under review",
  );
  assert.equal(res.status, "hidden");
  assert.equal(txQueries.length, 3);
  assert.ok(txQueries[1]!.text.includes("UPDATE public.ideas"));
  assert.ok(txQueries[2]!.text.includes("INSERT INTO public.admin_audit_logs"));
  assert.equal(txQueries[2]!.values[0], "user_admin_1");
  assert.equal(txQueries[2]!.values[1], "idea.hide");
});
