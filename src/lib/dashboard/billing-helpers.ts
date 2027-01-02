import {
  type BillPaymentEntry,
  type MockState,
  computeStockStatus,
  getSaleCollectibleDue,
  getShopSaleCreditDue,
} from "@/lib/data/mock-db";
import { computeItemStockWorth } from "@/lib/dashboard/purchase-stock-helpers";

export interface BillPaymentLedgerRow {
  id: number;
  date: string;
  amount: number;
  mode: "CASH" | "UPI" | "CARD" | "BANK";
  note: string;
  runningPaid: number;
  runningDueAfter: number;
}

export interface BillPaymentLedgerResult {
  rows: BillPaymentLedgerRow[];
  totalAmount: number;
  totalPaid: number;
  balanceDue: number;
}

/**
 * Builds a chronological date-wise payment ledger ("what minus & what left") for
 * either a customer invoice/bill or a Counter POS bill, falling back cleanly for legacy bills.
 */
export function buildBillPaymentLedger(params: {
  totalAmount: number;
  paidAmount?: number;
  paymentHistory?: BillPaymentEntry[];
  billDate?: string;
  dueDate?: string;
  partialMode?: "CASH" | "UPI" | "CARD";
  partialPaidDate?: string;
  paymentStatus?: "paid" | "partial" | "unpaid";
  paymentMode?: "UPI" | "CASH" | "CARD" | "CREDIT";
  retentionHeld?: number;
  retentionReleased?: boolean;
  tdsDeducted?: number;
}): BillPaymentLedgerResult {
  const totalAmount = Math.max(0, Number(params.totalAmount) || 0);
  const retention = !params.retentionReleased ? Number(params.retentionHeld || 0) : 0;
  const tds = Number(params.tdsDeducted || 0);
  const netCollectible = Math.max(0, totalAmount - retention - tds);

  const isPaidInvoice = params.paymentStatus === "paid";
  const isPaidPos = params.paymentMode && params.paymentMode !== "CREDIT";
  const rawPaid =
    params.paidAmount !== undefined
      ? Math.max(0, Number(params.paidAmount) || 0)
      : isPaidInvoice || isPaidPos
        ? netCollectible
        : 0;

  let baseEntries: BillPaymentEntry[] = [];
  if (params.paymentHistory && params.paymentHistory.length > 0) {
    baseEntries = params.paymentHistory
      .filter((e) => (Number(e.amount) || 0) > 0)
      .map((e, idx) => ({
        id: e.id || idx + 1,
        date: e.date || params.partialPaidDate || params.billDate || params.dueDate || "",
        amount: Math.max(0, Number(e.amount) || 0),
        mode: e.mode || "CASH",
        note: e.note || "Payment received",
      }));
  }

  const historySum = baseEntries.reduce((acc, e) => acc + e.amount, 0);
  if (rawPaid > historySum) {
    const gap = Math.round(rawPaid - historySum);
    if (gap > 0) {
      const inferredMode: BillPaymentEntry["mode"] =
        params.paymentMode && params.paymentMode !== "CREDIT"
          ? params.paymentMode
          : params.partialMode || "CASH";
      baseEntries.push({
        id: Date.now() + 999,
        date: params.partialPaidDate || params.billDate || params.dueDate || "",
        amount: gap,
        mode: inferredMode,
        note: baseEntries.length === 0 ? (isPaidInvoice || isPaidPos ? "Bill payment" : "Paid now (Jama)") : "Settlement payment",
      });
    }
  }

  baseEntries.sort((a, b) => {
    const dc = (a.date || "").localeCompare(b.date || "");
    if (dc !== 0) return dc;
    return (a.id || 0) - (b.id || 0);
  });

  let runningPaid = 0;
  const rows: BillPaymentLedgerRow[] = baseEntries.map((e) => {
    runningPaid += e.amount;
    const runningDueAfter = Math.max(0, netCollectible - runningPaid);
    return {
      id: e.id,
      date: e.date || "-",
      amount: e.amount,
      mode: e.mode,
      note: e.note || "Payment",
      runningPaid,
      runningDueAfter,
    };
  });

  const totalPaid = Math.max(runningPaid, rawPaid);
  const balanceDue = Math.max(0, netCollectible - totalPaid);
  return { rows, totalAmount, totalPaid, balanceDue };
}

