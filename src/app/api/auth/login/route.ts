import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState, findWorkspaceByEmail } from "@/lib/db/workspace-store";
import { sql } from "@/lib/db";
import { defaultOwnerAccount, sampleTemplateState, productTemplateState, UserAccount } from "@/lib/data/mock-db";
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { username, password, workspaceId = "default", fallbackUsers } = body as {
      username: string;
      password: string;
      workspaceId?: string;
      fallbackUsers?: UserAccount[];
    };

    if (!username || !password) {
      return NextResponse.json({ success: false, error: "Username and password are required." }, { status: 400 });
    }

    const cleanUsername = username.trim().toLowerCase();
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
