import { headers } from "next/headers";

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

// In-memory rate limiting store (isolated per process, resets on restart)
const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale records periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (record.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}, 60_000);

export async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-for");
    if (forwarded) {
      const parts = forwarded.split(",");
      return parts[0].trim();
    }
    const realIp = h.get("x-real-ip");
    if (realIp) return realIp.trim();
  } catch {
    // If called outside request context
  }
  return "127.0.0.1";
}

/**
 * Check if the request is allowed under the rate limit.
 * Returns true if allowed, false if limit exceeded.
 */
export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number,
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || record.resetAt <= now) {
    return { allowed: true, remaining: maxAttempts, retryAfterSec: 0 };
  }

  if (record.count >= maxAttempts) {
    const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
    return { allowed: false, remaining: 0, retryAfterSec };
  }

  return {
    allowed: true,
    remaining: maxAttempts - record.count,
    retryAfterSec: 0,
  };
}

/**
 * Increment the attempt counter for a rate limited key.
 */
export function incrementRateLimit(key: string, windowMs: number): void {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || record.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    record.count += 1;
  }
}

/**
 * Reset rate limit counter (e.g. on successful login)
 */
export function clearRateLimit(key: string): void {
  rateLimitStore.delete(key);
}

/**
 * Validates and sanitizes a URL path to prevent Open Redirect attacks.
 * Allows only absolute local paths (e.g. /teacher, /student?q=1) and strictly rejects:
 * - protocol-relative URLs (//evil.com)
 * - backslash bypasses (/\evil.com, /\\evil.com)
 * - external protocols (https://, javascript:, data:)
 */
export function sanitizeRedirect(url: unknown, fallback: string = "/"): string {
  if (!url || typeof url !== "string") return fallback;
  const trimmed = url.trim();

  // Must begin with single forward slash
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  // Reject backslashes or CRLF anywhere in the path
  if (/[\r\n\\]/.test(trimmed)) {
    return fallback;
  }

  // Prevent javascript: or other pseudo-protocols
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.protocol !== "http:" || parsed.host !== "localhost") {
      return fallback;
    }
    return parsed.pathname + parsed.search + parsed.hash;
  } catch {
    return fallback;
  }
}

/**
 * Ensures that arbitrary user-provided URLs (for links, images, files, videos)
 * are safe and cannot execute malicious code (e.g. javascript: schemes).
 */
export function isSafeUrl(url: unknown): boolean {
  if (!url || typeof url !== "string") return false;
  const trimmed = url.trim();

  // Allow relative local paths
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return !/[\r\n\\]/.test(trimmed);
  }

  // Allow only http and https protocols
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Sanitize plain string input to prevent control characters and size bloating.
 */
export function sanitizeInput(value: unknown, maxLength: number = 2000): string {
  if (typeof value !== "string") return "";
  return value
    .slice(0, maxLength)
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F]/g, "")
    .trim();
}
