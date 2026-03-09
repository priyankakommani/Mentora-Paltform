import { Request, Response, NextFunction } from "express";
import { fail } from "../types";

interface RateLimitOptions {
  windowMs: number; // time window in ms
  max: number;      // max requests per window
  keyFn?: (req: Request) => string;
}

interface WindowEntry {
  count: number;
  resetAt: number;
}

// In-memory rate limiter (per process). Suitable for single-instance deployments.
// For multi-instance production use, replace the store with Redis.
export function rateLimiter(opts: RateLimitOptions) {
  const store = new Map<string, WindowEntry>();

  // Periodic cleanup to avoid memory leaks
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (now > entry.resetAt) store.delete(key);
    }
  }, opts.windowMs);

  return (req: Request, res: Response, next: NextFunction): void => {
    const key =
      opts.keyFn?.(req) ??
      ((req.headers["x-forwarded-for"] as string) ??
        (req.headers["x-real-ip"] as string) ??
        req.ip ??
        "unknown");

    const now = Date.now();
    const entry = store.get(key);

    if (!entry || now > entry.resetAt) {
      store.set(key, { count: 1, resetAt: now + opts.windowMs });
      next();
      return;
    }

    if (entry.count >= opts.max) {
      const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
      res.setHeader("Retry-After", String(retryAfter));
      res.setHeader("X-RateLimit-Limit", String(opts.max));
      res.setHeader("X-RateLimit-Remaining", "0");
      res.status(429).json(fail(`Rate limit exceeded. Try again in ${retryAfter}s.`));
      return;
    }

    entry.count += 1;
    res.setHeader("X-RateLimit-Limit", String(opts.max));
    res.setHeader("X-RateLimit-Remaining", String(opts.max - entry.count));
    next();
  };
}
