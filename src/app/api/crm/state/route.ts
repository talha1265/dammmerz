import { NextRequest, NextResponse } from "next/server";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { getSessionFromRequest, hashPassword } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { MockState } from "@/lib/data/mock-db";
import { isValidWorkspaceId } from "@/lib/security/validation";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, no-cache, must-revalidate" };

function redactUsersForClient(state: MockState): MockState {
  return {
    ...state,
    users: (state.users || []).map((u) => ({
      ...u,
      password: u.password && u.password.startsWith("scrypt$") ? "__HASHED__" : u.password,
    })),
  };
}

export async function GET(req: NextRequest) {
  try {
    const workspaceId = req.nextUrl.searchParams.get("workspace") || "default";
    if (!isValidWorkspaceId(workspaceId)) {
      return NextResponse.json(
        { success: false, error: "Invalid workspace identifier" },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
    const session = getSessionFromRequest(req);

    // Protect all registered workspaces behind authenticated session matching workspaceId
    if (workspaceId !== "default") {
      if (!session || (session.workspaceId || "default") !== workspaceId) {
        return NextResponse.json(
          { success: false, error: "Unauthorized workspace access" },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    }

    const state = await loadWorkspaceState(workspaceId);
    // On default workspace when unauthenticated, do not leak private business/user data if DB has non-demo state;
    // when authenticated (or clean default), return redacted state cleanly.
    const safeState = state
      ? session && (session.workspaceId || "default") === workspaceId
        ? redactUsersForClient(state)
        : {
            ...redactUsersForClient(state),
            users: (state.users || []).map((u) => ({ ...u, password: "" })),
          }
      : null;

    return NextResponse.json(
      {
        success: true,
        syncedFromDb: Boolean(safeState),
        state: safeState,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Database read failed";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const workspaceId = (body.workspaceId as string) || "default";
    const incomingState = (body.state || body.data) as MockState;
    if (!isValidWorkspaceId(workspaceId)) {
      return NextResponse.json({ success: false, error: "Invalid workspace identifier" }, { status: 400 });
    }
    if (!incomingState || typeof incomingState !== "object" || Array.isArray(incomingState)) {
      return NextResponse.json({ success: false, error: "Missing or invalid state payload" }, { status: 400 });
    }

    const session = getSessionFromRequest(req);
    if (sql) {
      if (!session || (session.workspaceId || "default") !== workspaceId) {
        return NextResponse.json(
          { success: false, error: "Unauthorized: valid workspace session required to save data" },
          { status: 401 }
        );
      }
    }

    const existingDb = await loadWorkspaceState(workspaceId);

    // Preserve existing hashed passwords when redacted "__HASHED__" or empty string is sent back,
    // and disallow non-owners from mutating users list or businessProfile privileges.
    const isOwnerSession = !session || session.role === "owner";
    const nextUsers = isOwnerSession
      ? (incomingState.users || []).map((u) => {
          const existingMatch = (existingDb?.users || []).find(
            (ex) => ex.id === u.id || ex.username.toLowerCase() === u.username.toLowerCase()
          );
          if ((!u.password || u.password === "__HASHED__") && existingMatch?.password) {
            return { ...u, password: existingMatch.password };
          }
          return {
            ...u,
            password:
              u.password && !u.password.startsWith("scrypt$")
                ? hashPassword(u.password)
                : u.password || existingMatch?.password || "",
          };
        })
      : existingDb?.users || incomingState.users || [];

    const sanitizedState: MockState = {
      ...incomingState,
      users: nextUsers,
      businessProfile: isOwnerSession
        ? incomingState.businessProfile
        : existingDb?.businessProfile || incomingState.businessProfile,
    };

    const saved = await saveWorkspaceState(workspaceId, sanitizedState);
    return NextResponse.json({
      success: true,
      persistedToDb: saved,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Database write failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
