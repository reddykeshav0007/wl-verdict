import { verifyToken } from "@clerk/backend";
import type { NextFunction, Request, Response } from "express";

export interface VerifiedClerkAuth {
  clerkUserId: string;
  sessionId: string | null;
  claims: Record<string, unknown>;
}

export interface ClerkVerificationConfig {
  secretKey?: string;
  jwtKey?: string;
  issuer?: string | string[];
  authorizedParties?: string[];
}

export interface AuthenticatedRequest extends Request {
  clerkAuth?: VerifiedClerkAuth;
}

export class ServerConfigError extends Error {
  readonly missingEnv: string[];
  constructor(message: string, missingEnv: string[]) {
    super(message);
    this.name = "ServerConfigError";
    this.missingEnv = missingEnv;
  }
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export function extractBearerToken(authHeader?: string): string | null {
  if (!authHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  const token = match?.[1]?.trim();
  return token && token.length > 0 ? token : null;
}

export async function verifyClerkBearerToken(
  authHeader: string | undefined,
  config?: ClerkVerificationConfig,
): Promise<VerifiedClerkAuth> {
  const secretKey =
    config?.secretKey ?? process.env.CLERK_SECRET_KEY?.trim() ?? undefined;
  const jwtKey =
    config?.jwtKey ?? process.env.CLERK_JWT_KEY?.trim() ?? undefined;

  if (!secretKey && !jwtKey) {
    throw new ServerConfigError(
      "Clerk server JWT verification is not configured. Set CLERK_SECRET_KEY (or CLERK_JWT_KEY) in the server environment.",
      ["CLERK_SECRET_KEY"],
    );
  }

  const token = extractBearerToken(authHeader);
  if (!token) {
    throw new AuthError("Missing Authorization Bearer token.");
  }

  try {
    const payload = await verifyToken(token, {
      secretKey,
      jwtKey,
      issuer: config?.issuer,
      authorizedParties: config?.authorizedParties,
    });

    if (!payload || typeof payload.sub !== "string" || !payload.sub) {
      throw new AuthError("Clerk token is missing a valid subject claim.");
    }

    return {
      clerkUserId: payload.sub,
      sessionId: typeof payload.sid === "string" ? payload.sid : null,
      claims: payload as Record<string, unknown>,
    };
  } catch (err) {
    if (err instanceof AuthError || err instanceof ServerConfigError) {
      throw err;
    }
    throw new AuthError("Invalid or expired Clerk session token.");
  }
}

export function createRequireClerkAuth(config?: ClerkVerificationConfig) {
  return async function requireClerkAuth(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const verified = await verifyClerkBearerToken(
        req.headers.authorization,
        config,
      );
      req.clerkAuth = verified;
      next();
    } catch (err) {
      if (err instanceof ServerConfigError) {
        res.status(503).json({
          error: err.message,
          missingEnv: err.missingEnv,
        });
        return;
      }
      res.status(401).json({
        error:
          err instanceof Error
            ? err.message
            : "Unauthorized: valid Clerk JWT required.",
      });
    }
  };
}

export function createOptionalClerkAuth(config?: ClerkVerificationConfig) {
  return async function optionalClerkAuth(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction,
  ): Promise<void> {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next();
      return;
    }

    try {
      const verified = await verifyClerkBearerToken(
        req.headers.authorization,
        config,
      );
      req.clerkAuth = verified;
    } catch {
      // Public route treats invalid/stale optional tokens as anonymous viewer.
    }
    next();
  };
}

