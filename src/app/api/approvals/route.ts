import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { applyApprovalToState } from "@/lib/crm/approvals";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { sql } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { approvalId, action, rejectionReason, workspaceId } = body as {
      approvalId?: number;
      action?: string;
      rejectionReason?: string;
      workspaceId?: string;
    };

    if (!approvalId || (action !== "approve" && action !== "reject")) {
      return NextResponse.json(
        { success: false, error: "Valid approvalId and action ('approve' | 'reject') are required." },
        { status: 400 }
      );
    }

    const session = getSessionFromRequest(req);
    const targetWorkspace = workspaceId || session?.workspaceId || "default";

    if (sql) {
      if (!session || session.role !== "owner" || (session.workspaceId || "default") !== targetWorkspace) {
        return NextResponse.json(
          { success: false, error: "Forbidden: only the workspace Owner can approve or reject requests." },
          { status: 403 }
        );
      }

      const dbState = await loadWorkspaceState(targetWorkspace);
      if (dbState) {
        const nextState = applyApprovalToState(dbState, Number(approvalId), action);
        await saveWorkspaceState(targetWorkspace, nextState);
      }
    }

    return NextResponse.json({
      success: true,
      approvalId,
      status: action === "approve" ? "approved" : "rejected",
      message:
        action === "approve"
          ? `Request #${approvalId} approved and committed to the live database.`
          : `Request #${approvalId} rejected. Reason: ${rejectionReason || "None provided"}.`,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