/**
 * Appends a dated payment installment to a Customer Invoice/Bill and updates status & summary fields.
 */
export function appendBillPaymentToSale(
  sale: MockState["sales"][number],
  payment: { amount: number; mode: "CASH" | "UPI" | "CARD" | "BANK"; date: string; note?: string }
): MockState["sales"][number] {
  const amt = Math.max(0, Number(payment.amount) || 0);
  if (amt <= 0) return sale;
  const prevPaid = Math.max(0, Number(sale.paidAmount) || 0);
  const prevHistory = sale.paymentHistory ? [...sale.paymentHistory] : [];
  if (prevHistory.length === 0 && prevPaid > 0) {
    prevHistory.push({
      id: sale.id + 1,
      date: sale.partialPaidDate || sale.billDate || sale.dueDate || payment.date,
      amount: prevPaid,
      mode: sale.partialMode || "CASH",
      note: "Previous paid",
    });
  }
  const nextEntry: BillPaymentEntry = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: payment.date,
    amount: amt,
    mode: payment.mode,
    note: payment.note || "Installment received",
  };
  const nextPaid = prevPaid + amt;
  const nextPartialMode: "CASH" | "UPI" | "CARD" =
    payment.mode === "BANK" ? "CARD" : payment.mode;
  const netCap = Math.max(
    0,
    sale.totalAmount - (!sale.retentionReleased ? sale.retentionHeld || 0 : 0) - (sale.tdsDeducted || 0)
  );
  const nextStatus: "paid" | "partial" | "unpaid" =
    nextPaid >= netCap ? "paid" : nextPaid > 0 ? "partial" : "unpaid";

  return {
    ...sale,
    paidAmount: Math.min(sale.totalAmount, nextPaid),
    partialMode: nextPartialMode,
    partialPaidDate: payment.date,
    paymentHistory: [...prevHistory, nextEntry],
    paymentStatus: nextStatus,
  };
}

/**
 * Appends a dated payment installment to a POS Counter Bill and updates mode & balance.
 */
export function appendBillPaymentToShopSale(
  bill: MockState["shopSales"][number],
  payment: { amount: number; mode: "CASH" | "UPI" | "CARD" | "BANK"; date: string; note?: string }
): MockState["shopSales"][number] {
  const amt = Math.max(0, Number(payment.amount) || 0);
  if (amt <= 0) return bill;
  const prevPaid = Math.max(0, Number(bill.paidAmount) || 0);
  const prevHistory = bill.paymentHistory ? [...bill.paymentHistory] : [];
  if (prevHistory.length === 0 && prevPaid > 0) {
    prevHistory.push({
      id: bill.id + 1,
      date: bill.partialPaidDate || bill.date || payment.date,
      amount: prevPaid,
      mode: bill.partialMode || (bill.paymentMode !== "CREDIT" ? bill.paymentMode : "CASH"),
      note: "Previous paid",
    });
  }
  const normalizedPosMode: "CASH" | "UPI" | "CARD" =
    payment.mode === "BANK" ? "CARD" : payment.mode;
  const nextEntry: BillPaymentEntry = {
    id: Date.now() + Math.floor(Math.random() * 1000),
    date: payment.date,
    amount: amt,
    mode: payment.mode,
    note: payment.note || "Installment received",
  };
  const nextPaid = prevPaid + amt;
  const settled = nextPaid >= bill.totalAmount;

  return {
    ...bill,
    paymentMode: settled ? normalizedPosMode : "CREDIT",
    paidAmount: Math.min(bill.totalAmount, nextPaid),
    partialMode: normalizedPosMode,
    partialPaidDate: payment.date,
    paymentHistory: [...prevHistory, nextEntry],
  };
}

