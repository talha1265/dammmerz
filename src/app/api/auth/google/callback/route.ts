import { NextRequest, NextResponse } from "next/server";
import { findWorkspaceByEmail, loadWorkspaceState } from "@/lib/db/workspace-store";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, signGoogleSignupToken, signSessionToken, verifyOAuthState } from "@/lib/auth";

function resolveSafeOrigin(req: NextRequest): string {
  const configured = (process.env.NEXT_PUBLIC_BASE_URL || "").trim();
  const rawHost = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const safeHost = /^[a-zA-Z0-9.-]+(:\d+)?$/.test(rawHost) ? rawHost : "";
  const proto = req.headers.get("x-forwarded-proto") === "https" ? "https" : "http";
  if (safeHost) return `${proto}://${safeHost}`;
  return req.nextUrl.origin || configured || "http://localhost:3000";
}

function sanitizeInternalNext(rawNext: string | undefined): string {
  if (!rawNext) return "";
  if (/^\/(?!\/)/.test(rawNext) && !rawNext.includes("://")) {
    return rawNext;
  }
  return "";
}

export async function GET(req: NextRequest) {
  const origin = resolveSafeOrigin(req);
  const code = req.nextUrl.searchParams.get("code");
  const rawState = req.nextUrl.searchParams.get("state");
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }

  const verifiedState = rawState ? verifyOAuthState(rawState) : null;
  if (rawState && !verifiedState) {
    return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
  }
  const nextPath = sanitizeInternalNext(verifiedState?.next);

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
    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_oauth_failed", origin));
    }

    const googleUser = (await userRes.json()) as { email?: string; name?: string; verified_email?: boolean };
    if (!googleUser.email || googleUser.verified_email === false) {
      return NextResponse.redirect(new URL("/dashboard?auth_error=google_email_missing", origin));
    }

    const normalizedEmail = googleUser.email.trim().toLowerCase();

    // 1. Search registered workspaces in PostgreSQL first
    let resolvedWorkspaceId = "default";
    let matched: UserAccount | undefined;

    const foundWorkspace = await findWorkspaceByEmail(normalizedEmail);
    if (foundWorkspace) {
      resolvedWorkspaceId = foundWorkspace.workspaceId;
      matched = (foundWorkspace.state.users || []).find(
        (u) => u.username.trim().toLowerCase() === normalizedEmail
      );
    }

    // 2. Fallback to default demo workspace accounts if email matches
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
      authMethod: "google",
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
