import crypto from "crypto";
import { NextRequest } from "next/server";
import type { UserAccount } from "@/lib/data/mock-db";

const SESSION_SECRET =
  process.env.AUTH_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "dammerz_dev_local_hmac_secret_2026";

let warnedMissingAuthSecret = false;
function assertAuthSecretConfigured() {
  if (
    !warnedMissingAuthSecret &&
    process.env.NODE_ENV === "production" &&
    !process.env.AUTH_SECRET &&
    !process.env.NEXTAUTH_SECRET
  ) {
    warnedMissingAuthSecret = true;
    console.error("[SECURITY WARNING] AUTH_SECRET is not set in production environment.");
  }
}

export const SESSION_COOKIE_NAME = "dammerz_session";

function signWithDomain(domain: string, dataB64: string): string {
  assertAuthSecretConfigured();
  return crypto.createHmac("sha256", SESSION_SECRET).update(`${domain}:${dataB64}`).digest("base64url");
}

function verifyDomainSig(domain: string, token: string | undefined): string | null {
  if (!token || !token.includes(".")) return null;
  const [dataB64, sig] = token.split(".");
  if (!dataB64 || !sig) return null;
  const expectedSig = signWithDomain(domain, dataB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  return dataB64;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  if (!stored || stored === "__HASHED__") return false;
  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(plain, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  const a = Buffer.from(plain);
  const b = Buffer.from(stored);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export interface SessionPayload {
  id: number;
  name: string;
  username: string;
  role: UserAccount["role"];
  assignedSite: string;
  workspaceId?: string;
  authMethod?: "password" | "google" | "payu";
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const dataB64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  // Keep backward compat: verify accepts either domain-prefixed or legacy HMAC for active sessions
  const sig = signWithDomain("session", dataB64);
  return `${dataB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const dataB64 = verifyDomainSig("session", token);
  let validB64 = dataB64;
  if (!validB64) {
    // Legacy compatibility during rollout
    const [rawB64, sig] = token.split(".");
    if (!rawB64 || !sig) return null;
    const legacySig = crypto.createHmac("sha256", SESSION_SECRET).update(rawB64).digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(legacySig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    validB64 = rawB64;
  }
  try {
    const parsed = JSON.parse(Buffer.from(validB64, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getSessionFromRequest(req: NextRequest): SessionPayload | null {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export interface GoogleSignupPayload {
  email: string;
  name: string;
  exp: number;
}

export function signGoogleSignupToken(payload: Omit<GoogleSignupPayload, "exp">): string {
  const full: GoogleSignupPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 15, // 15 minutes
  };
  const dataB64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = signWithDomain("g_signup", dataB64);
  return `${dataB64}.${sig}`;
}

export function verifyGoogleSignupToken(token: string | undefined): GoogleSignupPayload | null {
  const dataB64 = verifyDomainSig("g_signup", token);
  if (!dataB64) return null;
  try {
    const parsed = JSON.parse(Buffer.from(dataB64, "base64url").toString("utf8")) as GoogleSignupPayload;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface OAuthStatePayload {
  mode?: string;
  next?: string;
  nonce: string;
  exp: number;
}

export function signOAuthState(payload: { mode?: string; next?: string }): string {
  const full: OAuthStatePayload = {
    mode: payload.mode,
    next: payload.next,
    nonce: crypto.randomBytes(8).toString("hex"),
    exp: Date.now() + 1000 * 60 * 10, // 10 minutes
  };
  const dataB64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = signWithDomain("oauth_state", dataB64);
  return `${dataB64}.${sig}`;
}

export function verifyOAuthState(token: string | undefined): OAuthStatePayload | null {
  const dataB64 = verifyDomainSig("oauth_state", token);
  if (!dataB64) return null;
  try {
    const parsed = JSON.parse(Buffer.from(dataB64, "base64url").toString("utf8")) as OAuthStatePayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export const CHECKOUT_RESUME_COOKIE_NAME = "dammerz_checkout_resume";

export interface CheckoutResumePayload {
  workspaceId: string;
  email: string;
  lastTxnId?: string;
  exp: number;
}

export function signCheckoutResumeToken(
  payload: Omit<CheckoutResumePayload, "exp">
): string {
  const full: CheckoutResumePayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 2, // 2 hours
  };
  const dataB64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = signWithDomain("checkout_resume", dataB64);
  return `${dataB64}.${sig}`;
}

export function verifyCheckoutResumeToken(
  token: string | undefined
): CheckoutResumePayload | null {
  const dataB64 = verifyDomainSig("checkout_resume", token);
  if (!dataB64) return null;
  try {
    const parsed = JSON.parse(
      Buffer.from(dataB64, "base64url").toString("utf8")
    ) as CheckoutResumePayload;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.workspaceId) return null;
    return parsed;
  } catch {
    return null;
  }
}
