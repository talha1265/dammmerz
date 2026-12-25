import { extractDateFromText, extractThekaNoFromText, getNextThekaNo, type MockState } from "@/lib/data/mock-db";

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
