import {
  computeStockStatus,
  extractDateFromText,
  extractThekaNoFromText,
  getNextThekaNo,
  type MockState,
  type PurchaseLineItem,
} from "@/lib/data/mock-db";
export { computeStockStatus };
import {
  adjustStockWithBatches,
  applyPurchaseRestock,
  deductStockWithBatches,
  derivePurchaseCategory,
  getNextPoNumber,
} from "@/lib/dashboard/purchase-stock-helpers";
import {
  computeGstBreakdown,
  extractGstRatePct,
  extractGstinNumber,
  matchInventoryItem,
  matchStaffByName,
} from "@/lib/ai/command-parsers";

export function generateUniqueId(seedOffset = 0): number {
  return Date.now() * 100 + ((Math.floor(Math.random() * 90) + seedOffset) % 100);
}

/**
 * Shared Pure State Transition for Approving or Rejecting an ApprovalQueue item.
 * Used cleanly across Browser Owner Queue, /api/approvals, and WhatsApp Webhook commands.
 */
export function applyApprovalToState(
  prev: MockState,
  id: number,
  action: "approve" | "reject",
  overrideItem?: MockState["approvalQueue"][0]
): MockState {
  const itemToApprove =
    overrideItem || prev.approvalQueue.find((q) => q.id === id);
  if (!itemToApprove) return prev;

  const updatedQueue = prev.approvalQueue.map((item) =>
    item.id === id
      ? {
          ...(overrideItem || item),
          status: action === "approve" ? ("approved" as const) : ("rejected" as const),
        }
      : item
  );

  if (action !== "approve") {
    return {
      ...prev,
      approvalQueue: updatedQueue,
    };
  }

  const todayIsoDate = new Date().toISOString().split("T")[0];
  const currentYearMonth = todayIsoDate.slice(0, 7);
  const isSimpleMode = prev.businessProfile?.businessSize === "small_local";

  let updatedInventory = prev.inventory;
  let updatedStaff = prev.staff;
  let updatedSales = prev.sales;
  let updatedPurchases = prev.purchases;
  let updatedDpr = prev.dailyReports;
  let updatedExpenses = prev.expenses || [];
  const details = (itemToApprove.details || {}) as Record<string, unknown>;

  if (itemToApprove.entityType === "inventory_log") {
    const rawText = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
    const qtyMatch = rawText.match(/\b(\d+(?:\.\d+)?)\b/);
    const qty = Number(details.quantity || details.qty || (qtyMatch ? qtyMatch[1] : 50)) || 50;
    const isOutward =
      String(details.type || "").toLowerCase() === "outward" ||
      /\b(outward|issued|used|dispatched|lag\s*gaya|nikala|nikaala|gaya|gaye|bika|biki|khatam|deduct|minus|remove)\b/i.test(rawText);
    const itemNameRaw = String(
      details.item || details.itemName || details.material || itemToApprove.summary || "Material Item"
    ).trim();
    const itemTokens = itemNameRaw
      .toLowerCase()
      .split(/\s+/)
      .filter(
        (t) =>
          t.length > 2 &&
          ![
            "bags",
            "tons",
            "inward",
            "outward",
            "received",
            "from",
            "pcs",
            "pieces",
            "boxes",
            "cartons",
            "units",
            "packets",
            "liters",
            "deduct",
            "remove",
            "stock",
            "added",
            "update",
          ].includes(t)
      );

    const scoreItemMatch = (invName: string) => {
      const invNameLower = invName.toLowerCase();
      const rawLower = itemNameRaw.toLowerCase();
      let score = 0;
      if (rawLower && (invNameLower === rawLower || invNameLower.includes(rawLower))) {
        score += 100;
      }
      for (const tok of itemTokens) {
        if (invNameLower.includes(tok)) {
          score += 10;
        }
      }
      return score;
    };

    // Prefer best-scoring item at same siteId first, else best-scoring item overall
    let matchIdx = -1;
    let bestScore = 0;
    prev.inventory.forEach((inv, idx) => {
      const base = scoreItemMatch(inv.name);
      if (base > 0) {
        const siteBoost = inv.siteId === itemToApprove.siteId ? 5 : 0;
        const total = base + siteBoost;
        if (total > bestScore) {
          bestScore = total;
          matchIdx = idx;
        }
      }
    });

    const explicitInvDate = String(details.date || "").trim();
    const invDate = /^\d{4}-\d{2}-\d{2}$/.test(explicitInvDate)
      ? explicitInvDate
      : extractDateFromText(rawText, todayIsoDate).date;
    const incomingRate = Number(details.unitCost || 0) || undefined;

    if (matchIdx >= 0) {
      updatedInventory = prev.inventory.map((inv, idx) => {
        if (idx !== matchIdx) return inv;
        const nextUnitCost = incomingRate && incomingRate > 0 ? incomingRate : inv.unitCost;
        const withRate = { ...inv, unitCost: nextUnitCost };
        return adjustStockWithBatches(withRate, isOutward ? -qty : qty, invDate);
      });
    } else {
      const unitStr = String(
        details.unit ||
          (/\b(ton|tonne)/i.test(rawText)
            ? "Tons"
            : /\b(bag|bori)/i.test(rawText)
              ? "Bags"
              : /\b(kg|kilo)/i.test(rawText)
                ? "Kg"
                : /\b(ltr|liter|litre)/i.test(rawText)
                  ? "Liters"
                  : /\b(pc|piece|nag)/i.test(rawText)
                    ? "Pcs"
                    : /\b(box|peti)/i.test(rawText)
                      ? "Boxes"
                      : /\b(sqft|sq\.?\s*ft)/i.test(rawText)
                        ? "Sqft"
                        : /\b(meter|mtr)/i.test(rawText)
                          ? "Meters"
                          : /\b(packet|pkt)/i.test(rawText)
                            ? "Packets"
                            : /\b(roll)/i.test(rawText)
                              ? "Rolls"
                              : /\b(sheet)/i.test(rawText)
                                ? "Sheets"
                                : /\b(bundle)/i.test(rawText)
                                  ? "Bundles"
                                  : /\b(dozen)/i.test(rawText)
                                    ? "Dozen"
                                    : "Units")
      );
      const newStock = isOutward ? 0 : qty;
      const minThr = Math.max(10, Math.round(qty * 0.2));
      const newCost = Number(details.unitCost || 420);
      updatedInventory = [
        {
          id: generateUniqueId(1),
          siteId: itemToApprove.siteId,
          siteName: itemToApprove.siteName,
          name: itemNameRaw.length > 48 ? `${itemNameRaw.slice(0, 45)}...` : itemNameRaw,
          category: String(
            details.category ||
              (itemNameRaw.toLowerCase().includes("steel")
                ? "Steel"
                : itemNameRaw.toLowerCase().includes("cement")
                  ? "Cement"
                  : "General Store")
          ),
          unit: unitStr,
          currentStock: newStock,
          minThreshold: minThr,
          unitCost: newCost,
          lastRestocked: invDate,
          ...(newStock > 0
            ? {
                rateBatches: [
                  {
                    id: generateUniqueId(21),
                    date: invDate,
                    quantity: newStock,
                    unitCost: newCost,
                  },
                ],
              }
            : {}),
          status: computeStockStatus(newStock, minThr),
        },
        ...prev.inventory,
      ];
    }
  } else if (itemToApprove.entityType === "attendance") {
    const rawAndSummary = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`.toLowerCase();
    const statusFromDetails = String(details.attendanceStatus || "").toLowerCase();
    const targetStatus: "present" | "half_day" | "absent" =
      statusFromDetails === "absent" || /\b(absent|chutti|nahi aaya)\b/i.test(rawAndSummary)
        ? "absent"
        : statusFromDetails === "half_day" || /\b(half\s*day|aadha din)\b/i.test(rawAndSummary)
          ? "half_day"
          : "present";

    const explicitAttDate = String(details.attendanceDate || details.date || "").trim();
    const dayFromDetails = Number(details.dayOfMonth || 0);
    const dayRegexMatch = rawAndSummary.match(/(\d{1,2})\s*(?:tareek|tarikh|tareekh|date|th|st|nd|rd)/i);
    const parsedDay =
      dayFromDetails >= 1 && dayFromDetails <= 31
        ? dayFromDetails
        : dayRegexMatch
          ? Number(dayRegexMatch[1])
          : 0;
    const extractedAtt = extractDateFromText(rawAndSummary, todayIsoDate);
    const targetDateKey = /^\d{4}-\d{2}-\d{2}$/.test(explicitAttDate)
      ? explicitAttDate
      : extractedAtt.date !== todayIsoDate || extractedAtt.cleanedText !== rawAndSummary
        ? extractedAtt.date
        : parsedDay >= 1 && parsedDay <= 31
          ? `${currentYearMonth}-${String(parsedDay).padStart(2, "0")}`
          : todayIsoDate;

    const staffNameHint = String(details.staffName || "").trim().toLowerCase();
    const isMarkAll =
      staffNameHint === "all" ||
      /\b(all\s+staff|all\s+workers|all\s+team|all\s+employees|sabhi|everyone)\b/i.test(
        `${staffNameHint} ${rawAndSummary}`
      );

    const hintTokens = staffNameHint
      .replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "")
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    const matchesStaffMember = (stName: string) => {
      const stLower = stName.toLowerCase();
      const stClean = stLower.replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "").trim();
      const stTokens = stClean.split(/\s+/).filter((t) => t.length >= 3);

      if (
        staffNameHint &&
        (stLower.includes(staffNameHint) ||
          stClean.includes(staffNameHint) ||
          (stClean.length >= 3 && staffNameHint.includes(stClean)) ||
          hintTokens.some((ht) => stTokens.some((stTok) => stTok === ht || stTok.includes(ht))))
      ) {
        return true;
      }

      if (rawAndSummary.includes(stLower) || (stClean.length >= 3 && rawAndSummary.includes(stClean))) {
        return true;
      }
      return stTokens.some((stTok) => new RegExp(`\\b${stTok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawAndSummary));
    };

    if (isMarkAll && prev.staff.length > 0) {
      const hasSiteStaff = prev.staff.some((st) => st.siteId === itemToApprove.siteId);
      updatedStaff = prev.staff.map((st) =>
        !hasSiteStaff || st.siteId === itemToApprove.siteId
          ? {
              ...st,
              attendanceToday: targetDateKey === todayIsoDate ? targetStatus : st.attendanceToday || "unmarked",
              attendanceLog: {
                ...(st.attendanceLog || {}),
                [targetDateKey]: targetStatus,
              },
            }
          : st
      );
    } else {
      // Prefer same siteId match first, fallback to any site
      const matchedStaff =
        prev.staff.find((st) => st.siteId === itemToApprove.siteId && matchesStaffMember(st.name)) ||
        prev.staff.find((st) => matchesStaffMember(st.name));

      if (matchedStaff) {
        updatedStaff = prev.staff.map((st) =>
          st.id === matchedStaff.id
            ? {
                ...st,
                attendanceToday: targetDateKey === todayIsoDate ? targetStatus : st.attendanceToday || "unmarked",
                attendanceLog: {
                  ...(st.attendanceLog || {}),
                  [targetDateKey]: targetStatus,
                },
              }
            : st
        );
      } else {
        const presentCount = Number(details.presentCount || 1);
        updatedStaff = [
          {
            id: generateUniqueId(2),
            siteId: itemToApprove.siteId,
            siteName: itemToApprove.siteName,
            name: staffNameHint
              ? String(details.staffName)
              : `${String(details.trade || "Site Labor Gang")} (${presentCount} Present)`,
            roleType: "daily_labor" as const,
            trade: String(details.trade || "Mason / Helper"),
            phone: "",
            dailyWage: 650,
            attendanceToday: targetDateKey === todayIsoDate ? targetStatus : "unmarked",
            attendanceLog: { [targetDateKey]: targetStatus },
          },
          ...prev.staff,
        ];
      }
    }
  } else if (itemToApprove.entityType === "staff_create") {
    const empName = String(details.name || details.staffName || "").trim();
    if (empName) {
      const existing = matchStaffByName(prev.staff, empName);
      const exactExists =
        existing && existing.name.toLowerCase().trim() === empName.toLowerCase().trim();
      const sTypeRaw = String(details.salaryType || "daily_wage");
      const salaryType: "daily_wage" | "monthly" | "theka" =
        sTypeRaw === "monthly" || sTypeRaw === "theka" ? sTypeRaw : "daily_wage";
      const joinIso = /^\d{4}-\d{2}-\d{2}$/.test(String(details.joiningDate || ""))
        ? String(details.joiningDate)
        : todayIsoDate;
      const thekaAmt = Math.max(0, Number(details.thekaAmount || 0));

      if (!exactExists) {
        const roleType: "monthly_staff" | "daily_labor" | "contractor_team" =
          details.roleType === "monthly_staff" ||
          details.roleType === "contractor_team" ||
          details.roleType === "daily_labor"
            ? details.roleType
            : salaryType === "theka"
              ? "contractor_team"
              : salaryType === "monthly"
                ? "monthly_staff"
                : "daily_labor";

        const newMember: MockState["staff"][number] = {
          id: generateUniqueId(11),
          siteId: itemToApprove.siteId,
          siteName: itemToApprove.siteName,
          name: empName,
          roleType,
          trade: String(details.trade || "General Staff"),
          phone: String(details.phone || ""),
          joiningDate: joinIso,
          salaryType,
          dailyWage: Number(details.dailyWage || 0) || (salaryType === "daily_wage" ? 600 : 0),
          monthlySalary: Number(details.monthlySalary || 0) || (salaryType === "monthly" ? 15000 : 0),
          ...(salaryType === "theka" && thekaAmt > 0
            ? {
                thekaTitle: String(details.thekaTitle || "Contract Work"),
                thekaAmount: thekaAmt,
                thekaEntries: [
                  {
                    id: generateUniqueId(12),
                    thekaNo: "THK-001",
                    date: joinIso,
                    description: String(details.thekaTitle || "Contract Work"),
                    amount: thekaAmt,
                    status: "active" as const,
                  },
                ],
              }
            : {}),
          attendanceToday: "unmarked",
          attendanceLog: {},
        };
        updatedStaff = [newMember, ...prev.staff];
      }
    }
  } else if (itemToApprove.entityType === "sales") {
    const rawSaleText = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
    const billDateRaw = String(details.billDate || details.date || "").trim();
    const resolvedBillDate = /^\d{4}-\d{2}-\d{2}$/.test(billDateRaw)
      ? billDateRaw
      : extractDateFromText(rawSaleText, todayIsoDate).date;
    const dueDateRaw = String(details.dueDate || "").trim();
    const resolvedDueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueDateRaw)
      ? dueDateRaw
      : resolvedBillDate;

    const clientGstin =
      String(details.clientGstin || "").trim().toUpperCase() || extractGstinNumber(rawSaleText);
    const explicitRate =
      details.gstRatePct !== undefined && details.gstRatePct !== null
        ? Number(details.gstRatePct)
        : extractGstRatePct(rawSaleText);
    const gstRatePct =
      explicitRate !== undefined && Number.isFinite(explicitRate)
        ? explicitRate
        : clientGstin
          ? 18
          : isSimpleMode
            ? 0
            : 18;

    const hasBaseAndTotal =
      details.amount !== undefined &&
      details.totalAmount !== undefined &&
      details.taxGst !== undefined &&
      Number(details.totalAmount) > 0;

    const breakdown = hasBaseAndTotal
      ? {
          baseAmount: Math.max(0, Math.round(Number(details.amount))),
          taxGst: Math.max(0, Math.round(Number(details.taxGst))),
          totalAmount: Math.max(0, Math.round(Number(details.totalAmount))),
          gstRatePct,
        }
      : computeGstBreakdown(
          details.amount !== undefined && Number(details.amount) > 0 && details.totalAmount === undefined
            ? { baseAmount: Number(details.amount), gstRatePct }
            : { totalAmount: Number(details.totalAmount || details.amount || 5000), gstRatePct, inclusive: true }
        );

    const rawPayStatus = String(details.paymentStatus || "").toLowerCase();
    let paidAmt = Math.max(0, Math.round(Number(details.paidAmount || 0)));
    if (rawPayStatus === "paid" && paidAmt === 0) paidAmt = breakdown.totalAmount;
    const paymentStatus: "paid" | "partial" | "unpaid" =
      breakdown.totalAmount > 0 && paidAmt >= breakdown.totalAmount
        ? "paid"
        : paidAmt > 0 && paidAmt < breakdown.totalAmount
          ? "partial"
          : rawPayStatus === "paid"
            ? "paid"
            : "unpaid";

    const rawMode = String(details.paymentMode || "CASH").toUpperCase();
    const partialMode: "CASH" | "UPI" | "CARD" =
      rawMode === "UPI" || rawMode === "CARD" ? rawMode : "CASH";

    const lineItemsRaw = Array.isArray(details.lineItems)
      ? (details.lineItems as Array<{
          inventoryItemId?: number;
          name?: string;
          quantity?: number;
          unit?: string;
          unitPrice?: number;
        }>)
      : [];

    const normalizedLines: NonNullable<MockState["sales"][number]["lineItems"]> = [];
    for (const li of lineItemsRaw) {
      const qty = Math.max(0, Number(li.quantity || 0));
      const nm = String(li.name || "").trim();
      if (!nm || qty <= 0) continue;
      const matched =
        (li.inventoryItemId
          ? updatedInventory.find((inv) => inv.id === Number(li.inventoryItemId))
          : undefined) || matchInventoryItem(updatedInventory, nm);
      normalizedLines.push({
        inventoryItemId: matched?.id || 0,
        name: matched?.name || nm,
        quantity: qty,
        unit: li.unit || matched?.unit || "Pcs",
        unitPrice: Number(li.unitPrice || matched?.unitCost || 0),
      });
    }

    if (normalizedLines.length === 0 && details.item && Number(details.quantity || 0) > 0) {
      const q = Number(details.quantity);
      const itemNm = String(details.item);
      const matched = matchInventoryItem(updatedInventory, itemNm);
      normalizedLines.push({
        inventoryItemId: matched?.id || 0,
        name: matched?.name || itemNm,
        quantity: q,
        unit: String(details.unit || matched?.unit || "Pcs"),
        unitPrice: matched?.unitCost || (q > 0 ? Math.round(breakdown.baseAmount / q) : 0),
      });
    }

    if (normalizedLines.length > 0) {
      updatedInventory = updatedInventory.map((inv) => {
        const line = normalizedLines.find((l) => l.inventoryItemId > 0 && l.inventoryItemId === inv.id);
        return line ? deductStockWithBatches(inv, line.quantity) : inv;
      });
    }

    const paymentHistory =
      paidAmt > 0
        ? [
            {
              id: generateUniqueId(31),
              date: resolvedBillDate,
              amount: Math.min(breakdown.totalAmount, paidAmt),
              mode: partialMode,
              note: paymentStatus === "paid" ? "Full Bill Payment" : "Initial / Partial Payment",
            },
          ]
        : undefined;

    updatedSales = [
      {
        id: generateUniqueId(3),
        invoiceNumber: `INV-AI-${Math.floor(1000 + Math.random() * 9000)}`,
        siteId: itemToApprove.siteId,
        siteName: itemToApprove.siteName,
        clientName: String(details.clientName || "Customer"),
        ...(details.clientBusinessName ? { clientBusinessName: String(details.clientBusinessName) } : {}),
        ...(details.clientPhone ? { clientPhone: String(details.clientPhone) } : {}),
        ...(details.clientAddress ? { clientAddress: String(details.clientAddress) } : {}),
        ...(clientGstin ? { clientGstin } : {}),
        itemsSummary:
          String(details.itemsSummary || "") ||
          itemToApprove.summary ||
          "AI Chat Billed Items",
        ...(normalizedLines.length > 0 ? { lineItems: normalizedLines } : {}),
        gstRatePct: breakdown.gstRatePct,
        amount: breakdown.baseAmount,
        taxGst: breakdown.taxGst,
        totalAmount: breakdown.totalAmount,
        paymentStatus,
        ...(paidAmt > 0
          ? {
              paidAmount: Math.min(breakdown.totalAmount, paidAmt),
              partialMode,
              partialPaidDate: resolvedBillDate,
            }
          : {}),
        ...(paymentHistory ? { paymentHistory } : {}),
        billDate: resolvedBillDate,
        dueDate: resolvedDueDate,
      },
      ...prev.sales,
    ];
  } else if (itemToApprove.entityType === "purchase_order") {
    const rawPoText = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
    const purchaseDateRaw = String(details.purchaseDate || details.date || "").trim();
    const resolvedPoDate = /^\d{4}-\d{2}-\d{2}$/.test(purchaseDateRaw)
      ? purchaseDateRaw
      : extractDateFromText(rawPoText, todayIsoDate).date;
    const vendorName = String(details.vendorName || "Supplier");
    const vendorGstin =
      String(details.vendorGstin || "").trim().toUpperCase() || extractGstinNumber(rawPoText);
    const total = Math.max(0, Math.round(Number(details.totalAmount || 0)));
    const poNumber = getNextPoNumber(prev.purchases);

    const rawLines = Array.isArray(details.lineItems)
      ? (details.lineItems as Array<{
          inventoryItemId?: number;
          name?: string;
          category?: string;
          quantity?: number;
          unit?: string;
          unitCost?: number;
        }>)
      : [];

    const poLines: PurchaseLineItem[] = [];
    for (const li of rawLines) {
      const qty = Math.max(0, Number(li.quantity || 0));
      const nm = String(li.name || "").trim();
      if (!nm || qty <= 0) continue;
      let matched =
        (li.inventoryItemId
          ? updatedInventory.find((inv) => inv.id === Number(li.inventoryItemId))
          : undefined) || matchInventoryItem(updatedInventory, nm);
      if (!matched) {
        const newId = generateUniqueId(40 + poLines.length);
        const unitCost = Number(li.unitCost || 0) || (total > 0 ? Math.round(total / qty) : 0);
        const newItem: MockState["inventory"][number] = {
          id: newId,
          siteId: itemToApprove.siteId,
          siteName: itemToApprove.siteName,
          name: nm,
          category: String(li.category || details.category || "General Store"),
          unit: String(li.unit || "Pcs"),
          currentStock: 0,
          minThreshold: Math.max(5, Math.round(qty * 0.2)),
          unitCost,
          status: "critical",
        };
        updatedInventory = [newItem, ...updatedInventory];
        matched = newItem;
      }
      poLines.push({
        inventoryItemId: matched.id,
        name: matched.name,
        category: String(li.category || matched.category || details.category || "General Store"),
        quantity: qty,
        unit: String(li.unit || matched.unit || "Pcs"),
        unitCost: Number(li.unitCost || 0) || matched.unitCost || (total > 0 ? Math.round(total / qty) : 0),
        rateAction: "separate_batch",
      });
    }

    if (poLines.length === 0 && details.item && Number(details.quantity || 0) > 0) {
      const qty = Number(details.quantity);
      const itemNm = String(details.item);
      let matched = matchInventoryItem(updatedInventory, itemNm);
      const inferredCost =
        Number(details.unitCost || 0) ||
        matched?.unitCost ||
        (total > 0 && qty > 0 ? Math.round(total / qty) : 0);
      if (!matched) {
        const newId = generateUniqueId(45);
        const newItem: MockState["inventory"][number] = {
          id: newId,
          siteId: itemToApprove.siteId,
          siteName: itemToApprove.siteName,
          name: itemNm,
          category: String(details.category || "General Store"),
          unit: String(details.unit || "Pcs"),
          currentStock: 0,
          minThreshold: Math.max(5, Math.round(qty * 0.2)),
          unitCost: inferredCost,
          status: "critical",
        };
        updatedInventory = [newItem, ...updatedInventory];
        matched = newItem;
      }
      poLines.push({
        inventoryItemId: matched.id,
        name: matched.name,
        category: String(details.category || matched.category || "General Store"),
        quantity: qty,
        unit: String(details.unit || matched.unit || "Pcs"),
        unitCost: inferredCost,
        rateAction: "separate_batch",
      });
    }

    const computedTotal =
      total > 0
        ? total
        : Math.round(poLines.reduce((acc, l) => acc + l.quantity * l.unitCost, 0));

    const deliveryStatus: "ordered" | "in_transit" | "delivered" =
      details.deliveryStatus === "ordered" || details.deliveryStatus === "in_transit"
        ? details.deliveryStatus
        : "delivered";

    let restocked = false;
    if (deliveryStatus === "delivered" && poLines.length > 0) {
      const res = applyPurchaseRestock(updatedInventory, poLines, {
        purchaseDate: resolvedPoDate,
        poNumber,
        vendorName,
      });
      updatedInventory = res.nextInventory;
      restocked = res.totalUnitsAdded > 0;
    }

    let paidAmount = Math.max(0, Math.round(Number(details.paidAmount || 0)));
    const rawPayStatus = String(details.paymentStatus || "").toLowerCase();
    if (rawPayStatus === "paid" && paidAmount === 0) paidAmount = computedTotal;
    const paymentStatus: "paid" | "pending" | "advance_paid" =
      computedTotal > 0 && paidAmount >= computedTotal
        ? "paid"
        : paidAmount > 0
          ? "advance_paid"
          : "pending";
    const payModeRaw = String(details.paymentMode || "UPI").toUpperCase();
    const payMode: "UPI" | "CASH" | "BANK" =
      payModeRaw === "CASH" || payModeRaw === "BANK" ? payModeRaw : "UPI";

    updatedPurchases = [
      {
        id: generateUniqueId(4),
        poNumber,
        purchaseDate: resolvedPoDate,
        category: derivePurchaseCategory(poLines, String(details.category || "")),
        siteId: itemToApprove.siteId,
        siteName: itemToApprove.siteName,
        vendorName,
        vendorGstin,
        itemsSummary: String(details.itemsSummary || "") || itemToApprove.summary,
        ...(poLines.length > 0 ? { lineItems: poLines } : {}),
        totalAmount: computedTotal,
        ...(paidAmount > 0
          ? {
              paidAmount: Math.min(computedTotal, paidAmount),
              lastPaymentDate: resolvedPoDate,
              paymentHistory: [
                {
                  id: `PO-PAY-${generateUniqueId(49)}`,
                  date: resolvedPoDate,
                  amount: Math.min(computedTotal, paidAmount),
                  mode: payMode,
                  note: paymentStatus === "paid" ? "Full Payment" : "Advance / Partial",
                },
              ],
            }
          : {}),
        restocked,
        paymentStatus,
        deliveryStatus,
      },
      ...prev.purchases,
    ];
  } else if (itemToApprove.entityType === "daily_progress") {
    updatedDpr = [
      {
        id: generateUniqueId(5),
        siteId: itemToApprove.siteId,
        siteName: itemToApprove.siteName,
        date: todayIsoDate,
        weather: "Clear",
        laborCount: Number(details.laborCount || 20),
        machineryActive: "Standard Site Equipment",
        workCompleted: itemToApprove.summary,
        blockers: "None",
        engineerName: itemToApprove.submitterName,
        approvalStatus: "approved" as const,
      },
      ...prev.dailyReports,
    ];
  } else if (itemToApprove.entityType === "staff_theka") {
    const rawAndSummary = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
    const rawLower = rawAndSummary.toLowerCase();
    const { cleanedText: noDateText } = extractDateFromText(rawAndSummary, todayIsoDate);
    const { cleanedText: cleanForAmt } = extractThekaNoFromText(noDateText);
    const amt = Math.abs(
      Number(details.amount || details.totalAmount || cleanForAmt.match(/\b(\d[\d,]*)\b/)?.[1]?.replace(/,/g, "") || 0)
    );
    const staffNameHint = String(details.staffName || "").trim().toLowerCase();
    const hintTokens = staffNameHint
      .replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "")
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const matchesWorker = (stName: string) => {
      const stLower = stName.toLowerCase();
      const stClean = stLower.replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "").trim();
      const stTokens = stClean.split(/\s+/).filter((t) => t.length >= 3);
      if (
        staffNameHint &&
        (stLower.includes(staffNameHint) ||
          stClean.includes(staffNameHint) ||
          (stClean.length >= 3 && staffNameHint.includes(stClean)) ||
          hintTokens.some((ht) => stTokens.some((stTok) => stTok === ht || stTok.includes(ht))))
      ) {
        return true;
      }
      if (rawLower.includes(stLower) || (stClean.length >= 3 && rawLower.includes(stClean))) return true;
      return stTokens.some((stTok) =>
        new RegExp(`\\b${stTok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawLower)
      );
    };
    const matchedStaff =
      prev.staff.find((st) => st.siteId === itemToApprove.siteId && matchesWorker(st.name)) ||
      prev.staff.find((st) => matchesWorker(st.name));

    const explicitDate = String(details.thekaDate || details.date || "").trim();
    const resolvedDate = /^\d{4}-\d{2}-\d{2}$/.test(explicitDate)
      ? explicitDate
      : extractDateFromText(rawAndSummary, todayIsoDate).date;

    if (matchedStaff && amt > 0) {
      updatedStaff = prev.staff.map((st) => {
        if (st.id !== matchedStaff.id) return st;
        const nextNo = String(details.thekaNo || "").trim().toUpperCase() || getNextThekaNo(st);
        const newEntry = {
          id: generateUniqueId(8),
          thekaNo: nextNo,
          description: String(details.description || itemToApprove.summary || "New Theka").slice(0, 120),
          amount: amt,
          date: resolvedDate,
          status: "active" as const,
        };
        return {
          ...st,
          salaryType: "theka" as const,
          thekaEntries: [newEntry, ...(st.thekaEntries || [])],
        };
      });
    }
  } else if (itemToApprove.entityType === "staff_payment") {
    const rawAndSummary = `${itemToApprove.rawAiInput || ""} ${itemToApprove.summary || ""}`;
    const rawLower = rawAndSummary.toLowerCase();
    const { cleanedText: noDateText } = extractDateFromText(rawAndSummary, todayIsoDate);
    const extractedTheka = extractThekaNoFromText(noDateText);
    const explicitThekaRaw = String(details.thekaNo || "").trim();
    const explicitThekaParsed = explicitThekaRaw ? extractThekaNoFromText(explicitThekaRaw) : { thekaNo: null, thekaNum: null };
    const resolvedThekaNo = explicitThekaParsed.thekaNo || (/^THK-\d+$/i.test(explicitThekaRaw) ? explicitThekaRaw.toUpperCase() : extractedTheka.thekaNo);
    const resolvedThekaNum = explicitThekaParsed.thekaNum || extractedTheka.thekaNum;

    const amt = Math.abs(
      Number(details.amount || details.totalAmount || extractedTheka.cleanedText.match(/\b(\d[\d,]*)\b/)?.[1]?.replace(/,/g, "") || 0)
    );
    const rawType = String(details.paymentType || "").toLowerCase();
    const paymentType: "salary" | "kharch" | "overtime" =
      rawType === "kharch" ||
      rawType === "advance" ||
      /\b(kharch|kharchi|adv|advance|peshgi)\b/i.test(rawLower)
        ? "kharch"
        : rawType === "overtime" || /\b(overtime|ot|bhatta|bonus)\b/i.test(rawLower)
          ? "overtime"
          : "salary";
    const rawMode = String(details.paymentMode || "").toUpperCase();
    const paymentMode: "CASH" | "UPI" | "BANK" =
      rawMode === "UPI" || /\b(upi|gpay|phonepe|paytm)\b/i.test(rawLower)
        ? "UPI"
        : rawMode === "BANK" || /\b(bank|neft|imps|rtgs|account)\b/i.test(rawLower)
          ? "BANK"
          : "CASH";
    const staffNameHint = String(details.staffName || "").trim().toLowerCase();
    const hintTokens = staffNameHint
      .replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "")
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    const matchesPayee = (stName: string) => {
      const stLower = stName.toLowerCase();
      const stClean = stLower.replace(/^(?:er\.|mr\.|ms\.|shri)\s+/i, "").trim();
      const stTokens = stClean.split(/\s+/).filter((t) => t.length >= 3);
      if (
        staffNameHint &&
        (stLower.includes(staffNameHint) ||
          stClean.includes(staffNameHint) ||
          (stClean.length >= 3 && staffNameHint.includes(stClean)) ||
          hintTokens.some((ht) => stTokens.some((stTok) => stTok === ht || stTok.includes(ht))))
      ) {
        return true;
      }
      if (rawLower.includes(stLower) || (stClean.length >= 3 && rawLower.includes(stClean))) {
        return true;
      }
      return stTokens.some((stTok) =>
        new RegExp(`\\b${stTok.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawLower)
      );
    };

    const matchedStaff =
      prev.staff.find((st) => st.siteId === itemToApprove.siteId && matchesPayee(st.name)) ||
      prev.staff.find((st) => matchesPayee(st.name));

    const explicitDate = String(details.paymentDate || details.date || "").trim();
    const resolvedPaymentDate = /^\d{4}-\d{2}-\d{2}$/.test(explicitDate)
      ? explicitDate
      : extractDateFromText(rawAndSummary, todayIsoDate).date;

    if (matchedStaff && amt > 0) {
      const staffThekas = matchedStaff.thekaEntries || [];
      let matchedTheka =
        resolvedThekaNo
          ? staffThekas.find((t) => String(t.thekaNo || "").trim().toUpperCase() === resolvedThekaNo) ||
            (resolvedThekaNum
              ? staffThekas.find((t) => {
                  const m = String(t.thekaNo || "").match(/(\d+)\s*$/);
                  return m && Number(m[1]) === resolvedThekaNum;
                })
              : undefined)
          : undefined;
      if (!matchedTheka && resolvedThekaNum && staffThekas.length >= resolvedThekaNum) {
        const orderedAsc = [...staffThekas].sort((a, b) => (a.date || "").localeCompare(b.date || "") || a.id - b.id);
        matchedTheka = orderedAsc[resolvedThekaNum - 1];
      }
      if (!matchedTheka && details.thekaId) {
        matchedTheka = staffThekas.find((t) => String(t.id) === String(details.thekaId));
      }

      const thekaTag = matchedTheka
        ? `[${matchedTheka.thekaNo || resolvedThekaNo || "THEKA"} · ${matchedTheka.description}] `
        : resolvedThekaNo
          ? `[${resolvedThekaNo}] `
          : "";
      const baseNote = String(details.note || itemToApprove.summary || "AI Chat Entry").slice(0, 120);
      const finalNote = thekaTag && !baseNote.includes(thekaTag.trim()) ? `${thekaTag}${baseNote}`.slice(0, 160) : baseNote;

      const paymentEntry = {
        id: generateUniqueId(7),
        date: resolvedPaymentDate,
        type: paymentType,
        amount: amt,
        paymentMode,
        ...(matchedTheka ? { thekaId: matchedTheka.id } : {}),
        note: finalNote,
      };
      updatedStaff = prev.staff.map((st) => {
        if (st.id !== matchedStaff.id) return st;
        return {
          ...st,
          advancePaid: paymentType === "kharch" ? (st.advancePaid || 0) + amt : st.advancePaid,
          overtimePay: paymentType === "overtime" ? (st.overtimePay || 0) + amt : st.overtimePay,
          salaryPaid: paymentType === "salary" ? (st.salaryPaid || 0) + amt : st.salaryPaid,
          salaryPayments: [paymentEntry, ...(st.salaryPayments || [])],
        };
      });
    } else if (amt > 0) {
      const thekaSuffix = resolvedThekaNo ? ` (${resolvedThekaNo})` : "";
      updatedExpenses = [
        {
          id: generateUniqueId(6),
          title: `Staff ${paymentType === "kharch" ? "Kharch/Advance" : paymentType === "overtime" ? "Overtime" : "Salary"}${thekaSuffix}: ${String(details.staffName || itemToApprove.summary || "Employee")}`,
          category: "Staff Salary & Kharch",
          amount: amt,
          paymentMode,
          date: resolvedPaymentDate,
          branchName: itemToApprove.siteName,
        },
        ...updatedExpenses,
      ];
    }
  } else if (itemToApprove.entityType === "site_expense") {
    const amt = Number(details.totalAmount || details.amount || 1000);
    updatedExpenses = [
      {
        id: generateUniqueId(6),
        title: String(details.item || itemToApprove.summary || "Site Expense"),
        category: String(details.category || "Other Petty Expense"),
        amount: amt,
        paymentMode: "CASH" as const,
        date: todayIsoDate,
        branchName: itemToApprove.siteName,
      },
      ...updatedExpenses,
    ];
  }

  return {
    ...prev,
    approvalQueue: updatedQueue,
    inventory: updatedInventory,
    staff: updatedStaff,
    sales: updatedSales,
    purchases: updatedPurchases,
    dailyReports: updatedDpr,
    expenses: updatedExpenses,
  };
}