/**
 * Restores deducted inventory stock when a bill with itemized lineItems is deleted or cancelled.
 */
export function restoreInventoryStock(
  inventory: MockState["inventory"],
  lineItems?: Array<{ inventoryItemId: number; quantity: number }>
): MockState["inventory"] {
  if (!lineItems || lineItems.length === 0) return inventory;
  const restoreMap = new Map<number, number>();
  for (const li of lineItems) {
    const qty = Math.max(0, Number(li.quantity) || 0);
    if (li.inventoryItemId && qty > 0) {
      restoreMap.set(li.inventoryItemId, (restoreMap.get(li.inventoryItemId) || 0) + qty);
    }
  }
  if (restoreMap.size === 0) return inventory;
  return inventory.map((item) => {
    const addBack = restoreMap.get(item.id);
    if (!addBack) return item;
    const nextQty = item.currentStock + addBack;
    return {
      ...item,
      currentStock: nextQty,
      status: computeStockStatus(nextQty, item.minThreshold),
    };
  });
}

/**
 * Scopes dashboard data to the active shop/warehouse branch or service site filter.
 */
export function filterBranchScopedState(
  data: MockState,
  filteredInventory: MockState["inventory"],
  activeProductBranch: { id: number; name: string } | null,
  activeServiceSite: { id: number; name: string } | null
): MockState {
  if (activeProductBranch) {
    return {
      ...data,
      inventory: filteredInventory,
      sales: data.sales.filter(
        (s) => s.siteId === activeProductBranch.id || s.siteName === activeProductBranch.name
      ),
      purchases: data.purchases.filter(
        (p) => p.siteId === activeProductBranch.id || p.siteName === activeProductBranch.name
      ),
      shopSales: (data.shopSales || []).filter(
        (b) => b.shopId === activeProductBranch.id || b.shopName === activeProductBranch.name
      ),
      customerOrders: (data.customerOrders || []).filter(
        (o) => o.shopId === activeProductBranch.id || o.shopName === activeProductBranch.name
      ),
      staff: data.staff.filter(
        (st) => st.siteId === activeProductBranch.id || st.siteName === activeProductBranch.name
      ),
      expenses: (data.expenses || []).filter(
        (ex) => !ex.branchName || ex.branchName === activeProductBranch.name
      ),
    };
  }
  if (activeServiceSite) {
    return {
      ...data,
      inventory: filteredInventory,
      sales: data.sales.filter(
        (s) => s.siteId === activeServiceSite.id || s.siteName === activeServiceSite.name
      ),
      purchases: data.purchases.filter(
        (p) => p.siteId === activeServiceSite.id || p.siteName === activeServiceSite.name
      ),
      dailyReports: data.dailyReports.filter(
        (r) => r.siteId === activeServiceSite.id || r.siteName === activeServiceSite.name
      ),
      staff: data.staff.filter(
        (st) => st.siteId === activeServiceSite.id || st.siteName === activeServiceSite.name
      ),
      expenses: (data.expenses || []).filter(
        (ex) => !ex.branchName || ex.branchName === activeServiceSite.name
      ),
    };
  }
  return data;
}

/**
 * Computes top-level revenue, GST, expense, inventory, receivable, and payable KPIs.
 */
export const STANDARD_GST_SLABS = [0, 5, 12, 18, 28] as const;

export function resolveEffectiveGstRatePct(params: {
  gstRatePct?: number;
  baseAmount: number;
  taxGst: number;
}): number {
  if (params.gstRatePct !== undefined && Number.isFinite(params.gstRatePct)) {
    return Math.max(0, Math.round(params.gstRatePct));
  }
  if (!params.taxGst || params.taxGst <= 0 || params.baseAmount <= 0) return 0;
  const rawPct = (params.taxGst / params.baseAmount) * 100;
  for (const slab of STANDARD_GST_SLABS) {
    if (Math.abs(rawPct - slab) <= 1.2) return slab;
  }
  return Math.round(rawPct);
}

