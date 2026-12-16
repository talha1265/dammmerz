import type { MockState } from "@/lib/data/mock-db";

export function computeStockStatus(
  stock: number,
  threshold: number
): "healthy" | "low_stock" | "critical" {
  if (stock <= 0) return "critical";
  if (stock <= threshold) return "low_stock";
  return "healthy";
}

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
      /\b(outward|issued|used|dispatched|lag gaya|nikala)\b/i.test(rawText);
    const itemNameRaw = String(
      details.item || details.itemName || details.material || itemToApprove.summary || "Material Item"
    ).trim();
    const itemTokens = itemNameRaw
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 2 && !["bags", "tons", "inward", "outward", "received", "from"].includes(t));

    const matchesItemName = (invName: string) => {
      const invNameLower = invName.toLowerCase();
      return (
        invNameLower.includes(itemNameRaw.toLowerCase()) ||
        itemTokens.some((tok) => invNameLower.includes(tok))
      );
    };

    // Match same siteId first, only fall back to other location if none at target siteId
    let matchIdx = prev.inventory.findIndex(
      (inv) => inv.siteId === itemToApprove.siteId && matchesItemName(inv.name)
    );
    if (matchIdx < 0) {
      matchIdx = prev.inventory.findIndex((inv) => matchesItemName(inv.name));
    }

    if (matchIdx >= 0) {
      updatedInventory = prev.inventory.map((inv, idx) => {
        if (idx !== matchIdx) return inv;
        const nextStock = Math.max(0, inv.currentStock + (isOutward ? -qty : qty));
        return {
          ...inv,
          currentStock: nextStock,
          status: computeStockStatus(nextStock, inv.minThreshold),
        };
      });
    } else {
      const unitStr = String(
        details.unit ||
          (rawText.toLowerCase().includes("ton")
            ? "Tons"
            : rawText.toLowerCase().includes("bag")
              ? "Bags"
              : "Units")
      );
      const newStock = isOutward ? 0 : qty;
      const minThr = Math.max(10, Math.round(qty * 0.2));
      updatedInventory = [
        {
          id: generateUniqueId(1),
          siteId: itemToApprove.siteId,
          siteName: itemToApprove.siteName,
          name: itemNameRaw.length > 48 ? `${itemNameRaw.slice(0, 45)}...` : itemNameRaw,
          category: itemNameRaw.toLowerCase().includes("steel")
            ? "Steel"
            : itemNameRaw.toLowerCase().includes("cement")
              ? "Cement"
              : "General Store",
          unit: unitStr,
          currentStock: newStock,
          minThreshold: minThr,
          unitCost: Number(details.unitCost || 420),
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

    const dayFromDetails = Number(details.dayOfMonth || 0);
    const dayRegexMatch = rawAndSummary.match(/(\d{1,2})\s*(?:tareek|tarikh|tareekh|date|th|st|nd|rd)/i);
    const parsedDay =
      dayFromDetails >= 1 && dayFromDetails <= 31
        ? dayFromDetails
        : dayRegexMatch
          ? Number(dayRegexMatch[1])
          : 0;
    const targetDateKey =
      parsedDay >= 1 && parsedDay <= 31
        ? `${currentYearMonth}-${String(parsedDay).padStart(2, "0")}`
        : todayIsoDate;

    const staffNameHint = String(details.staffName || "").trim().toLowerCase();
    const matchedStaff = prev.staff.find((st) => {
      const stLower = st.name.toLowerCase();
      const stClean = stLower.replace(/^er\.\s*/i, "").trim();
      if (staffNameHint && (stLower.includes(staffNameHint) || staffNameHint.includes(stClean))) {
        return true;
      }
      return rawAndSummary.includes(stLower) || (stClean.length > 3 && rawAndSummary.includes(stClean));
    });

    if (matchedStaff) {
      updatedStaff = prev.staff.map((st) =>
        st.id === matchedStaff.id
          ? {
              ...st,
              attendanceToday: targetDateKey === todayIsoDate ? targetStatus : st.attendanceToday,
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
          attendanceToday: targetStatus,
          attendanceLog: { [targetDateKey]: targetStatus },
        },
        ...prev.staff,
      ];
    }
  } else if (itemToApprove.entityType === "sales") {
    const total = Number(details.totalAmount || 25000);
    const tax = isSimpleMode ? 0 : Math.round(total * (18 / 118));
    updatedSales = [
      {
        id: generateUniqueId(3),
        invoiceNumber: `INV-AI-${Math.floor(1000 + Math.random() * 9000)}`,
        siteId: itemToApprove.siteId,
        siteName: itemToApprove.siteName,
        clientName: String(details.clientName || "AI Logged Customer"),
        amount: total - tax,
        taxGst: tax,
        totalAmount: total,
        paymentStatus: "unpaid" as const,
        dueDate: todayIsoDate,
      },
      ...prev.sales,
    ];
  } else if (itemToApprove.entityType === "purchase_order") {
    const total = Number(details.totalAmount || 50000);
    updatedPurchases = [
      {
        id: generateUniqueId(4),
        poNumber: `PO-AI-${Math.floor(1000 + Math.random() * 9000)}`,
        siteId: itemToApprove.siteId,
        siteName: itemToApprove.siteName,
        vendorName: String(details.vendorName || "AI Logged Supplier"),
        vendorGstin: "",
        itemsSummary: itemToApprove.summary,
        totalAmount: total,
        paymentStatus: "pending" as const,
        deliveryStatus: "ordered" as const,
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
