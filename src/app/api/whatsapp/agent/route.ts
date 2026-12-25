import { NextRequest, NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";
import { whatsappService } from "@/lib/whatsapp";
import { getSessionFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";

export interface AgentMutation {
  action: "add_inventory" | "add_sale" | "add_purchase" | "add_expense" | "add_staff_payment" | "mark_attendance" | "none";
  itemName?: string;
  quantity?: number;
  unit?: string;
  unitCost?: number;
  partyName?: string;
  amount?: number;
  itemsSummary?: string;
  staffName?: string;
  paymentType?: "salary" | "kharch" | "overtime";
  paymentMode?: "CASH" | "UPI" | "BANK";
  paymentDate?: string;
  thekaNo?: string;
  attendanceStatus?: "present" | "half_day" | "absent";
}

interface AgentRequestBody {
  message: string;
  ownerPhone?: string;
  sendToWhatsapp?: boolean;
  crmContext?: {
    companyName?: string;
    totalSalesInr?: number;
    totalPurchasesInr?: number;
    totalExpensesInr?: number;
    attendanceSummary?: string;
    recentUpdates?: string[];
    pendingApprovals?: Array<{ id: number; summary: string; entityType: string }>;
    lowStockNames?: string[];
    inventoryCount?: number;
    staffCount?: number;
    staffNames?: string[];
    inventoryNames?: string[];
  };
}

interface AgentResponseShape extends AgentMutation {
  replyMessage?: string;
  replyText?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AgentRequestBody;
    const { message, ownerPhone, sendToWhatsapp = false, crmContext } = body;

    if (!message?.trim()) {
      return NextResponse.json({ success: false, error: "Message is required" }, { status: 400 });
    }

    const session = getSessionFromRequest(req);
    if (sql && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const pendingList = (crmContext?.pendingApprovals || [])
      .slice(0, 6)
      .map((p) => `#${p.id} [${p.entityType}]: ${p.summary}`)
      .join("\n");

    const prompt = `You are the Dammerz WhatsApp AI Agent assisting the Business Owner (${crmContext?.companyName || "Dammerz Business Management Application"}).
Live Business Context:
- Total Billed Sales: ₹${(crmContext?.totalSalesInr || 0).toLocaleString("en-IN")}
- Total Purchases: ₹${(crmContext?.totalPurchasesInr || 0).toLocaleString("en-IN")}
- Total Expenses: ₹${(crmContext?.totalExpensesInr || 0).toLocaleString("en-IN")}
- Attendance Summary: ${crmContext?.attendanceSummary || "Not provided"}
- Inventory Items (${crmContext?.inventoryCount || 0}): ${(crmContext?.inventoryNames || []).slice(0, 10).join(", ") || "None"}
- Low Stock Alerts: ${(crmContext?.lowStockNames || []).join(", ") || "None"}
- Staff (${crmContext?.staffCount || 0}): ${(crmContext?.staffNames || []).slice(0, 10).join(", ") || "None"}
- Pending Approvals (${(crmContext?.pendingApprovals || []).length}):
${pendingList || "None"}
- Recent Updates: ${(crmContext?.recentUpdates || []).slice(0, 5).join(" | ") || "None"}

Owner Message: "${message}"

If the Owner asks to perform a Business Management Application operation, classify "action":
- "add_inventory" (fill itemName, quantity [positive for inward, negative for outward/used/deduct], unit, unitCost)
- "add_sale" (fill partyName, amount, itemsSummary)
- "add_purchase" (fill partyName, amount, itemsSummary)
- "add_staff_payment" (when paying employee salary, advance, kharch/kharchi, overtime, or a Theka payment; fill staffName, paymentType: "salary"|"kharch"|"overtime", amount, paymentMode: "CASH"|"UPI"|"BANK", paymentDate: "YYYY-MM-DD" if mentioned, thekaNo: "THK-003" if a Theka number like "3 no theka" is mentioned)
- "add_expense" (ONLY for non-employee shop/site expenses; fill category, amount, description)
- "mark_attendance" (fill staffName [or "ALL" for all staff], attendanceStatus: "present"|"half_day"|"absent")
- "none" (for questions, business summaries, attendance/stock reports, or greetings; if the Owner writes in Hinglish or asks for Hinglish, reply clearly in natural Hinglish with live figures)

Return JSON: { "action": "...", "itemName": "...", "quantity": 0, "unit": "...", "unitCost": 0, "partyName": "...", "amount": 0, "itemsSummary": "...", "staffName": "...", "paymentType": "salary", "paymentMode": "CASH", "paymentDate": "YYYY-MM-DD", "thekaNo": "THK-003", "attendanceStatus": "present", "replyMessage": "..." }`;

    const ai = await generateGeminiJson<AgentResponseShape>(prompt);
    const reply = ai.replyMessage || ai.replyText || "Message processed by Dammerz WhatsApp AI Agent.";

    const mutation: AgentMutation = {
      action: ai.action || "none",
      itemName: ai.itemName,
      quantity: ai.quantity,
      unit: ai.unit,
      unitCost: ai.unitCost,
      partyName: ai.partyName,
      amount: ai.amount,
      itemsSummary: ai.itemsSummary,
      staffName: ai.staffName,
      paymentType: ai.paymentType,
      paymentMode: ai.paymentMode,
      paymentDate: ai.paymentDate,
      thekaNo: ai.thekaNo,
      attendanceStatus: ai.attendanceStatus,
    };

    let deliveredToPhone = false;
    let deliveryError: string | undefined;
    if (
      sendToWhatsapp &&
      ownerPhone &&
      ownerPhone.replace(/\D/g, "").length >= 10 &&
      (!session || session.role === "owner")
    ) {
      const sendRes = await whatsappService.sendWhatsAppText(ownerPhone, reply);
      deliveredToPhone = sendRes.sent;
      deliveryError = sendRes.error;
    }

    return NextResponse.json({
      success: true,
      reply,
      mutation,
      deliveredToPhone,
      deliveryError,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Agent error";
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