export interface GstSlabSummaryRow {
  ratePct: number;
  label: string;
  docCount: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  totalGst: number;
  invoiceValue: number;
}

export interface GstReportSummary {
  slabRows: GstSlabSummaryRow[];
  totalDocs: number;
  nonGstCount: number;
  gstCount: number;
  nonGstTotalValue: number;
  gstTaxableValue: number;
  totalTaxableAll: number;
  totalOutputCgst: number;
  totalOutputSgst: number;
  totalOutputGst: number;
  totalInvoiceValue: number;
  totalPurchasesInr: number;
  estimatedInputGst: number;
  netGstPayable: number;
}

/**
 * Aggregates GST vs Non-GST (0%) sales across both Tax Invoices and POS Counter Bills
 * alongside estimated Input Tax Credit from vendor purchases for compliant reporting.
 */
export function computeGstReportSummary(
  sales: MockState["sales"] = [],
  shopSales: MockState["shopSales"] = [],
  purchases: MockState["purchases"] = []
): GstReportSummary {
  const buckets = new Map<number, GstSlabSummaryRow>();

  const getBucket = (rate: number): GstSlabSummaryRow => {
    const existing = buckets.get(rate);
    if (existing) return existing;
    const row: GstSlabSummaryRow = {
      ratePct: rate,
      label: rate === 0 ? "0% (Non-GST / Exempt)" : `${rate}% GST (${rate / 2}% + ${rate / 2}%)`,
      docCount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      totalGst: 0,
      invoiceValue: 0,
    };
    buckets.set(rate, row);
    return row;
  };

  // Always show 0% and 18% baseline rows so comparisons remain explicit even when empty
  getBucket(0);
  getBucket(18);

  const ingestDoc = (rate: number, base: number, tax: number, total: number) => {
    const b = getBucket(rate);
    const cgst = Math.round(tax / 2);
    const sgst = Math.max(0, tax - cgst);
    b.docCount += 1;
    b.taxableValue += Math.max(0, base);
    b.cgst += cgst;
    b.sgst += sgst;
    b.totalGst += Math.max(0, tax);
    b.invoiceValue += Math.max(0, total);
  };

  for (const s of sales) {
    const rate = resolveEffectiveGstRatePct({
      gstRatePct: s.gstRatePct,
      baseAmount: s.amount,
      taxGst: s.taxGst,
    });
    ingestDoc(rate, s.amount, s.taxGst, s.totalAmount);
  }

  for (const b of shopSales) {
    const base = Math.max(0, b.totalAmount - b.taxGst);
    const rate = resolveEffectiveGstRatePct({
      gstRatePct: b.gstRatePct,
      baseAmount: base,
      taxGst: b.taxGst,
    });
    ingestDoc(rate, base, b.taxGst, b.totalAmount);
  }

  const slabRows = Array.from(buckets.values()).sort((a, c) => a.ratePct - c.ratePct);
  const zeroRow = buckets.get(0)!;
  const totalDocs = slabRows.reduce((acc, r) => acc + r.docCount, 0);
  const totalTaxableAll = slabRows.reduce((acc, r) => acc + r.taxableValue, 0);
  const totalOutputCgst = slabRows.reduce((acc, r) => acc + r.cgst, 0);
  const totalOutputSgst = slabRows.reduce((acc, r) => acc + r.sgst, 0);
  const totalOutputGst = slabRows.reduce((acc, r) => acc + r.totalGst, 0);
  const totalInvoiceValue = slabRows.reduce((acc, r) => acc + r.invoiceValue, 0);

  const totalPurchasesInr = purchases.reduce((acc, p) => acc + (p.totalAmount || 0), 0);
  const estimatedInputGst = Math.round(totalPurchasesInr * (18 / 118));
  const netGstPayable = Math.max(0, totalOutputGst - estimatedInputGst);

  return {
    slabRows,
    totalDocs,
    nonGstCount: zeroRow.docCount,
    gstCount: Math.max(0, totalDocs - zeroRow.docCount),
    nonGstTotalValue: zeroRow.invoiceValue,
    gstTaxableValue: Math.max(0, totalTaxableAll - zeroRow.taxableValue),
    totalTaxableAll,
    totalOutputCgst,
    totalOutputSgst,
    totalOutputGst,
    totalInvoiceValue,
    totalPurchasesInr,
    estimatedInputGst,
    netGstPayable,
  };
}

