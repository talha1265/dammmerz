import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { listWorkspacePayuTransactions } from "@/lib/payu/transactions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (!session || !session.workspaceId || session.workspaceId === "default") {
      return NextResponse.json(
        { success: false, error: "Sign in to a registered workspace to view PayU receipts." },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      );
    }

    const transactions = await listWorkspacePayuTransactions(session.workspaceId, 20);
    return NextResponse.json(
      { success: true, workspaceId: session.workspaceId, transactions },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load PayU transactions";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
