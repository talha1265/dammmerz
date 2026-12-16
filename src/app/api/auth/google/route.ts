import { NextRequest, NextResponse } from "next/server";
import { signOAuthState } from "@/lib/auth";

function resolveSafeOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "";
  const proto = req.headers.get("x-forwarded-proto") === "https" ? "https" : "http";
  if (safeHost) return `${proto}://${safeHost}`;
  return req.nextUrl.origin || configured || "http://localhost:3000";
}

function sanitizeInternalNext(rawNext: string | null): string {
  if (!rawNext) return "";
  if (/^\/(?!\/)/.test(rawNext) && !rawNext.includes("://")) {
    return rawNext;
  }
  return "";
}

export async function GET(req: NextRequest) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  const origin = resolveSafeOrigin(req);

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_not_configured", origin));
  }

  const mode = req.nextUrl.searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = sanitizeInternalNext(req.nextUrl.searchParams.get("next"));
  const state = signOAuthState({ mode, next: nextPath });

  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
}
