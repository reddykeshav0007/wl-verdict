import assert from "node:assert/strict";
import { createSign, generateKeyPairSync } from "node:crypto";
import fs from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import test from "node:test";
import type { QueryResult, QueryResultRow } from "pg";
import vercelHandler from "../api/index.ts";
import type { AdminDbAdapter, Queryable } from "./adminService.ts";
import { createApiApp } from "./app.ts";
import { createPublicService } from "./publicService.ts";
import type { DbUserRow } from "./schema.ts";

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

test("POST /api/ideas persists new idea in Postgres, generates valid slug, and GET /api/ideas/:slug serves it", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const ACTIVE_USER = "user_founder_active";
  const SUSPENDED_USER = "user_founder_suspended";
  const nowSec = Math.floor(Date.now() / 1000);
  const activeToken = signRs256Jwt(
    { sub: ACTIVE_USER, sid: "sess_1", iat: nowSec - 10, exp: nowSec + 300 },
    privatePem,
  );
  const suspendedToken = signRs256Jwt(
    { sub: SUSPENDED_USER, sid: "sess_2", iat: nowSec - 10, exp: nowSec + 300 },
    privatePem,
  );

  const storedIdeas: Array<{
    id: string;
    created_at: string;
    clerk_user_id: string;
    title: string;
    slug: string;
    short_description: string;
    description: string;
    category: string;
    website_url: string | null;
    status: "published" | "hidden" | "removed";
    featured: boolean;
    w_votes: number;
    l_votes: number;
    comment_count: number;
  }> = [];

  const users = new Map<string, DbUserRow>([
    [
      ACTIVE_USER,
      makeUserRow({
        clerk_user_id: ACTIVE_USER,
        username: "founder_one",
        display_name: "Founder One",
        status: "active",
      }),
    ],
    [
      SUSPENDED_USER,
      makeUserRow({
        clerk_user_id: SUSPENDED_USER,
        username: "founder_suspended",
        display_name: "Suspended Founder",
        status: "suspended",
        suspended_reason: "Policy hold",
      }),
    ],
  ]);

  const dbAdapter: AdminDbAdapter = {
    async ensureReady() {},
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values: unknown[] = [],
    ): Promise<QueryResult<T>> {
      if (text.includes("INSERT INTO public.ideas")) {
        const [
          clerkUserId,
          title,
          slug,
          shortDescription,
          description,
          category,
          websiteUrl,
        ] = values as [
          string,
          string,
          string,
          string,
          string,
          string,
          string | null,
        ];
        const row = {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          created_at: new Date().toISOString(),
          clerk_user_id: clerkUserId,
          title,
          slug,
          short_description: shortDescription,
          description,
          category,
          website_url: websiteUrl,
          status: "published" as const,
          featured: false,
          w_votes: 0,
          l_votes: 0,
          comment_count: 0,
        };
        storedIdeas.push(row);
        return {
          rows: [{ id: row.id, slug: row.slug } as unknown as T],
          command: "INSERT",
          rowCount: 1,
          oid: 0,
          fields: [],
        };
      }

      if (text.includes("WHERE i.slug = $1")) {
        const slug = values[0] as string;
        const found = storedIdeas.find((i) => i.slug === slug);
        if (!found) {
          return { rows: [] as T[], command: "SELECT", rowCount: 0, oid: 0, fields: [] };
        }
        const author = users.get(found.clerk_user_id)!;
        return {
          rows: [
            {
              ...found,
              username: author.username,
              display_name: author.display_name,
              avatar_url: author.avatar_url,
              bio: author.bio,
            } as unknown as T,
          ],
          command: "SELECT",
          rowCount: 1,
          oid: 0,
          fields: [],
        };
      }

      if (text.includes("COUNT(*)::text AS cnt") && text.includes("public.ideas")) {
        return {
          rows: [{ cnt: String(storedIdeas.length) } as unknown as T],
          command: "SELECT",
          rowCount: 1,
          oid: 0,
          fields: [],
        };
      }

      return {
        rows: [] as T[],
        command: "SELECT",
        rowCount: 0,
        oid: 0,
        fields: [],
      };
    },
    async withTransaction<T>(fn: (tx: Queryable) => Promise<T>) {
      return fn(this);
    },
  };

  const publicService = createPublicService(dbAdapter);
  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    resolveUser: async (id) => users.get(id)!,
    publicService,
    disableRateLimit: true,
  });

  await withTestServer(app, async (baseUrl) => {
    const validPayload = {
      title: "Zero-Latency Invoice Clearing",
      shortDescription: "Instant T+0 settlement for independent B2B suppliers.",
      description:
        "Small B2B vendors wait 45-90 days for enterprise invoices. Instant clearing underwrites receivables against verified ERP purchase orders.",
      category: "Fintech",
      websiteUrl: "https://example.com/clearing",
    };

    // 1. Unauthenticated caller receives 401
    const unauthRes = await fetch(`${baseUrl}/api/ideas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload),
    });
    assert.equal(unauthRes.status, 401);

    // 2. Suspended account receives 403 ACCOUNT_SUSPENDED
    const suspendedRes = await fetch(`${baseUrl}/api/ideas`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${suspendedToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(suspendedRes.status, 403);
    assert.equal(storedIdeas.length, 0);

    // 3. Invalid validation returns 400 with meaningful error
    const invalidRes = await fetch(`${baseUrl}/api/ideas`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${activeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...validPayload,
        websiteUrl: "not-a-valid-url",
      }),
    });
    assert.equal(invalidRes.status, 400);
    const invalidJson = (await invalidRes.json()) as { error?: string };
    assert.match(invalidJson.error ?? "", /http:\/\/ or https:\/\//i);
    assert.equal(storedIdeas.length, 0);

    // 4. Valid authenticated submission returns 201 with id & slug, saved in DB
    const createRes = await fetch(`${baseUrl}/api/ideas`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${activeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as { id: string; slug: string };
    assert.equal(created.id, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    assert.match(created.slug, /^zero-latency-invoice-clearing-[a-f0-9]{6}$/);
    assert.equal(storedIdeas.length, 1);

    // 5. Public detail page endpoint resolves newly submitted slug
    const detailRes = await fetch(
      `${baseUrl}/api/ideas/${encodeURIComponent(created.slug)}`,
    );
    assert.equal(detailRes.status, 200);
    const detail = (await detailRes.json()) as {
      idea: { id?: string; _id: string; slug: string; title: string };
    };
    assert.equal(detail.idea._id, created.id);
    assert.equal(detail.idea.slug, created.slug);
    assert.equal(detail.idea.title, validPayload.title);

    // 6. Unknown /api route returns JSON 404 (not HTML)
    const unknownApiRes = await fetch(`${baseUrl}/api/nonexistent-route`);
    assert.equal(unknownApiRes.status, 404);
    const unknownJson = (await unknownApiRes.json()) as { error?: string };
    assert.equal(unknownJson.error, "API endpoint not found.");
  });
});

test("Vercel serverless entrypoint, compiled dist-server, and vercel.json resolve cleanly in production ESM", async () => {
  assert.equal(typeof vercelHandler, "function");

  const apiEntrySource = fs.readFileSync(
    path.resolve(process.cwd(), "api/index.ts"),
    "utf8",
  );
  assert.match(apiEntrySource, /\.\.\/dist-server\/server\/app\.js/);
  assert.doesNotMatch(apiEntrySource, /server\/app\.ts/);

  const compiledAppPath = path.resolve(
    process.cwd(),
    "dist-server/server/app.js",
  );
  assert.ok(
    fs.existsSync(compiledAppPath),
    "Expected compiled server entry point dist-server/server/app.js to exist",
  );

  for (const rel of [
    "dist-server/server/adminAuth.js",
    "dist-server/server/adminService.js",
    "dist-server/server/auth.js",
    "dist-server/server/db.js",
    "dist-server/server/errors.js",
    "dist-server/server/publicService.js",
    "dist-server/server/rateLimit.js",
    "dist-server/server/schema.js",
    "dist-server/src/lib/categories.js",
  ]) {
    const full = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(full), `Missing compiled runtime file: ${rel}`);
    const content = fs.readFileSync(full, "utf8");
    assert.doesNotMatch(
      content,
      /from\s+["'][^"']+\.ts["']/,
      `Compiled JS file ${rel} must not contain .ts import specifiers`,
    );
  }

  const vercelJsonPath = path.resolve(process.cwd(), "vercel.json");
  const config = JSON.parse(fs.readFileSync(vercelJsonPath, "utf8")) as {
    buildCommand?: string;
    outputDirectory?: string;
    functions?: Record<string, { includeFiles?: string }>;
    rewrites?: Array<{ source: string; destination: string }>;
  };

  assert.equal(config.buildCommand, "npm run build");
  assert.equal(config.outputDirectory, "dist");
  assert.equal(
    config.functions?.["api/index.ts"]?.includeFiles,
    "dist-server/**",
  );
  assert.ok(Array.isArray(config.rewrites));
  assert.deepEqual(config.rewrites, [
    { source: "/api", destination: "/api/index.ts" },
    { source: "/api/(.*)", destination: "/api/index.ts" },
    { source: "/((?!api$|api/|assets/).*)", destination: "/index.html" },
  ]);

  // Verify the compiled JavaScript server module itself boots and serves API routes
  const compiledModule = (await import(
    "../dist-server/server/app.js"
  )) as { createApiApp: typeof createApiApp };
  assert.equal(typeof compiledModule.createApiApp, "function");

  const compiledApp = compiledModule.createApiApp({
    isDbConfigured: () => false,
    disableRateLimit: true,
  });
  await withTestServer(compiledApp, async (baseUrl) => {
    const statsRes = await fetch(`${baseUrl}/api/stats`);
    assert.equal(statsRes.status, 200);
    assert.deepEqual(await statsRes.json(), {
      ideas: 0,
      votes: 0,
      comments: 0,
    });

    const ideasRes = await fetch(`${baseUrl}/api/ideas`);
    assert.equal(ideasRes.status, 200);
    assert.deepEqual(await ideasRes.json(), []);
  });
});

