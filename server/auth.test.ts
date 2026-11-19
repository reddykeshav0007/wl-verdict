import assert from "node:assert/strict";
import { createSign, generateKeyPairSync } from "node:crypto";
import type { AddressInfo } from "node:net";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { createApiApp } from "./app.ts";

function signRs256Jwt(
  payload: Record<string, unknown>,
  privateKey: string,
  kid = "test-clerk-kid",
  cat: string | undefined = "cl_B7d4PD111AAA",
): string {
  const encode = (obj: unknown) =>
    Buffer.from(JSON.stringify(obj)).toString("base64url");
  const header = encode({
    alg: "RS256",
    typ: "JWT",
    kid,
    ...(cat ? { cat } : {}),
  });
  const body = encode(payload);
  const signingInput = `${header}.${body}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(privateKey).toString("base64url");
  return `${signingInput}.${signature}`;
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

test("rejects unauthenticated requests before touching Neon database", async () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  let dbCalls = 0;

  const app = createApiApp({
    clerkConfig: {
      jwtKey: publicKey.export({ type: "spki", format: "pem" }).toString(),
    },
    isDbConfigured: () => true,
    checkDb: async () => {
      dbCalls += 1;
      return true;
    },
  });

  await withTestServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/protected/me`);
    assert.equal(res.status, 401);
    assert.equal(dbCalls, 0);
  });
});

test("rejects forged or expired Clerk JWTs before touching Neon database", async () => {
  const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const { privateKey: wrongPrivateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  let dbCalls = 0;

  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const wrongPrivatePem = wrongPrivateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const now = Math.floor(Date.now() / 1000);
  const forgedToken = signRs256Jwt(
    {
      sub: "user_forged_123",
      sid: "sess_forged_123",
      iat: now - 10,
      exp: now + 300,
    },
    wrongPrivatePem,
  );

  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => {
      dbCalls += 1;
      return true;
    },
  });

  await withTestServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/protected/me`, {
      headers: { Authorization: `Bearer ${forgedToken}` },
    });
    assert.equal(res.status, 401);
    assert.equal(dbCalls, 0);

    const expiredPair = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const expiredApp = createApiApp({
      clerkConfig: {
        jwtKey: expiredPair.publicKey
          .export({ type: "spki", format: "pem" })
          .toString(),
      },
      isDbConfigured: () => true,
      checkDb: async () => {
        dbCalls += 1;
        return true;
      },
    });
    const expiredToken = signRs256Jwt(
      {
        sub: "user_expired_123",
        sid: "sess_expired_123",
        iat: now - 600,
        exp: now - 60,
      },
      expiredPair.privateKey
        .export({ type: "pkcs8", format: "pem" })
        .toString(),
    );

    await withTestServer(expiredApp, async (expiredBaseUrl) => {
      const expRes = await fetch(`${expiredBaseUrl}/api/protected/me`, {
        headers: { Authorization: `Bearer ${expiredToken}` },
      });
      assert.equal(expRes.status, 401);
      assert.equal(dbCalls, 0);
    });
  });
});

test("verifies valid Clerk JWT via @clerk/backend and passes clerkUserId to Neon lookup", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
  });
  const publicPem = publicKey.export({ type: "spki", format: "pem" }).toString();
  const privatePem = privateKey
    .export({ type: "pkcs8", format: "pem" })
    .toString();

  const now = Math.floor(Date.now() / 1000);
  const validToken = signRs256Jwt(
    {
      sub: "user_2abcClerkRealId",
      sid: "sess_2xyzClerkSession",
      iat: now - 10,
      exp: now + 300,
    },
    privatePem,
  );

  let lookedUpUserId: string | null = null;
  const app = createApiApp({
    clerkConfig: { jwtKey: publicPem },
    isDbConfigured: () => true,
    checkDb: async () => true,
    lookupIdentity: async (clerkUserId) => {
      lookedUpUserId = clerkUserId;
      return {
        table: "profiles",
        matched: true,
        record: { username: "founder" },
      };
    },
  });

  await withTestServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/protected/me`, {
      headers: { Authorization: `Bearer ${validToken}` },
    });
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      authenticated: boolean;
      clerkUserId: string;
      sessionId: string;
      databaseConnected: boolean;
      identity: { table: string; matched: boolean };
    };
    assert.equal(body.authenticated, true);
    assert.equal(body.clerkUserId, "user_2abcClerkRealId");
    assert.equal(body.sessionId, "sess_2xyzClerkSession");
    assert.equal(body.databaseConnected, true);
    assert.equal(body.identity.matched, true);
    assert.equal(lookedUpUserId, "user_2abcClerkRealId");
  });
});

test("fails closed with 503 and exact missing env var names when CLERK_SECRET_KEY is unset", async () => {
  const prevSecret = process.env.CLERK_SECRET_KEY;
  const prevJwt = process.env.CLERK_JWT_KEY;
  delete process.env.CLERK_SECRET_KEY;
  delete process.env.CLERK_JWT_KEY;

  try {
    const app = createApiApp();
    await withTestServer(app, async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/protected/me`);
      assert.equal(res.status, 503);
      const body = (await res.json()) as { missingEnv: string[] };
      assert.deepEqual(body.missingEnv, ["CLERK_SECRET_KEY"]);
    });
  } finally {
    if (prevSecret !== undefined) process.env.CLERK_SECRET_KEY = prevSecret;
    if (prevJwt !== undefined) process.env.CLERK_JWT_KEY = prevJwt;
  }
});

test("never exposes CLERK_SECRET_KEY or DATABASE_URL in frontend src/ code", () => {
  const srcDir = path.resolve(process.cwd(), "src");
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === "convex") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) files.push(full);
    }
  };
  walk(srcDir);

  for (const file of files) {
    const contents = fs.readFileSync(file, "utf8");
    assert.equal(
      /CLERK_SECRET_KEY|VITE_CLERK_SECRET_KEY|DATABASE_URL|VITE_DATABASE_URL|NEON_DATABASE_URL/.test(
        contents,
      ),
      false,
      `Forbidden secret or database URL reference found in frontend file: ${file}`,
    );
  }
});
