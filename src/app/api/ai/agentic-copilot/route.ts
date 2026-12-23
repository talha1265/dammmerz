import { NextRequest, NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";
import { getSessionFromRequest } from "@/lib/auth";
import { sql } from "@/lib/db";

export interface AgenticActionItem {
  id: string;
  title: string;
  category: "restock_po" | "payment_followup" | "labor_rebalance" | "pos_promo" | "budget_guard";
  urgency: "critical" | "high" | "medium";
  reasoning: string;
  estimatedImpactInr: number;
  entityType: "purchase_order" | "sales" | "inventory_log" | "daily_progress";
  suggestedPayload: Record<string, unknown>;
}

export interface AgenticCopilotPlan {
  accountMode: "product_based" | "service_based";
  healthScore: number;
  executiveDiagnosis: string;
  proactiveActions: AgenticActionItem[];
}

export async function POST(req: NextRequest) {
  try {
    const session = getSessionFromRequest(req);
    if (sql && !session) {
      return NextResponse.json({ success: false, error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json();
    const { accountType, goal, snapshot } = body as {
      accountType: "product_based" | "service_based";
      goal?: string;
      snapshot: {
        companyName?: string;
        totalSalesInr?: number;
        totalPurchasesInr?: number;
        lowStockItems?: Array<{ name: string; currentStock: number; minThreshold: number; unit: string; unitCost: number }>;
        unpaidInvoices?: Array<{ invoiceNumber: string; clientName: string; totalAmount: number; dueDate: string }>;
        sites?: Array<{ name: string; budget: number; spent: number; progressPercent: number; activeLabor: number }>;
        shops?: Array<{ name: string; monthlyTurnoverInr: number }>;
        pendingApprovalsCount?: number;
      };
    };

    const mode = accountType === "product_based" ? "product_based" : "service_based";

    const prompt = `You are an Autonomous Agentic AI Operations Director for an Indian ${
      mode === "product_based"
        ? "Product-Based Retail, POS & Warehouse Distribution Business Management Application"
        : "Service-Based Construction, Civil Contracting & Project Business Management Application"
    }.

Company: "${snapshot?.companyName || "Dammerz Enterprise"}"
Owner Goal / Focus: "${goal || (mode === "product_based" ? "Maximize inventory velocity, prevent stockouts, and collect pending receivables" : "Protect project margins, prevent material delays, and optimize labor utilization")}"

Live Business Telemetry (Perceive Phase):
${JSON.stringify(snapshot || {}, null, 2)}

Think & Plan Phase:
1. Calculate an operational healthScore (0-100).
2. Write a sharp 2-sentence executiveDiagnosis tailored strictly to ${mode === "product_based" ? "retail/POS/warehouse operations" : "project/site/labor/BOQ operations"}.
3. Generate 3 concrete, high-ROI proactiveActions that the Business Management Application can stage for Human-in-the-Loop (Owner) execution:
   - For product_based: prioritize restock POs for low-stock SKUs, payment follow-ups on unpaid wholesale invoices, and POS margin promos.
   - For service_based: prioritize budget overrun guards, site material restock POs, labor/DPR audits, and client milestone billing follow-ups.
   - Each action must include: id, title, category ("restock_po" | "payment_followup" | "labor_rebalance" | "pos_promo" | "budget_guard"), urgency ("critical" | "high" | "medium"), reasoning, estimatedImpactInr (number), entityType ("purchase_order" | "sales" | "inventory_log" | "daily_progress"), and suggestedPayload (with fields like vendorName, clientName, item, quantity, totalAmount).

Return valid JSON matching AgenticCopilotPlan.`;

    const plan = await generateGeminiJson<AgenticCopilotPlan>(prompt);

    // Ensure valid fallback structure if Gemini fallback parser returns generic fields
    if (!plan || !Array.isArray(plan.proactiveActions) || plan.proactiveActions.length === 0) {
      const lowItem = snapshot?.lowStockItems?.[0];
      const unpaidInv = snapshot?.unpaidInvoices?.[0];
      const fallbackPlan: AgenticCopilotPlan = {
        accountMode: mode,
        healthScore: lowItem ? 78 : 88,
        executiveDiagnosis:
          mode === "product_based"
            ? `Your retail & warehouse network has ${snapshot?.lowStockItems?.length || 0} low-stock SKU(s) and ${snapshot?.unpaidInvoices?.length || 0} pending B2B receivable(s). Immediate restock and payment follow-ups are recommended to protect counter fulfillment.`
            : `Your active sites are progressing with ${snapshot?.pendingApprovalsCount || 0} pending approvals in queue. Monitoring material burn rates and milestone invoicing will protect project gross margins.`,
        proactiveActions: [
          {
            id: "act-1",
            title: lowItem
              ? `Auto-Draft Restock PO for ${lowItem.name}`
              : mode === "product_based"
              ? "Schedule Fast-Moving SKU Safety Buffer Audit"
              : "Draft Site Cement & Steel Buffer PO",
            category: "restock_po",
            urgency: lowItem ? "critical" : "medium",
            reasoning: lowItem
              ? `${lowItem.name} is at ${lowItem.currentStock} ${lowItem.unit} (below threshold of ${lowItem.minThreshold} ${lowItem.unit}). Ordering now prevents lost counter sales or site downtime.`
              : "Maintaining a 14-day safety stock buffer prevents urgent spot-price markups.",
            estimatedImpactInr: lowItem ? lowItem.minThreshold * 2 * lowItem.unitCost : 185000,
            entityType: "purchase_order",
            suggestedPayload: {
              vendorName: mode === "product_based" ? "Kajaria / Brand Wholesale Depot" : "UltraTech / Jindal Direct",
              item: lowItem?.name || "UltraTech Cement 53 Grade",
              quantity: lowItem ? lowItem.minThreshold * 2 : 250,
              totalAmount: lowItem ? lowItem.minThreshold * 2 * lowItem.unitCost : 185000,
            },
          },
          {
            id: "act-2",
            title: unpaidInv
              ? `Follow Up & Stage Receipt for ${unpaidInv.invoiceNumber} (${unpaidInv.clientName})`
              : "Accelerate Milestone / Wholesale Receivables Collection",
            category: "payment_followup",
            urgency: unpaidInv ? "high" : "medium",
            reasoning: unpaidInv
              ? `Invoice ${unpaidInv.invoiceNumber} for ₹${unpaidInv.totalAmount.toLocaleString("en-IN")} is unpaid (Due: ${unpaidInv.dueDate}).`
              : "Improving collection velocity boosts working capital for restocking.",
            estimatedImpactInr: unpaidInv?.totalAmount || 250000,
            entityType: "sales",
            suggestedPayload: {
              clientName: unpaidInv?.clientName || "Key Enterprise Client",
              totalAmount: unpaidInv?.totalAmount || 250000,
            },
          },
          {
            id: "act-3",
            title:
              mode === "product_based"
                ? "Launch Weekend Contractor Bundle Promo at Top Shop"
                : "Audit Site Budget Burn vs Milestone Progress",
            category: mode === "product_based" ? "pos_promo" : "budget_guard",
            urgency: "medium",
            reasoning:
              mode === "product_based"
                ? "Bundling high-margin paints/fittings with fast-moving cement increases Average Order Value (AOV) by 18-24%."
                : "Cross-checking daily DPR progress against material consumption catches site leakage early.",
            estimatedImpactInr: 120000,
            entityType: "daily_progress",
            suggestedPayload: {
              laborCount: 24,
            },
          },
        ],
      };
      return NextResponse.json({ success: true, plan: fallbackPlan });
    }

    return NextResponse.json({ success: true, plan });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Agentic Copilot error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
