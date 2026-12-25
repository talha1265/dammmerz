import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { whatsappService } from "@/lib/whatsapp";
import { generateGeminiJson } from "@/lib/gemini";
import { applyApprovalToState, computeStockStatus } from "@/lib/crm/approvals";
import { saveWorkspaceState, findWorkspaceByPhone } from "@/lib/db/workspace-store";
import { extractDateFromText, formatLedgerDate } from "@/lib/data/mock-db";

interface OwnerWhatsAppIntent {
  action:
    | "approve_all"
    | "approve_id"
    | "reject_id"
    | "add_inventory"
    | "add_sale"
    | "add_purchase"
    | "add_expense"
    | "add_staff_payment"
    | "mark_attendance"
    | "query_summary"
    | "general_command";
  targetId?: number;
  itemName?: string;
  quantity?: number;
  unit?: string;
  unitCost?: number;
  partyName?: string;
  amount?: number;
  itemsSummary?: string;
  category?: string;
  description?: string;
  staffName?: string;
  paymentType?: "salary" | "kharch" | "overtime";
  paymentMode?: "CASH" | "UPI" | "BANK";
  paymentDate?: string;
  thekaNo?: string;
  attendanceStatus?: "present" | "half_day" | "absent";
  replyText?: string;
  replyMessage?: string;
}

interface EmployeeWhatsAppIntent {
  entityType?: "inventory_log" | "attendance" | "daily_progress" | "purchase_order" | "sales" | "site_expense";
  summary?: string;
  extractedDetails?: Record<string, unknown>;
  confidence?: number;
}

function verifyMetaWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = (process.env.META_APP_SECRET || process.env.WHATSAPP_APP_SECRET || "").trim();
  if (!appSecret) return true; // Only enforce when Meta App Secret is configured
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const expected = `sha256=${crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
  const a = Buffer.from(signatureHeader);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Meta WhatsApp Webhook Verification (GET)
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN || "dammerz_secure_webhook_verify_token";

  if (mode === "subscribe") {
    if (token === verifyToken && challenge) {
      return new NextResponse(challenge, { status: 200 });
    }
    return new NextResponse("Forbidden: verify_token mismatch", { status: 403 });
  }
  return NextResponse.json({ status: "Meta WhatsApp Cloud Webhook Ready" }, { status: 200 });
}

// Incoming WhatsApp Messages via Meta Cloud API Webhook (POST)
export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");
    if (!verifyMetaWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ success: false, error: "Invalid Meta webhook signature" }, { status: 403 });
    }

    const body = JSON.parse(rawBody);
    const entry = body.entry?.[0];
    const change = entry?.changes?.[0]?.value;
    const message = change?.messages?.[0];
    const contactName = change?.contacts?.[0]?.profile?.name || "WhatsApp User";

    if (!message || message.type !== "text") {
      return NextResponse.json({ success: true, ignored: true });
    }

    const from = String(message.from || "");
    const text = String(message.text?.body || "").trim();

    if (!from || !text) {
      return NextResponse.json({ success: true, ignored: true });
    }

    const matchedWorkspace = await findWorkspaceByPhone(from);
    if (!matchedWorkspace) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: "Sender phone is not registered to any workspace.",
      });
    }

    const { workspaceId, state } = matchedWorkspace;
    const isOwner = Boolean(matchedWorkspace.isOwner) || whatsappService.isOwner(from, state.businessProfile?.phone);

    if (isOwner) {
      const pendingList = state.approvalQueue.filter((q) => q.status === "pending");
      const lowStock = state.inventory
        .filter((i) => i.currentStock <= i.minThreshold)
        .map((i) => `${i.name} (${i.currentStock} ${i.unit})`);
      const invoiceSalesSum = state.sales.reduce((a, s) => a + s.totalAmount, 0);
      const posSalesSum = (state.shopSales || []).reduce((a, s) => a + s.totalAmount, 0);

      const ownerIntent = await generateGeminiJson<OwnerWhatsAppIntent>(
        `You are the Dammerz WhatsApp AI Agent talking directly to the Business Owner (${state.businessProfile?.companyName || "Dammerz Business Management Application"}).
Owner Message: "${text}"

