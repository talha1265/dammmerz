import { NextRequest, NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";
import { whatsappService } from "@/lib/whatsapp";
import { getSessionFromRequest } from "@/lib/auth";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/db/workspace-store";
import { sql } from "@/lib/db";

interface ChatRequestBody {
  message: string;
  submitterName: string;
  submitterRole: string;
  siteId: number;
  siteName: string;
  ownerPhone?: string;
  workspaceId?: string;
}

interface ParsedAction {
  entityType?: "inventory_log" | "attendance" | "daily_progress" | "purchase_order" | "sales" | "site_expense";
  summary?: string;
  extractedDetails?: Record<string, unknown>;
  confidence?: number;
  responseToUser?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const { message, submitterName, submitterRole, siteId, siteName } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ success: false, error: "Message is required." }, { status: 400 });
    }

    const session = getSessionFromRequest(req);
    const activeWorkspaceId = session?.workspaceId || body.workspaceId || "default";
    if (sql && activeWorkspaceId !== "default" && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const prompt = `You are an AI Site & Shop Operations Assistant for an Indian Business CRM.
Submitter: "${submitterName}" (${submitterRole})
Location: "${siteName}" (ID: ${siteId})
Input: "${message}"

Task:
1. Determine "entityType": "inventory_log" | "attendance" | "sales" | "purchase_order" | "daily_progress" | "site_expense".
2. Extract clean structured details in "extractedDetails" (always numeric values for quantity, presentCount, totalAmount).
3. Create a crisp 1-sentence "summary".
4. Calculate a "confidence" score (0.80 to 0.99).
5. Generate an encouraging "responseToUser" in clear English or Hinglish confirming it is queued for Owner approval.

Return JSON matching:
{
  "entityType": "inventory_log",
  "summary": "INWARD: 100 Bags UltraTech Cement received",
  "extractedDetails": {},
  "confidence": 0.97,
  "responseToUser": "..."
}`;

    const parsed = await generateGeminiJson<ParsedAction>(prompt);

    const queuedId = Math.floor(1000 + Math.random() * 9000);
    const summaryText = parsed.summary || message.trim();
    const responseText =
      parsed.responseToUser ||
      `Your update ("${summaryText}") has been queued for Owner confirmation.`;

    const queuedItem = {
      id: queuedId,
      entityType: parsed.entityType || "daily_progress",
      siteId: Number(siteId) || 1,
      siteName: siteName || "Main Location",
      submitterName: submitterName || "Staff",
      submitterRole: submitterRole || "STAFF",
      rawAiInput: message,
      summary: summaryText,
      details: parsed.extractedDetails || {},
      aiConfidence: Number(parsed.confidence) || 0.94,
      status: "pending" as const,
      timestamp: "Just now",
    };

    const dbState = await loadWorkspaceState(activeWorkspaceId);
    if (dbState) {
      await saveWorkspaceState(activeWorkspaceId, {
        ...dbState,
        approvalQueue: [queuedItem, ...dbState.approvalQueue],
      });
    }

    const ownerPhone = body.ownerPhone || dbState?.businessProfile?.phone;

    await whatsappService.sendPendingApprovalNotification(
      queuedId,
      queuedItem.siteName,
      queuedItem.submitterName,
      queuedItem.summary,
      ownerPhone
    );

    return NextResponse.json({
      success: true,
      queuedItem,
      aiResponse: responseText,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
