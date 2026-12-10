import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = verifySessionToken(token);
  const noCacheHeaders = { "Cache-Control": "no-store, no-cache, must-revalidate" };
  if (!payload) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200, headers: noCacheHeaders });
  }
  return NextResponse.json(
    {
      authenticated: true,
      workspaceId: payload.workspaceId || "default",
      user: {
        id: payload.id,
        name: payload.name,
        username: payload.username,
        role: payload.role,
        assignedSite: payload.assignedSite,
        phone: "",
        status: "active",
        createdAt: "",
      },
    },
    { status: 200, headers: noCacheHeaders }
  );
}
