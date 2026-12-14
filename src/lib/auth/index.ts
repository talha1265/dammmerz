import crypto from "crypto";
import type { UserAccount } from "@/lib/data/mock-db";

const SESSION_SECRET =
  process.env.AUTH_SECRET ||
  process.env.PAYU_MERCHANT_SALT ||
  "dammerz_crm_default_hmac_secret_key_2026";

export const SESSION_COOKIE_NAME = "dammerz_session";

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  if (!stored) return false;
  if (stored.startsWith("scrypt$")) {
    const parts = stored.split("$");
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    const derived = crypto.scryptSync(plain, salt, 64);
    const expected = Buffer.from(hexHash, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return plain === stored;
}

export interface SessionPayload {
  id: number;
  name: string;
  username: string;
  role: UserAccount["role"];
  assignedSite: string;
  workspaceId?: string;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const dataB64 = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(dataB64).digest("base64url");
  return `${dataB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [dataB64, sig] = token.split(".");
  if (!dataB64 || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(dataB64).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(dataB64, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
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
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(`g_signup:${dataB64}`).digest("base64url");
  return `${dataB64}.${sig}`;
}

export function verifyGoogleSignupToken(token: string | undefined): GoogleSignupPayload | null {
  if (!token || !token.includes(".")) return null;
  const [dataB64, sig] = token.split(".");
  if (!dataB64 || !sig) return null;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(`g_signup:${dataB64}`).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(dataB64, "base64url").toString("utf8")) as GoogleSignupPayload;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.email) return null;
    return parsed;
  } catch {
    return null;
  }
}