Live Business Data:
- Sales & POS: ₹${(invoiceSalesSum + posSalesSum).toLocaleString("en-IN")} (${state.sales.length} invoices, ${(state.shopSales || []).length} POS bills)
- Active Orders: ${(state.customerOrders || []).filter((o) => o.orderStatus !== "cancelled").length}
- Purchases: ₹${state.purchases.reduce((a, p) => a + p.totalAmount, 0).toLocaleString("en-IN")} (${state.purchases.length} POs)
- Inventory (${state.inventory.length}): ${state.inventory.slice(0, 10).map((i) => `${i.name}: ${i.currentStock} ${i.unit}`).join(", ") || "Empty"}
- Low Stock Alerts: ${lowStock.join(", ") || "None"}
- Staff (${state.staff.length}): ${state.staff.slice(0, 10).map((s) => `${s.name} (${s.attendanceLog?.[new Date().toISOString().split("T")[0]] || "unmarked"})`).join(", ") || "Empty"}
- Pending Approvals (${pendingList.length}): ${pendingList.slice(0, 6).map((q) => `#${q.id} ${q.summary}`).join("; ") || "None"}

Classify "action" as ONE of:
- "approve_all": confirm all pending requests
- "approve_id": approve specific #ID (set targetId)
- "reject_id": reject specific #ID (set targetId)
- "add_inventory": owner wants to add/receive stock OR deduct/issue used stock (positive quantity for inward, negative quantity for outward/used/deduct; set itemName, quantity, unit, unitCost)
- "add_sale": owner wants to log/add a sale/bill (set partyName, amount, itemsSummary)
- "add_purchase": owner wants to log/add a purchase (set partyName, amount, itemsSummary)
- "add_staff_payment": owner wants to pay salary, advance, kharch/kharchi, overtime, or a Theka payment to an employee (set staffName, paymentType: "salary"|"kharch"|"overtime", amount, paymentMode: "CASH"|"UPI"|"BANK", paymentDate: "YYYY-MM-DD" if mentioned, thekaNo: "THK-003" if a Theka number like "3 no theka" is mentioned)
- "add_expense": owner wants to log a non-employee expense (set category, amount, description)
- "mark_attendance": owner wants to mark staff present/half_day/absent (set staffName or "ALL", attendanceStatus)
- "query_summary" or "general_command": owner is asking a question, Hinglish/English business summary, attendance summary, stock check, or greeting

