import { NextRequest, NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";
import { whatsappService } from "@/lib/whatsapp";
import { loadWorkspaceState } from "@/lib/db/workspace-store";

interface ChatRequestBody {
  message: string;
  submitterName: string;
  submitterRole: string;
  siteId: number;
  siteName: string;
  ownerPhone?: string;
}

interface ParsedAction {
  entityType: "inventory_log" | "attendance" | "daily_progress" | "purchase_order" | "sales" | "site_expense";
  summary: string;
  extractedDetails: Record<string, unknown>;
  confidence: number;
  responseToUser: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const { message, submitterName, submitterRole, siteId, siteName } = body;

    const prompt = `You are an AI Site Supervisor Assistant for an Indian Construction & Project CRM.
A site team member is reporting an update via natural language or voice transcription.
Submitter: "${submitterName}" (${submitterRole})
Site: "${siteName}" (ID: ${siteId})
Input: "${message}"

Task:
1. Determine the entity type:
   - "inventory_log": material inward/outward (cement, steel, sand, bricks, cables, etc.). Extract item, quantity, unit, type ("inward" | "outward").
   - "attendance": labor count, trade breakup, or individual staff attendance (e.g. "18 masons present", "Er. Rahul Verma ki 5 tareek ki present lagado", "Anil Sharma absent on 12th"). Extract: staffName (string if named person), dayOfMonth (number 1-31 if date/tareek mentioned), attendanceStatus ("present" | "half_day" | "absent"), presentCount, absentCount, trade, remarks.
   - "sales": customer sale, counter sale, or client invoice (e.g. "sold 50 bags cement to Sharma for 22500"). Extract clientName, item, quantity, totalAmount.
   - "purchase_order": vendor purchase or PO (e.g. "purchased 10 tons steel from Jindal for 620000"). Extract vendorName, item, quantity, totalAmount.
   - "daily_progress": work completed today, slab cast, excavation, brickwork, blockers.
   - "site_expense": petty cash expenses, diesel, local vehicle rental, hardware purchases.
2. Extract clean structured details in "extractedDetails" (always use numeric values for quantity, presentCount, totalAmount).
3. Create a crisp 1-sentence "summary".
4. Calculate a "confidence" score (0.80 to 0.99).
5. Generate an encouraging, polite "responseToUser" in clear English or Hinglish confirming that the AI has sorted the details and queued it for the Owner's approval.

Return JSON matching:
{
  "entityType": "inventory_log",
  "summary": "INWARD: 100 Bags UltraTech Cement received",
  "extractedDetails": {},
  "confidence": 0.97,
  "responseToUser": "..."
}`;

    const parsed = await generateGeminiJson<ParsedAction>(prompt);

    // Create queued item id
    const queuedId = Math.floor(1000 + Math.random() * 9000);

    const dbState = await loadWorkspaceState("default");
    const ownerPhone = body.ownerPhone || dbState?.businessProfile?.phone;

    // Notify the Owner via WhatsApp in the background
    await whatsappService.sendPendingApprovalNotification(
      queuedId,
      siteName,
      submitterName,
      parsed.summary,
      ownerPhone
    );

    const queuedItem = {
      id: queuedId,
      entityType: parsed.entityType,
      siteId,
      siteName,
      submitterName,
      submitterRole,
      rawAiInput: message,
      summary: parsed.summary,
      details: parsed.extractedDetails,
      aiConfidence: parsed.confidence,
      status: "pending",
      timestamp: "Just now",
    };

    return NextResponse.json({
      success: true,
      queuedItem,
      aiResponse: parsed.responseToUser,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
