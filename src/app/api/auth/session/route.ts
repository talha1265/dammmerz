import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { loadWorkspaceState } from "@/lib/db/workspace-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  const noCacheHeaders = { "Cache-Control": "no-store, no-cache, must-revalidate" };
  if (!payload) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200, headers: noCacheHeaders });
  }

  const wsId = payload.workspaceId || "default";
  const dbState = await loadWorkspaceState(wsId);
  const dbUser = dbState?.users?.find(
    (u) => u.username.trim().toLowerCase() === payload.username.trim().toLowerCase()
  );

  // Immediately invalidate revoked/disabled user cookies if DB shows disabled
  if (dbUser && dbUser.status === "disabled") {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200, headers: noCacheHeaders });
  }

  return NextResponse.json(
    {
      authenticated: true,
      workspaceId: wsId,
      authMethod: payload.authMethod || "password",
      user: {
        id: dbUser?.id ?? payload.id,
        name: dbUser?.name ?? payload.name,
        username: payload.username,
        role: dbUser?.role ?? payload.role,
        assignedSite: dbUser?.assignedSite ?? payload.assignedSite,
        phone: dbUser?.phone ?? "",
        status: dbUser?.status ?? "active",
        createdAt: dbUser?.createdAt ?? "",
      },
    },
    { status: 200, headers: noCacheHeaders }
  );
}
