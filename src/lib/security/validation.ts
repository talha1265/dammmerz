import type { NextRequest } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const WORKSPACE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

export function isValidEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return clean.length >= 5 && clean.length <= 160 && EMAIL_RE.test(clean);
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidGstin(gstin: string): boolean {
  const clean = gstin.trim().toUpperCase();
  return clean.length === 15 && GSTIN_RE.test(clean);
}

export function isValidWorkspaceId(id: string): boolean {
  return WORKSPACE_ID_RE.test(id.trim());
}

export function validatePasswordStrength(
  password: string,
  minLength = 6
): { ok: true } | { ok: false; error: string } {
  if (!password || typeof password !== "string") {
    return { ok: false, error: "Password is required." };
  }
  if (password.length < minLength) {
    return {
      ok: false,
      error: `Password must be at least ${minLength} characters long.`,
    };
  }
  if (password.length > 128) {
    return { ok: false, error: "Password is too long (max 128 characters)." };
  }
  return { ok: true };
}

export function sanitizeText(value: unknown, maxLength = 200): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLength);
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "local";
}

/**
 * Lightweight same-origin guard against cross-site form/fetch posts.
 * Allows requests with no Origin header (server-to-server, webhooks, curl).
 */
export function isSafeSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host;
    return originUrl.host.toLowerCase() === reqHost.toLowerCase();
  } catch {
    return false;
  }
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const MAX_BUCKETS = 2000;

export function checkRateLimit(
  key: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  if (rateBuckets.size > MAX_BUCKETS) {
    for (const [k, b] of rateBuckets.entries()) {
      if (b.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, maxAttempts - 1), retryAfterSec: 0 };
  }
  if (existing.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSec: 0,
  };
}

export function resetRateLimit(key: string): void {
  rateBuckets.delete(key);
}
