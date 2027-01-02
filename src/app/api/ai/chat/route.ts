import { NextRequest, NextResponse } from "next/server";
import { generateGeminiJson, getGeminiConfigStatus } from "@/lib/gemini";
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
  inventoryNames?: string[];
  staffNames?: string[];
  summaryContext?: {
    totalSalesInr?: number;
    totalPurchasesInr?: number;
    totalExpensesInr?: number;
    attendanceSummary?: string;
    staffSummaryList?: string[];
    inventorySummaryList?: string[];
    lowStockNames?: string[];
    pendingCount?: number;
    recentUpdates?: string[];
  };
}

interface ParsedAction {
  entityType?:
    | "inventory_log"
    | "attendance"
    | "daily_progress"
    | "purchase_order"
    | "sales"
    | "site_expense"
    | "staff_payment"
    | "staff_theka"
    | "staff_create"
    | "summary";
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
    if (message.length > 1500) {
      return NextResponse.json({ success: false, error: "Message is too long (max 1500 characters)." }, { status: 400 });
    }

    const session = getSessionFromRequest(req);
    const activeWorkspaceId = session?.workspaceId || body.workspaceId || "default";
    if (sql && activeWorkspaceId !== "default" && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const dbState = await loadWorkspaceState(activeWorkspaceId);
    const mergedInventory = Array.from(
      new Set([
        ...(Array.isArray(body.inventoryNames) ? body.inventoryNames : []),
        ...(dbState?.inventory || []).map((i) => i.name),
      ])
    )
      .filter(Boolean)
      .slice(0, 50)
      .join(" | ");
    const mergedStaff = Array.from(
      new Set([
        ...(Array.isArray(body.staffNames) ? body.staffNames : []),
        ...(dbState?.staff || []).map((s) => s.name),
      ])
    )
      .filter(Boolean)
      .slice(0, 50)
      .join(" | ");

    const todayIso = new Date().toISOString().split("T")[0];
    const totalSalesInr =
      body.summaryContext?.totalSalesInr ??
      ((dbState?.sales || []).reduce((acc, s) => acc + (s.totalAmount || 0), 0) +
        (dbState?.shopSales || []).reduce((acc, s) => acc + (s.totalAmount || 0), 0));
    const totalPurchasesInr =
      body.summaryContext?.totalPurchasesInr ??
      (dbState?.purchases || []).reduce((acc, p) => acc + (p.totalAmount || 0), 0);
    const totalExpensesInr =
      body.summaryContext?.totalExpensesInr ??
      (dbState?.expenses || []).reduce((acc, e) => acc + (e.amount || 0), 0);

    const dbStaffStatuses = (dbState?.staff || []).map((s) => {
      const st = s.attendanceLog?.[todayIso] || "unmarked";
      return `${s.name} (${st})`;
    });
    const staffSummaryLine =
      (body.summaryContext?.staffSummaryList || []).join(", ") ||
      dbStaffStatuses.slice(0, 15).join(", ") ||
      "None";

    let attendanceSummaryLine = body.summaryContext?.attendanceSummary || "";
    if (!attendanceSummaryLine && dbState?.staff) {
      let p = 0;
      let hd = 0;
      let ab = 0;
      let um = 0;
      for (const s of dbState.staff) {
        const st = s.attendanceLog?.[todayIso] || "unmarked";
        if (st === "present") p += 1;
        else if (st === "half_day") hd += 1;
        else if (st === "absent") ab += 1;
        else um += 1;
      }
      attendanceSummaryLine = `${p} Present, ${hd} Half Day, ${ab} Absent, ${um} Unmarked (Total ${dbState.staff.length})`;
    }

    const inventorySummaryLine =
      (body.summaryContext?.inventorySummaryList || []).join(", ") ||
      (dbState?.inventory || [])
        .slice(0, 12)
        .map((i) => `${i.name} (${i.currentStock} ${i.unit})`)
        .join(", ") ||
      "None";

    const lowStockLine =
      (body.summaryContext?.lowStockNames || []).join(", ") ||
      (dbState?.inventory || [])
        .filter((i) => i.currentStock <= i.minThreshold)
        .map((i) => `${i.name} (${i.currentStock} ${i.unit})`)
        .join(", ") ||
      "None";

    const pendingCount =
      body.summaryContext?.pendingCount ??
      (dbState?.approvalQueue || []).filter((q) => q.status === "pending").length;

    const recentUpdatesLine =
      (body.summaryContext?.recentUpdates || []).join(" | ") ||
      [
        ...(dbState?.dailyReports || []).slice(0, 3).map((r) => `${r.siteName}: ${r.workCompleted}`),
        ...(dbState?.approvalQueue || []).slice(0, 3).map((q) => `${q.summary} [${q.status}]`),
      ]
        .filter(Boolean)
        .slice(0, 5)
        .join(" | ") ||
      "None";

    const staffThekaContext = (dbState?.staff || [])
      .filter((s) => (s.thekaEntries || []).length > 0)
      .slice(0, 20)
      .map(
        (s) =>
          `${s.name}: ${(s.thekaEntries || [])
            .map((t) => `${t.thekaNo || "THK"} (${t.description}, ₹${t.amount})`)
            .join(", ")}`
      )
      .join(" | ");

    const prompt = `You are an AI Site & Shop Operations Assistant for an Indian Business Management Application.
Submitter: "${submitterName}" (${submitterRole})
Location: "${siteName}" (ID: ${siteId})
AccountProfile: ${dbState?.businessProfile?.businessSize === "small_local" ? "small_local" : "mid_enterprise"}
Input: "${message}"
CatalogItems: "${mergedInventory}"
StaffList: "${mergedStaff}"
StaffThekas: "${staffThekaContext || "None"}"
Live Business Context:
- Total Billed Sales: ₹${totalSalesInr.toLocaleString("en-IN")}
- Total Purchases: ₹${totalPurchasesInr.toLocaleString("en-IN")}
- Total Expenses: ₹${totalExpensesInr.toLocaleString("en-IN")}
- Attendance Summary: ${attendanceSummaryLine || "0 Staff"}
- Staff (${dbState?.staff?.length || body.staffNames?.length || 0}): ${staffSummaryLine}
- Inventory Items (${dbState?.inventory?.length || body.inventoryNames?.length || 0}): ${inventorySummaryLine}
- Low Stock Alerts: ${lowStockLine}
- Pending Approvals (${pendingCount}): ${pendingCount} pending
- Recent Updates: ${recentUpdatesLine}

Important extraction rules:
- Use entityType: "summary" if the user asks for a summary, status, report, counts, remaining stock, or asks a question in English or Hinglish ('hinglish', 'batao', 'kitna', 'kitne', etc.) without giving an update command. Put the accurate Hinglish/English business summary (using ONLY numbers from Live Business Context above) in responseToUser and leave extractedDetails as {}.
- Use entityType: "staff_create" when adding/hiring a new employee/worker/karigar (e.g. "Add new employee Ramesh Painter phone 9876543210 daily wage 800", "Naya staff jodo Suresh salary 18000"). Set extractedDetails: { name, trade, roleType: "daily_labor" | "monthly_staff" | "contractor_team", phone, salaryType: "daily_wage" | "monthly" | "theka", dailyWage, monthlySalary, thekaTitle, thekaAmount, joiningDate: "YYYY-MM-DD" }.
- Use entityType: "staff_theka" when assigning a NEW Theka/contract to a worker (e.g. "Shivam ko 15000 ka naya theka sofa polish ka"). Set extractedDetails: { staffName, amount, totalAmount, description, thekaDate: "YYYY-MM-DD", thekaNo?: "THK-004" }.
- Use entityType: "staff_payment" whenever paying salary, wages, bonus/overtime, advance, employee kharch/kharchi/peshgi, OR paying against a Theka number (e.g. "shivam ko 2500 rupee diye 3 no theka ke to usme add kerde", "Pay Rahul 5000 salary", "Rahul ko 15 Dec 2000 kharch diya", "Give Suresh 1500 advance via UPI"). Set extractedDetails: { staffName: exact match from StaffList or employee name, paymentType: "salary" | "kharch" | "overtime", amount: number, totalAmount: number, paymentMode: "CASH" | "UPI" | "BANK", paymentDate: "YYYY-MM-DD" (today is ${todayIso} if unspecified), thekaNo?: "THK-003" (normalize "3 no theka"/"theka 3"/"theka #3" to "THK-003"), note?: string }.
- Use entityType: "attendance" (extractedDetails: { staffName: exact match from StaffList or "ALL", attendanceStatus: "present"|"half_day"|"absent", attendanceDate: "YYYY-MM-DD" (today is ${todayIso} if unspecified, resolve "25 Dec 2026"/"kal"/"15 tareek"), dayOfMonth?: number, presentCount?: number }).
- Use entityType: "inventory_log" (for ANY product/material stock update inward or outward; extractedDetails: { item: exact match from CatalogItems or item name, quantity: number, unit: string, type: "inward"|"outward", unitCost?: number, category?: string, date: "YYYY-MM-DD" }).
- Use entityType: "sales" for creating a customer bill, invoice, bikri, or historical bill with custom date/GST/buyer details. Set extractedDetails: { clientName, clientBusinessName, clientPhone, clientAddress, clientGstin, billDate: "YYYY-MM-DD" (default ${todayIso}), dueDate: "YYYY-MM-DD", gstRatePct: 0 | 5 | 12 | 18 | 28 (honor explicit "0%" / "without gst" / "non-gst" => 0, or explicit slab like 18; default 0 for small_local unless GSTIN/GST specified, else 18), amount: number (taxable base before GST), taxGst: number, totalAmount: number (base + taxGst), paymentStatus: "paid" | "partial" | "unpaid", paidAmount?: number, paymentMode?: "CASH" | "UPI" | "CARD", item?: string, quantity?: number, unit?: string, itemsSummary?: string, lineItems?: Array<{ inventoryItemId?: number, name: string, quantity: number, unit: string, unitPrice: number }> }.
- Use entityType: "purchase_order" when buying/ordering stock from a vendor/supplier (even on historical dates). Set extractedDetails: { vendorName, vendorGstin, purchaseDate: "YYYY-MM-DD" (default ${todayIso}), category, item, quantity, unit, unitCost, totalAmount, paidAmount?: number, paymentStatus: "paid" | "pending" | "advance_paid", paymentMode?: "UPI" | "CASH" | "BANK", deliveryStatus: "delivered" | "ordered", itemsSummary?: string, lineItems?: Array<{ name: string, category: string, quantity: number, unit: string, unitCost: number }> }.
- Use entityType: "site_expense" (ONLY for non-employee general expenses like tea, fuel, electricity, rent, freight; extractedDetails: { category, amount, totalAmount, item, date: "YYYY-MM-DD" }), or "daily_progress" (extractedDetails: { laborCount, remarks }).
- Keep stock item quantity and Theka numbers separate from rupee amount. Reply in clear natural Hinglish if the user asks in Hinglish or mentions 'hinglish'.

Task:
1. Determine "entityType": "summary" | "staff_create" | "staff_theka" | "staff_payment" | "inventory_log" | "attendance" | "sales" | "purchase_order" | "daily_progress" | "site_expense".
2. Extract clean structured details in "extractedDetails" (always numeric values for quantity, presentCount, totalAmount).
3. Create a crisp 1-sentence "summary".
4. Calculate a "confidence" score (0.80 to 0.99).
5. Generate "responseToUser" in English or natural Hinglish.

Return JSON matching:
{
  "entityType": "inventory_log",
  "summary": "INWARD: 100 Bags UltraTech Cement received",
  "extractedDetails": {},
  "confidence": 0.97,
  "responseToUser": "..."
}`;

    const parsed = await generateGeminiJson<ParsedAction>(prompt);

    if (
      parsed.entityType === "summary" ||
      String(parsed.entityType || "").toLowerCase() === "none" ||
      String(parsed.entityType || "").toLowerCase() === "query"
    ) {
      return NextResponse.json({
        success: true,
        queuedItem: null,
        isSummary: true,
        aiResponse:
          parsed.responseToUser ||
          `Sales: ₹${totalSalesInr.toLocaleString("en-IN")} | Purchases: ₹${totalPurchasesInr.toLocaleString("en-IN")} | Attendance: ${attendanceSummaryLine} | Low Stock: ${lowStockLine}`,
        aiEngine: getGeminiConfigStatus().configured ? "gemini" : "smart_parser",
      });
    }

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
      status: "pending" as "pending" | "approved" | "rejected",
      timestamp: "Just now",
    };

    if (dbState) {
      await saveWorkspaceState(activeWorkspaceId, {
        ...dbState,
        approvalQueue: [queuedItem, ...dbState.approvalQueue],
      });
    }

    const ownerPhone = body.ownerPhone || dbState?.businessProfile?.phone;

    // Never let an external Meta WhatsApp HTTP call hang the chatbot UI
    await Promise.race([
      whatsappService
        .sendPendingApprovalNotification(
          queuedId,
          queuedItem.siteName,
          queuedItem.submitterName,
          queuedItem.summary,
          ownerPhone
        )
        .catch(() => false),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
    ]);

    return NextResponse.json({
      success: true,
      queuedItem,
      aiResponse: responseText,
      aiEngine: getGeminiConfigStatus().configured ? "gemini" : "smart_parser",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