export function computeBranchMetrics(
  scoped: MockState,
  allData: MockState
) {
  const pendingApprovalsCount = allData.approvalQueue.filter((a) => a.status === "pending").length;
  const totalSalesInr = scoped.sales.reduce((acc, s) => acc + s.totalAmount, 0);
  const totalSalesBaseInr = scoped.sales.reduce((acc, s) => acc + s.amount, 0);
  const invoiceGstInr = scoped.sales.reduce((acc, s) => acc + (s.taxGst || 0), 0);
  const posGstInr = (scoped.shopSales || []).reduce((acc, b) => acc + (b.taxGst || 0), 0);
  const totalSalesGstInr = invoiceGstInr + posGstInr;
  const totalPurchasesInr = scoped.purchases.reduce((acc, p) => acc + p.totalAmount, 0);
  const totalExpensesInr = (scoped.expenses || []).reduce((acc, e) => acc + e.amount, 0);
  const estimatedInputTaxGstInr = Math.round(totalPurchasesInr * (18 / 118));
  const netGstPayableInr = Math.max(0, totalSalesGstInr - estimatedInputTaxGstInr);
  const grossProfitInr = totalSalesInr - totalPurchasesInr - totalExpensesInr;
  const totalInventoryValuationInr = scoped.inventory.reduce((acc, i) => acc + computeItemStockWorth(i), 0);
  const totalDebtorsReceivablesInr = scoped.sales.reduce((acc, s) => acc + getSaleCollectibleDue(s), 0);
  const totalPosCreditReceivablesInr = (scoped.shopSales || []).reduce(
    (acc, b) => acc + getShopSaleCreditDue(b),
    0
  );
  const totalCreditorsPayablesInr = scoped.purchases
    .filter((p) => p.paymentStatus !== "paid")
    .reduce((acc, p) => acc + Math.max(0, p.totalAmount - (p.paidAmount || 0)), 0);
  const totalTdsDeductedInr = (allData.tdsRecords || []).reduce((acc, t) => acc + t.tdsAmount, 0);

  return {
    pendingApprovalsCount,
    totalSalesInr,
    totalSalesBaseInr,
    totalSalesGstInr,
    totalPurchasesInr,
    totalExpensesInr,
    estimatedInputTaxGstInr,
    netGstPayableInr,
    grossProfitInr,
    totalInventoryValuationInr,
    totalDebtorsReceivablesInr,
    totalPosCreditReceivablesInr,
    totalCreditorsPayablesInr,
    totalTdsDeductedInr,
  };
}

export type UnifiedBillItem =
  | {
      key: string;
      kind: "pos";
      id: number;
      billNo: string;
      date: string;
      dueDate: string;
      party: string;
      phone: string;
      branch: string;
      summary: string;
      total: number;
      paid: number;
      due: number;
      status: "paid" | "partial" | "udhar";
      modeLabel: string;
      partialPaidDate?: string;
      paymentCount: number;
      raw: MockState["shopSales"][0];
    }
  | {
      key: string;
      kind: "invoice";
      id: number;
      billNo: string;
      date: string;
      dueDate: string;
      party: string;
      phone: string;
      branch: string;
      summary: string;
      total: number;
      paid: number;
      due: number;
      status: "paid" | "partial" | "udhar";
      modeLabel: string;
      partialPaidDate?: string;
      paymentCount: number;
      raw: MockState["sales"][0];
    };