Provide a crisp, friendly WhatsApp "replyText" using real numbers from Live Business Data.`
      );

      let replyMessage = ownerIntent.replyText || ownerIntent.replyMessage || "Command processed by Dammerz Business Management Application.";
      const loc = state.sites[0] || state.shops[0] || { id: 1, name: state.businessProfile?.companyName || "Main Location" };
      const isSimpleMode = state.businessProfile?.businessSize === "small_local";

      if (ownerIntent.action === "approve_id" && ownerIntent.targetId) {
        const exists = state.approvalQueue.some((q) => q.id === ownerIntent.targetId);
        if (exists) {
          const nextState = applyApprovalToState(state, ownerIntent.targetId, "approve");
          await saveWorkspaceState(workspaceId, nextState);
          replyMessage = `✅ Request #${ownerIntent.targetId} APPROVED & committed to Dammerz Business Management Application!`;
        } else {
          replyMessage = `⚠️ Request #${ownerIntent.targetId} was not found in your approval queue.`;
        }
      } else if (ownerIntent.action === "reject_id" && ownerIntent.targetId) {
        const exists = state.approvalQueue.some((q) => q.id === ownerIntent.targetId);
        if (exists) {
          const nextState = applyApprovalToState(state, ownerIntent.targetId, "reject");
          await saveWorkspaceState(workspaceId, nextState);
          replyMessage = `❌ Request #${ownerIntent.targetId} DECLINED.`;
        } else {
          replyMessage = `⚠️ Request #${ownerIntent.targetId} was not found in your approval queue.`;
        }
      } else if (ownerIntent.action === "approve_all") {
        const pendingIds = state.approvalQueue.filter((q) => q.status === "pending").map((q) => q.id);
        let nextState = state;
        for (const pid of pendingIds) {
          nextState = applyApprovalToState(nextState, pid, "approve");
        }
        await saveWorkspaceState(workspaceId, nextState);
        replyMessage = `✅ Batch Approved: ${pendingIds.length} pending request(s) committed!`;
      } else if (ownerIntent.action === "add_inventory" && ownerIntent.itemName) {
        const qty = Number(ownerIntent.quantity) || 1;
        const unitStr = ownerIntent.unit || "Units";
        const itemLower = ownerIntent.itemName.toLowerCase();
        const itemTokens = itemLower
          .split(/\s+/)
          .filter(
            (t) =>
              t.length > 2 &&
              !["bags", "tons", "inward", "outward", "received", "units", "pcs", "boxes", "stock"].includes(t)
          );
        let existingIdx = -1;
        let bestScore = 0;
        state.inventory.forEach((i, iIdx) => {
          const nLower = i.name.toLowerCase();
          let sc = nLower === itemLower || nLower.includes(itemLower) ? 100 : 0;
          for (const tok of itemTokens) {
            if (nLower.includes(tok)) sc += 10;
          }
          if (sc > bestScore) {
            bestScore = sc;
            existingIdx = iIdx;
          }
        });
        const nextInventory = [...state.inventory];
        let newTotal = Math.max(0, qty);
        if (existingIdx >= 0) {
          const target = nextInventory[existingIdx];
          newTotal = Math.max(0, target.currentStock + qty);
          nextInventory[existingIdx] = {
            ...target,
            currentStock: newTotal,
            status: computeStockStatus(newTotal, target.minThreshold),
          };
        } else {
          const absQty = Math.max(0, qty);
          const minThr = Math.max(10, Math.round(absQty * 0.2));
          nextInventory.unshift({
            id: Date.now(),
            siteId: loc.id,
            siteName: loc.name,
            name: ownerIntent.itemName,
            category: itemLower.includes("steel") ? "Steel" : itemLower.includes("cement") ? "Cement" : "General Store",
            unit: unitStr,
            currentStock: absQty,
            minThreshold: minThr,
            unitCost: Number(ownerIntent.unitCost) || 400,
            status: computeStockStatus(absQty, minThr),
          });
        }
        await saveWorkspaceState(workspaceId, { ...state, inventory: nextInventory });
        const deltaLabel = qty < 0 ? `${qty}` : `+${qty}`;
        replyMessage = `📦 *Stock Updated!*\n${deltaLabel} ${unitStr} of *${ownerIntent.itemName}* at ${loc.name}.\nNew Stock: *${newTotal} ${unitStr}*`;
      } else if (ownerIntent.action === "add_sale" && (ownerIntent.amount || ownerIntent.itemsSummary)) {
        const totalAmt = Number(ownerIntent.amount) || 0;
        const gstAmt = isSimpleMode ? 0 : Math.round(totalAmt * (18 / 118));
        const baseAmt = totalAmt - gstAmt;
        const invNum = `INV-${String(Date.now()).slice(-4)}`;
        const newSale = {
          id: Date.now(),
          siteId: loc.id,
          siteName: loc.name,
          invoiceNumber: invNum,
          clientName: ownerIntent.partyName || "Walk-in / WhatsApp Customer",
          amount: baseAmt,
          taxGst: gstAmt,
          totalAmount: totalAmt,
          paymentStatus: "paid" as const,
          dueDate: new Date().toISOString().split("T")[0],
        };
        await saveWorkspaceState(workspaceId, { ...state, sales: [newSale, ...state.sales] });
        replyMessage = `💰 *Sale Logged!*\nInvoice: *${invNum}*\nCustomer: ${newSale.clientName}\nAmount: *₹${totalAmt.toLocaleString("en-IN")}*\nSynced to Dammerz Business Management Application!`;
      } else if (ownerIntent.action === "add_purchase" && (ownerIntent.amount || ownerIntent.itemsSummary)) {
        const totalAmt = Number(ownerIntent.amount) || 0;
        const poNum = `PO-${String(Date.now()).slice(-4)}`;
        const newPurchase = {
          id: Date.now(),
          siteId: loc.id,
          siteName: loc.name,
          poNumber: poNum,
          vendorName: ownerIntent.partyName || "Supplier",
          vendorGstin: "",
          itemsSummary: ownerIntent.itemsSummary || "Materials via WhatsApp",
          totalAmount: totalAmt,
          paymentStatus: "pending" as const,
          deliveryStatus: "delivered" as const,
        };
        await saveWorkspaceState(workspaceId, { ...state, purchases: [newPurchase, ...state.purchases] });
        replyMessage = `🛒 *Purchase Logged!*\nPO: *${poNum}*\nVendor: ${newPurchase.vendorName}\nAmount: *₹${totalAmt.toLocaleString("en-IN")}*\nSynced to Dammerz Business Management Application!`;
      } else if (ownerIntent.action === "add_staff_payment" && ownerIntent.amount) {
        const amt = Math.abs(Number(ownerIntent.amount) || 0);
        if (amt > 0) {
          const pType = ownerIntent.paymentType || "salary";
          const pMode = ownerIntent.paymentMode || "CASH";
          const pDate =
            ownerIntent.paymentDate && /^\d{4}-\d{2}-\d{2}$/.test(ownerIntent.paymentDate)
              ? ownerIntent.paymentDate
              : extractDateFromText(text, new Date().toISOString().split("T")[0]).date;
          const dateLbl = formatLedgerDate(pDate);
          const synthId = Date.now() + 98;
          const synthItem = {
            id: synthId,
            entityType: "staff_payment" as const,
            siteId: loc.id,
            siteName: loc.name,
            submitterName: "Owner",
            submitterRole: "Owner",
            rawAiInput: text,
            summary: `${dateLbl} · ${pType.toUpperCase()}: ₹${amt.toLocaleString("en-IN")} to ${ownerIntent.staffName || "Staff"} (${pMode})`,
            details: {
              staffName: ownerIntent.staffName || "",
              paymentType: pType,
              amount: amt,
              totalAmount: amt,
              paymentMode: pMode,
              paymentDate: pDate,
              ...(ownerIntent.thekaNo ? { thekaNo: ownerIntent.thekaNo } : {}),
              note: text,
            },
            aiConfidence: 0.96,
            status: "approved" as const,
            timestamp: "Just now",
          };
          const nextState = applyApprovalToState(
            { ...state, approvalQueue: [synthItem, ...state.approvalQueue] },
            synthId,
            "approve"
          );
          await saveWorkspaceState(workspaceId, nextState);
          replyMessage = `💸 *Staff ${pType === "kharch" ? "Kharch / Advance" : pType === "overtime" ? "Overtime" : "Salary"} Logged!*\nDate: *${dateLbl}*\n₹${amt.toLocaleString("en-IN")} (${pMode}) for ${ownerIntent.staffName || "Staff"} saved.`;
        }
      } else if (ownerIntent.action === "add_expense" && ownerIntent.amount) {
        const amountNum = Number(ownerIntent.amount) || 0;
        if (amountNum > 0) {
          const synthId = Date.now() + 97;
          const synthItem = {
            id: synthId,
            entityType: "site_expense" as const,
            siteId: loc.id,
            siteName: loc.name,
            submitterName: "Owner",
            submitterRole: "Owner",
            rawAiInput: text,
            summary: `${ownerIntent.category || "Other Petty Expense"}: ₹${amountNum.toLocaleString("en-IN")}`,
            details: {
              category: ownerIntent.category || "Other Petty Expense",
              amount: amountNum,
              description: ownerIntent.description || ownerIntent.itemsSummary || text,
            },
            aiConfidence: 0.96,
            status: "approved" as const,
            timestamp: "Just now",
          };
          const nextState = applyApprovalToState(
            { ...state, approvalQueue: [synthItem, ...state.approvalQueue] },
            synthId,
            "approve"
          );
          await saveWorkspaceState(workspaceId, nextState);
          replyMessage = `🧾 *Expense Logged!*\n₹${amountNum.toLocaleString("en-IN")} saved at ${loc.name}.`;
        }
      } else if (ownerIntent.action === "mark_attendance" && ownerIntent.staffName) {
        const todayKey = new Date().toISOString().split("T")[0];
        const status = ownerIntent.attendanceStatus || "present";
        const targetLower = ownerIntent.staffName.trim().toLowerCase();
        const isAllStaff =
          targetLower === "all" ||
          /\b(all\s+staff|all\s+workers|all\s+team|sabhi|everyone)\b/i.test(targetLower);
        if (isAllStaff && state.staff.length > 0) {
          const updatedStaff = state.staff.map((s) => ({
            ...s,
            attendanceToday: status,
            attendanceLog: { ...(s.attendanceLog || {}), [todayKey]: status },
          }));
          await saveWorkspaceState(workspaceId, { ...state, staff: updatedStaff });
          replyMessage = `👷 *Attendance Marked for All Staff!*\nAll ${state.staff.length} team members marked *${status.toUpperCase()}* for today (${todayKey}).`;
        } else {
          const targetTokens = targetLower
            .replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "")
            .split(/\s+/)
            .filter((t) => t.length >= 3);
          const matched = state.staff.find((s) => {
            const sLower = s.name.toLowerCase();
            const sClean = sLower.replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "").trim();
            const sTokens = sClean.split(/\s+/).filter((t) => t.length >= 3);
            return (
              sLower.includes(targetLower) ||
              sClean.includes(targetLower) ||
              (sClean.length >= 3 && targetLower.includes(sClean)) ||
              targetTokens.some((tt) => sTokens.some((stTok) => stTok === tt || stTok.includes(tt)))
            );
          });
          if (matched) {
            const updatedStaff = state.staff.map((s) =>
              s.id === matched.id
                ? {
                    ...s,
                    attendanceToday: status,
                    attendanceLog: { ...(s.attendanceLog || {}), [todayKey]: status },
                  }
                : s
            );
            await saveWorkspaceState(workspaceId, { ...state, staff: updatedStaff });
            replyMessage = `👷 *Attendance Marked!*\n*${matched.name}* marked *${status.toUpperCase()}* for today (${todayKey}).`;
          } else {
            replyMessage = `⚠️ Could not find staff named "${ownerIntent.staffName}" in your Business Management Application.`;
          }
        }
      }

      await whatsappService.sendWhatsAppText(from, replyMessage);
      return NextResponse.json({ success: true, sender: "owner", ownerIntent, replyMessage });
    } else {
      const employeeIntent = await generateGeminiJson<EmployeeWhatsAppIntent>(
        `Analyze this WhatsApp update from an Employee/Site Staff (${contactName}). Input: "${text}".
CatalogItems: "${state.inventory.map((i) => i.name).filter(Boolean).slice(0, 35).join(" | ")}"
StaffList: "${state.staff.map((s) => s.name).filter(Boolean).slice(0, 35).join(" | ")}"
Classify entityType as "inventory_log", "attendance", "staff_payment", "staff_theka", "daily_progress", "purchase_order", "sales", or "site_expense", extract structured details (item, quantity, unit, type, totalAmount, amount, paymentType, paymentMode, staffName, thekaNo, dayOfMonth, attendanceStatus), and write a 1-line summary for Owner approval.`
      );

      const queuedId = Math.floor(1000 + Math.random() * 9000);
      const loc = state.sites[0] || state.shops[0] || { id: 1, name: "Main Location" };

      const newQueueItem = {
        id: queuedId,
        entityType: employeeIntent.entityType || "daily_progress",
        siteId: loc.id,
        siteName: loc.name,
        submitterName: contactName,
        submitterRole: "WHATSAPP STAFF",
        rawAiInput: text,
        summary: employeeIntent.summary || text,
        details: employeeIntent.extractedDetails || {},
        aiConfidence: employeeIntent.confidence || 0.94,
        status: "pending" as const,
        timestamp: "Just now",
      };

      await saveWorkspaceState(workspaceId, {
        ...state,
        approvalQueue: [newQueueItem, ...state.approvalQueue],
      });

      await Promise.race([
        whatsappService
          .sendPendingApprovalNotification(
            queuedId,
            loc.name,
            contactName,
            newQueueItem.summary,
            state.businessProfile?.phone
          )
          .catch(() => false),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
      ]);

      const staffReply = `✅ *Dammerz*: Your update has been logged (#${queuedId}: ${newQueueItem.summary}) and sent to the Owner for approval.`;
      await whatsappService.sendWhatsAppText(from, staffReply);
      return NextResponse.json({ success: true, sender: "employee", employeeIntent, queuedId });
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
