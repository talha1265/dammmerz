import { NextRequest, NextResponse } from "next/server";
import { findWorkspaceByEmail, loadWorkspaceState } from "@/lib/db/workspace-store";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, signGoogleSignupToken, signSessionToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  const origin = forwardedHost
    ? `${forwardedProto}://${forwardedHost}`
    : req.nextUrl.origin || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const code = req.nextUrl.searchParams.get("code");
  const rawState = req.nextUrl.searchParams.get("state");
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }

  let nextPath = "";
  if (rawState) {
    try {
      const parsed = JSON.parse(Buffer.from(rawState, "base64url").toString("utf8")) as {
        next?: string;
      };
      if (parsed.next && parsed.next.startsWith("/")) {
        nextPath = parsed.next;
      }
    } catch { }
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_token_failed", origin));
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const googleUser = (await userRes.json()) as { email?: string; name?: string };
    if (!googleUser.email) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_email_missing", origin));
    }

    const normalizedEmail = googleUser.email.trim().toLowerCase();

    // 1. Search across all registered workspaces in PostgreSQL first
    let resolvedWorkspaceId = "default";
    let matched: UserAccount | undefined;

    const foundWorkspace = await findWorkspaceByEmail(normalizedEmail);
    if (foundWorkspace) {
      resolvedWorkspaceId = foundWorkspace.workspaceId;
      matched = (foundWorkspace.state.users || []).find(
        (u) => u.username.trim().toLowerCase() === normalizedEmail
      );
    }

    // 2. Fallback to default workspace or seed demo accounts
    if (!matched) {
      const dbDefault = await loadWorkspaceState("default");
      const fallbackUsers: UserAccount[] =
        dbDefault?.users && dbDefault.users.length > 0
          ? dbDefault.users
          : [...sampleTemplateState.users, ...productTemplateState.users, defaultOwnerAccount];
      matched = fallbackUsers.find((u) => u.username.trim().toLowerCase() === normalizedEmail);
      if (matched) {
        resolvedWorkspaceId = "default";
      }
    }

    // 3. If not yet registered, route straight into verified Business Profile Creation (or back to /checkout)
    if (!matched) {
      const signupToken = signGoogleSignupToken({
        email: normalizedEmail,
        name: googleUser.name || normalizedEmail.split("@")[0] || "Business Owner",
      });
      const regUrl = nextPath.startsWith("/checkout")
        ? new URL(nextPath, origin)
        : new URL("/dashboard", origin);
      if (!nextPath.startsWith("/checkout")) {
        regUrl.searchParams.set("auth_mode", "register");
      }
      regUrl.searchParams.set("google_token", signupToken);
      regUrl.searchParams.set("email", normalizedEmail);
      if (googleUser.name) regUrl.searchParams.set("name", googleUser.name);
      return NextResponse.redirect(regUrl);
    }

    if (matched.status === "disabled") {
      return NextResponse.redirect(new URL("/dashboard?auth_error=account_disabled", origin));
    }

    const token = signSessionToken({
      id: matched.id,
      name: matched.name || googleUser.name || matched.username,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
      workspaceId: resolvedWorkspaceId,
    });

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    const destUrl = nextPath
      ? new URL(nextPath, origin)
      : new URL(`/dashboard?workspace=${encodeURIComponent(resolvedWorkspaceId)}`, origin);

    const res = NextResponse.redirect(destUrl);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }
}