/**
 * Merges Counter POS bills and Customer/Credit bills into one newest-first list
 * so Overview and All Bills & History stay 100% consistent.
 */
export function buildUnifiedBillsList(
  shopSales: MockState["shopSales"] = [],
  sales: MockState["sales"] = []
): UnifiedBillItem[] {
  const items: UnifiedBillItem[] = [];

  for (const b of shopSales) {
    const due = getShopSaleCreditDue(b);
    const paid = Math.max(0, b.totalAmount - due);
    const status: "paid" | "partial" | "udhar" = due <= 0 ? "paid" : paid > 0 ? "partial" : "udhar";
    items.push({
      key: `pos-${b.id}`,
      kind: "pos",
      id: b.id,
      billNo: b.billNumber,
      date: b.date || "",
      dueDate: b.date || "",
      party: b.customerBusinessName || b.customerName || "Walk-In Customer",
      phone: b.customerPhone || "",
      branch: b.shopName || "Main Shop",
      summary: b.itemsSummary || "Counter sale",
      total: b.totalAmount,
      paid,
      due,
      status,
      modeLabel: b.paymentMode === "CREDIT" ? (paid > 0 ? b.partialMode || "CASH" : "UDHAR") : b.paymentMode,
      partialPaidDate: b.partialPaidDate,
      paymentCount: b.paymentHistory?.length || (paid > 0 ? 1 : 0),
      raw: b,
    });
  }

  for (const s of sales) {
    const due = getSaleCollectibleDue(s);
    const paid =
      s.paymentStatus === "paid" ? s.totalAmount : Math.max(0, Math.min(s.totalAmount, s.paidAmount || 0));
    const status: "paid" | "partial" | "udhar" =
      due <= 0 || s.paymentStatus === "paid" ? "paid" : paid > 0 ? "partial" : "udhar";
    items.push({
      key: `inv-${s.id}`,
      kind: "invoice",
      id: s.id,
      billNo: s.invoiceNumber,
      date: s.billDate || s.dueDate || "",
      dueDate: s.dueDate || "",
      party: s.clientBusinessName || s.clientName || "Customer",
      phone: s.clientPhone || "",
      branch: s.siteName || "Main Shop",
      summary: s.itemsSummary || s.workDescription || s.siteName || "Customer bill",
      total: s.totalAmount,
      paid,
      due,
      status,
      modeLabel: status === "paid" ? "PAID" : paid > 0 ? s.partialMode || "PARTIAL" : "UDHAR",
      partialPaidDate: s.partialPaidDate,
      paymentCount: s.paymentHistory?.length || (paid > 0 ? 1 : 0),
      raw: s,
    });
  }

  return items.sort((a, b) => {
    const dc = (b.date || "").localeCompare(a.date || "");
    if (dc !== 0) return dc;
    return b.id - a.id;
  });
}

/** Shared status pill styling for paid / partial / udhar bill badges. */
export function getBillStatusBadgeClasses(status: "paid" | "partial" | "udhar"): string {
  if (status === "paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "partial") return "bg-amber-50 text-amber-800 border-amber-300";
  return "bg-rose-50 text-rose-700 border-rose-200";
}

/** Formats date-wise payment ledger lines for WhatsApp bill messages. */
export function formatBillLedgerForWhatsApp(rows: BillPaymentLedgerRow[]): string {
  if (!rows || rows.length === 0) return "";
  return `\nPayments:\n${rows
    .map(
      (r) =>
        `• ${r.date}: ₹${r.amount.toLocaleString("en-IN")} (${r.mode}) → Left ₹${r.runningDueAfter.toLocaleString("en-IN")}`
    )
    .join("\n")}`;
}

/** Prints only `#crm-receipt-print-area` at its configured width (A4 / 80mm / 58mm). */
export function printReceiptArea(): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  document.body.classList.add("crm-printing-receipt");
  const cleanup = () => {
    document.body.classList.remove("crm-printing-receipt");
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  setTimeout(cleanup, 2500);
  window.print();
}

