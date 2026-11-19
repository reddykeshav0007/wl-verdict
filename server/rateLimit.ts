import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "./auth.ts";

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
}

export function createRateLimiter({
  windowMs,
  max,
  keyPrefix,
}: RateLimiterOptions) {
  const buckets = new Map<string, Bucket>();
  let lastCleanup = Date.now();

  return function rateLimitMiddleware(
    req: AuthenticatedRequest & Request,
    res: Response,
    next: NextFunction,
  ): void {
    const now = Date.now();
    if (now - lastCleanup > windowMs) {
      for (const [k, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(k);
      }
      lastCleanup = now;
    }

    const identity = req.clerkAuth?.clerkUserId ?? req.ip ?? "anonymous";
    const key = `${keyPrefix}:${identity}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= max) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.resetAt - now) / 1000),
      );
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(429).json({
        error: "Too many requests. Please slow down and try again shortly.",
      });
      return;
    }

    existing.count += 1;
    next();
  };
}
