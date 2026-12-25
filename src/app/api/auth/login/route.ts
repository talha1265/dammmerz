import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState, saveWorkspaceState, findWorkspaceByEmail } from "@/lib/db/workspace-store";
import { sql } from "@/lib/db";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, hashPassword, signSessionToken, verifyPassword } from "@/lib/auth";
import { checkRateLimit, getClientIp, isSafeSameOrigin, resetRateLimit } from "@/lib/security/validation";

export async function POST(req: NextRequest) {
  try {
    if (!isSafeSameOrigin(req)) {
      return NextResponse.json({ success: false, error: "Forbidden cross-origin request." }, { status: 403 });
    }

    const body = await req.json();
    const { username, password, workspaceId = "default", fallbackUsers } = body as {
      username: string;
      password: string;
      workspaceId?: string;
      fallbackUsers?: UserAccount[];
    };

    if (!username || !password || typeof username !== "string" || typeof password !== "string") {
      return NextResponse.json({ success: false, error: "Username and password are required." }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
    const ip = getClientIp(req);
    const rateKey = `login:${ip}:${cleanUsername}`;
    const limit = checkRateLimit(rateKey, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many login attempts. Please wait ${limit.retryAfterSec} seconds and try again.`,
        },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
      );
    }
    let resolvedWorkspaceId = workspaceId;
    let dbState = await loadWorkspaceState(workspaceId);
    const hasMatchInTarget = Boolean(
      dbState?.users?.some((u) => u.username.toLowerCase() === cleanUsername)
    );
    if (!hasMatchInTarget) {
      const foundByEmail = await findWorkspaceByEmail(cleanUsername);
      if (foundByEmail) {
        resolvedWorkspaceId = foundByEmail.workspaceId;
        dbState = foundByEmail.state;
      }
    }

    const mergedUsersMap = new Map<string, UserAccount>();
    const addUsers = (list?: UserAccount[]) => {
      if (!list) return;
      for (const u of list) {
        const key = u.username.trim().toLowerCase();
        if (!mergedUsersMap.has(key)) mergedUsersMap.set(key, u);
      }
    };

    if (dbState?.users?.length) {
      // Strictly authenticate against PostgreSQL users for persisted workspaces
      addUsers(dbState.users);
    } else if (!sql && resolvedWorkspaceId === "default") {
      // Offline / localStorage fallback ONLY when Neon PostgreSQL is unconfigured
      addUsers(fallbackUsers);
      addUsers([...sampleTemplateState.users, ...productTemplateState.users, defaultOwnerAccount]);
    } else if (resolvedWorkspaceId === "default") {
      // Unseeded default demo workspace in DB
      addUsers([...sampleTemplateState.users, ...productTemplateState.users, defaultOwnerAccount]);
    }

    const matched = mergedUsersMap.get(cleanUsername);

    if (!matched || !verifyPassword(password, matched.password)) {
      return NextResponse.json({ success: false, error: "Invalid username/email or password." }, { status: 401 });
    }

    if (matched.status === "disabled") {
      return NextResponse.json(
        { success: false, error: "This login has been disabled by the Owner. Contact your administrator." },
        { status: 403 }
      );
    }

    resetRateLimit(rateKey);

    // Transparently upgrade legacy plaintext passwords in DB to scrypt hashes on login
    if (sql && dbState && matched.password && !matched.password.startsWith("scrypt$")) {
      const upgradedUsers = (dbState.users || []).map((u) =>
        u.username.trim().toLowerCase() === cleanUsername ? { ...u, password: hashPassword(password) } : u
      );
      await saveWorkspaceState(resolvedWorkspaceId, { ...dbState, users: upgradedUsers }).catch(() => false);
    }

    const token = signSessionToken({
      id: matched.id,
      name: matched.name,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
      workspaceId: resolvedWorkspaceId,
      authMethod: "password",
    });

    const safeUser = {
      id: matched.id,
      name: matched.name,
      username: matched.username,
      role: matched.role,
      assignedSite: matched.assignedSite,
      phone: matched.phone,
      status: matched.status,
      createdAt: matched.createdAt,
    };

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https";

    const res = NextResponse.json({ success: true, user: safeUser, workspaceId: resolvedWorkspaceId });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Authentication error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
