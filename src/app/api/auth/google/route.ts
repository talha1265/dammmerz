import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  const origin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : req.nextUrl.origin || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_not_configured", origin));
  }

  const mode = req.nextUrl.searchParams.get("mode") === "register" ? "register" : "login";
  const nextPath = req.nextUrl.searchParams.get("next") || "";
  const state = Buffer.from(JSON.stringify({ mode, next: nextPath })).toString("base64url");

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
