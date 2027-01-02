import { formatLedgerDate, getShopSaleCreditDue, type MockState } from "@/lib/data/mock-db";
import { resolveEffectiveGstRatePct } from "@/lib/dashboard/billing-helpers";
import { computeItemStockWorth, getActiveRateBatches } from "@/lib/dashboard/purchase-stock-helpers";

export type CsvCellValue = string | number | boolean | null | undefined;

/**
 * Normalizes phone-like strings starting with '+' to avoid Excel formula evaluation,
 * while neutralizing OWASP CSV formula injection triggers (=, +, -, @, tab, CR).
 */
function sanitizeStringForSpreadsheet(raw: string): string {
  const normalized = raw.replace(/\r?\n/g, " ").trim();
  if (!normalized) return "";
  if (/^\+\d[\d\s\-()]{6,}$/.test(normalized)) {
    return normalized.slice(1).trim();
  }
  if (/^[=+\-@\t\r]/.test(normalized)) {
    return `'${normalized}`;
  }
  return normalized;
}

/**
 * Escapes a single cell according to RFC 4180 while keeping finite numbers unquoted for Excel sums.
 */
export function formatCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  const safe = sanitizeStringForSpreadsheet(String(value));
  if (!safe) return "";
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Builds an RFC 4180 CSV payload prefixed with a UTF-8 BOM for clean Excel / LibreOffice / Google Sheets rendering.
 */
export function buildCsvContent(headers: string[], rows: CsvCellValue[][]): string {
  const headerLine = headers.map((h) => formatCsvCell(h)).join(",");
  const dataLines = rows.map((row) => row.map((cell) => formatCsvCell(cell)).join(","));
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}

export function getCompanyFilePrefix(companyName?: string): string {
  const slug = (companyName || "Dammerz")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 24);
  return slug || "Dammerz";
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().split("T")[0];
}

/**
 * Downloads structured rows as a UTF-8 BOM CSV file using Blob URLs (handles #, Unicode, and large ledgers cleanly).
 */
export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: CsvCellValue[][]
): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;
  const csv = buildCsvContent(headers, rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/**
 * Exports combined or invoice-only sales ledger with CGST/SGST breakdown, collected amount, and pending dues.
 */
export function exportSalesLedgerCsv(
  data: MockState,
  options?: { includePosBills?: boolean; filenameSuffix?: string }
): { exportedCount: number; filename: string } | null {
  const includePos = options?.includePosBills ?? true;
  const posRows = includePos ? data.shopSales || [] : [];
  if (data.sales.length === 0 && posRows.length === 0) return null;

  const headers = [
    "Record Type",
    "Invoice / Bill Number",
    "Bill Date",
    "Due Date",
    "Customer / Client",
    "Phone",
    "Branch / Site",
    "Payment Mode / Status",
    "GST Slab (%)",
    "Base Amount (INR)",
    "CGST (INR)",
    "SGST (INR)",
    "Total GST (INR)",
    "Total Amount (INR)",
    "Collected (INR)",
    "Pending Due (INR)",
  ];

  const orders = data.customerOrders || [];
  let sumBase = 0;
  let sumCgst = 0;
  let sumSgst = 0;
  let sumGst = 0;
  let sumTotal = 0;
  let sumCollected = 0;
  let sumPending = 0;

  const rows: CsvCellValue[][] = [];

  data.sales.forEach((s) => {
    const matchedOrder = orders.find((o) => o.convertedToInvoice === s.invoiceNumber);
    const cgst = Math.round(s.taxGst / 2);
    const sgst = Math.max(0, s.taxGst - cgst);
    const slabPct = resolveEffectiveGstRatePct({
      gstRatePct: s.gstRatePct,
      baseAmount: s.amount,
      taxGst: s.taxGst,
    });
    const collected =
      s.paymentStatus === "paid" ? s.totalAmount : Math.min(s.totalAmount, s.paidAmount || 0);
    const pending = Math.max(0, s.totalAmount - collected);

    sumBase += s.amount;
    sumCgst += cgst;
    sumSgst += sgst;
    sumGst += s.taxGst;
    sumTotal += s.totalAmount;
    sumCollected += collected;
    sumPending += pending;

    rows.push([
      "Invoice / Credit Bill",
      s.invoiceNumber,
      s.billDate || s.dueDate,
      s.dueDate,
      s.clientBusinessName ? `${s.clientBusinessName} (${s.clientName})` : s.clientName,
      s.clientPhone || matchedOrder?.customerPhone || "",
      s.siteName,
      s.paymentStatus.toUpperCase(),
      slabPct,
      s.amount,
      cgst,
      sgst,
      s.taxGst,
      s.totalAmount,
      collected,
      pending,
    ]);
  });

  posRows.forEach((b) => {
    const base = Math.max(0, b.totalAmount - b.taxGst);
    const cgst = Math.round(b.taxGst / 2);
    const sgst = Math.max(0, b.taxGst - cgst);
    const slabPct = resolveEffectiveGstRatePct({
      gstRatePct: b.gstRatePct,
      baseAmount: base,
      taxGst: b.taxGst,
    });
    const isCredit = b.paymentMode === "CREDIT";
    const pending = getShopSaleCreditDue(b);
    const collected = Math.max(0, b.totalAmount - pending);
    const paidNow = isCredit ? Math.max(0, b.totalAmount - pending) : b.totalAmount;

    sumBase += base;
    sumCgst += cgst;
    sumSgst += sgst;
    sumGst += b.taxGst;
    sumTotal += b.totalAmount;
    sumCollected += collected;
    sumPending += pending;

    rows.push([
      "POS Counter Bill",
      b.billNumber,
      b.date,
      b.date,
      b.customerBusinessName ? `${b.customerBusinessName} (${b.customerName})` : b.customerName,
      b.customerPhone || "",
      b.shopName,
      isCredit ? (paidNow > 0 ? `PARTIAL (Paid ₹${paidNow}, Due ₹${pending})` : "CREDIT (PENDING)") : `${b.paymentMode} (PAID)`,
      base,
      cgst,
      sgst,
      b.taxGst,
      b.totalAmount,
      collected,
      pending,
    ]);
  });

  rows.push([
    "TOTAL",
    `${rows.length} Records`,
    "",
    "",
    "",
    "",
    "",
    "",
    sumBase,
    sumCgst,
    sumSgst,
    sumGst,
    sumTotal,
    sumCollected,
    sumPending,
  ]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const suffix = options?.filenameSuffix || "Sales_Ledger";
  const filename = `${prefix}_${suffix}_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: rows.length - 1, filename };
}

/**
 * Exports counter POS bills ledger with payment mode split and collection status.
 */
export function exportPosBillsCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const posRows = data.shopSales || [];
  if (posRows.length === 0) return null;

  const headers = [
    "Bill Number",
    "Date",
    "Shop / Counter",
    "Customer Name",
    "Phone",
    "Items Summary",
    "Payment Mode",
    "Taxable Base (INR)",
    "GST Tax (INR)",
    "Total Bill (INR)",
    "Status",
  ];

  let sumBase = 0;
  let sumGst = 0;
  let sumTotal = 0;

  const rows: CsvCellValue[][] = posRows.map((b) => {
    const base = Math.max(0, b.totalAmount - b.taxGst);
    sumBase += base;
    sumGst += b.taxGst;
    sumTotal += b.totalAmount;
    return [
      b.billNumber,
      b.date,
      b.shopName,
      b.customerName,
      b.customerPhone || "",
      b.itemsSummary,
      b.paymentMode,
      base,
      b.taxGst,
      b.totalAmount,
      b.paymentMode === "CREDIT"
        ? (getShopSaleCreditDue(b) < b.totalAmount
            ? `Partial (Paid ₹${Math.max(0, b.totalAmount - getShopSaleCreditDue(b))}, Due ₹${getShopSaleCreditDue(b)})`
            : "Credit / Pending")
        : "Paid",
    ];
  });

  rows.push(["TOTAL", `${posRows.length} Bills`, "", "", "", "", "", sumBase, sumGst, sumTotal, ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_POS_Bills_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: posRows.length, filename };
}

/**
 * Exports customer delivery orders book with channel, order lifecycle status, and billing links.
 */
export function exportCustomerOrdersCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const orders = data.customerOrders || [];
  if (orders.length === 0) return null;

  const headers = [
    "Order Number",
    "Order Date",
    "Delivery Date",
    "Customer Name",
    "Phone",
    "Delivery Address",
    "Branch / Store",
    "Channel",
    "Items Summary",
    "Qty",
    "Order Total (INR)",
    "Payment Status",
    "Delivery Stage",
    "Linked Invoice",
  ];

  let sumTotal = 0;
  const rows: CsvCellValue[][] = orders.map((o) => {
    if (o.orderStatus !== "cancelled") sumTotal += o.totalAmount;
    return [
      o.orderNumber,
      o.orderDate,
      o.deliveryDate || "",
      o.customerName,
      o.customerPhone || "",
      o.deliveryAddress || "",
      o.shopName,
      o.channel,
      o.itemsSummary,
      o.quantity ?? "",
      o.totalAmount,
      o.paymentStatus.toUpperCase(),
      o.orderStatus.replace("_", " ").toUpperCase(),
      o.convertedToInvoice || "",
    ];
  });

  rows.push(["TOTAL (Active Orders)", `${orders.length} Orders`, "", "", "", "", "", "", "", "", sumTotal, "", "", ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_Customer_Orders_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: orders.length, filename };
}

/**
 * Exports deduplicated Customer Khata / Directory showing business turnover and pending credit per customer.
 */
export function exportCustomerKhataCsv(
  customers: Array<{
    name: string;
    phone: string;
    address: string;
    txCount: number;
    totalSpent: number;
    udharDue: number;
    lastDate: string;
  }>,
  companyName?: string
): { exportedCount: number; filename: string } | null {
  if (customers.length === 0) return null;

  const headers = [
    "Customer / Party Name",
    "Phone",
    "Address",
    "Bills & Orders Count",
    "Total Business (INR)",
    "Collected / Settled (INR)",
    "Pending Receivable / Credit (INR)",
    "Last Activity Date",
  ];

  let sumTx = 0;
  let sumSpent = 0;
  let sumCollected = 0;
  let sumDue = 0;

  const rows: CsvCellValue[][] = customers.map((c) => {
    const collected = Math.max(0, c.totalSpent - c.udharDue);
    sumTx += c.txCount;
    sumSpent += c.totalSpent;
    sumCollected += collected;
    sumDue += c.udharDue;
    return [c.name, c.phone, c.address, c.txCount, c.totalSpent, collected, c.udharDue, c.lastDate];
  });

  rows.push(["TOTAL", `${customers.length} Customers`, "", sumTx, sumSpent, sumCollected, sumDue, ""]);

  const prefix = getCompanyFilePrefix(companyName);
  const filename = `${prefix}_Customer_Khata_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: customers.length, filename };
}

/**
 * Exports customer estimates and price quotations.
 */
export function exportQuotationsCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const quotes = data.quotations || [];
  if (quotes.length === 0) return null;

  const headers = [
    "Quote Number",
    "Created Date",
    "Valid Until",
    "Customer Name",
    "Phone",
    "Items Summary",
    "Qty",
    "Estimate Total (INR)",
    "Status",
    "Converted Bill / Order",
  ];

  let sumTotal = 0;
  const rows: CsvCellValue[][] = quotes.map((q) => {
    sumTotal += q.totalAmount;
    return [
      q.quoteNumber,
      q.createdDate,
      q.validUntil,
      q.customerName,
      q.customerPhone || "",
      q.itemsSummary,
      q.quantity ?? "",
      q.totalAmount,
      q.status.toUpperCase(),
      q.convertedToBill || "",
    ];
  });

  rows.push(["TOTAL", `${quotes.length} Quotes`, "", "", "", "", "", sumTotal, "", ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_Quotations_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: quotes.length, filename };
}

/**
 * Exports supplier purchase orders with paid amounts and pending creditor balances.
 */
export function exportPurchasesLedgerCsv(data: MockState): { exportedCount: number; filename: string } | null {
  if (data.purchases.length === 0) return null;

  const headers = [
    "PO Number",
    "Purchase Date",
    "Category",
    "Supplier / Vendor Name",
    "Vendor GSTIN",
    "Location / Site",
    "Materials Summary",
    "Total Amount (INR)",
    "Paid Amount (INR)",
    "Balance Payable (INR)",
    "Payment Status",
    "Last Payment Date",
    "Delivery Status",
  ];

  let sumTotal = 0;
  let sumPaid = 0;
  let sumBalance = 0;

  const sortedPurchases = [...data.purchases].sort(
    (a, b) => (b.purchaseDate || "").localeCompare(a.purchaseDate || "") || b.id - a.id
  );

  const rows: CsvCellValue[][] = sortedPurchases.map((p) => {
    const paid = p.paymentStatus === "paid" ? p.totalAmount : Math.min(p.totalAmount, p.paidAmount || 0);
    const balance = Math.max(0, p.totalAmount - paid);
    sumTotal += p.totalAmount;
    sumPaid += paid;
    sumBalance += balance;

    return [
      p.poNumber,
      p.purchaseDate || "",
      p.category || "",
      p.vendorName,
      p.vendorGstin || "",
      p.siteName,
      p.itemsSummary,
      p.totalAmount,
      paid,
      balance,
      p.paymentStatus.replace("_", " ").toUpperCase(),
      p.lastPaymentDate || "",
      p.deliveryStatus.replace("_", " ").toUpperCase(),
    ];
  });

  rows.push(["TOTAL", `${sortedPurchases.length} POs`, "", "", "", "", "", sumTotal, sumPaid, sumBalance, "", "", ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_Purchases_Ledger_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: data.purchases.length, filename };
}

/**
 * Exports CA/Indian GST-ready GSTR-1 sales tax register splitting CGST (9%) and SGST (9%).
 */
export function exportGstr1SummaryCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const posRows = data.shopSales || [];
  if (data.sales.length === 0 && posRows.length === 0) return null;

  const stateName = data.businessProfile?.state || "India";
  const headers = [
    "Supply Category",
    "Document Type",
    "Invoice / Bill Number",
    "Document Date",
    "Customer / Party",
    "Buyer GSTIN",
    "Place of Supply",
    "Location / Branch",
    "Tax Rate (%)",
    "Taxable Value (INR)",
    "CGST (INR)",
    "SGST (INR)",
    "Total GST (INR)",
    "Invoice Value (INR)",
    "Payment Status",
  ];

  let sumTaxable = 0;
  let sumCgst = 0;
  let sumSgst = 0;
  let sumGst = 0;
  let sumTotal = 0;
  const rows: CsvCellValue[][] = [];

  data.sales.forEach((s) => {
    const cgst = Math.round(s.taxGst / 2);
    const sgst = Math.max(0, s.taxGst - cgst);
    const rate = resolveEffectiveGstRatePct({
      gstRatePct: s.gstRatePct,
      baseAmount: s.amount,
      taxGst: s.taxGst,
    });
    sumTaxable += s.amount;
    sumCgst += cgst;
    sumSgst += sgst;
    sumGst += s.taxGst;
    sumTotal += s.totalAmount;

    rows.push([
      rate === 0 ? "Non-GST / Exempt Supply" : s.clientGstin ? "B2B Registered Supply" : "B2C / Credit Supply",
      rate === 0 ? "Sales Bill (0% Non-GST)" : "Tax Invoice",
      s.invoiceNumber,
      s.billDate || s.dueDate,
      s.clientBusinessName ? `${s.clientBusinessName} (${s.clientName})` : s.clientName,
      s.clientGstin || "",
      stateName,
      s.siteName,
      rate,
      s.amount,
      cgst,
      sgst,
      s.taxGst,
      s.totalAmount,
      s.paymentStatus.toUpperCase(),
    ]);
  });

  posRows.forEach((b) => {
    const base = Math.max(0, b.totalAmount - b.taxGst);
    const cgst = Math.round(b.taxGst / 2);
    const sgst = Math.max(0, b.taxGst - cgst);
    const rate = resolveEffectiveGstRatePct({
      gstRatePct: b.gstRatePct,
      baseAmount: base,
      taxGst: b.taxGst,
    });
    sumTaxable += base;
    sumCgst += cgst;
    sumSgst += sgst;
    sumGst += b.taxGst;
    sumTotal += b.totalAmount;

    rows.push([
      rate === 0 ? "POS Non-GST Supply" : b.customerGstin ? "POS B2B Supply" : "POS B2C Supply",
      `POS (${b.paymentMode})`,
      b.billNumber,
      b.date,
      b.customerBusinessName ? `${b.customerBusinessName} (${b.customerName})` : b.customerName,
      b.customerGstin || "",
      stateName,
      b.shopName,
      rate,
      base,
      cgst,
      sgst,
      b.taxGst,
      b.totalAmount,
      b.paymentMode === "CREDIT"
        ? (getShopSaleCreditDue(b) < b.totalAmount
            ? `PARTIAL (DUE ₹${getShopSaleCreditDue(b)})`
            : "UNPAID (CREDIT)")
        : "PAID",
    ]);
  });

  rows.push([
    "TOTAL",
    `${rows.length} Documents`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    sumTaxable,
    sumCgst,
    sumSgst,
    sumGst,
    sumTotal,
    "",
  ]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_GSTR1_Summary_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: rows.length - 1, filename };
}

/**
 * Exports stock items with HSN codes, batch details, thresholds, valuation, and stock status.
 */
export function exportStockRegisterCsv(
  items: MockState["inventory"],
  companyName?: string
): { exportedCount: number; filename: string } | null {
  if (items.length === 0) return null;

  const headers = [
    "Item Name",
    "Category",
    "Location / Godown",
    "HSN Code",
    "Batch / Lot No",
    "Available Stock",
    "Unit",
    "Min Alert Level",
    "Latest Rate per Unit (INR)",
    "Rate Batches (FIFO)",
    "Stock Valuation (INR)",
    "Last Restocked Date",
    "Stock Status",
  ];

  let sumQty = 0;
  let sumWorth = 0;

  const rows: CsvCellValue[][] = items.map((i) => {
    const worth = computeItemStockWorth(i);
    const batches = getActiveRateBatches(i);
    const batchText =
      batches.length > 1
        ? batches.map((b) => `${b.quantity} ${i.unit} @ ₹${b.unitCost} (${formatLedgerDate(b.date)})`).join(" | ")
        : `${i.currentStock} ${i.unit} @ ₹${i.unitCost}`;
    sumQty += i.currentStock;
    sumWorth += worth;
    const statusLabel =
      i.currentStock <= 0
        ? "Out of Stock"
        : i.currentStock <= i.minThreshold || i.status !== "healthy"
          ? "Low Stock"
          : "Healthy";

    return [
      i.name,
      i.category,
      i.warehouseName || i.siteName || "",
      i.hsnCode || "",
      i.batchNo || "",
      i.currentStock,
      i.unit,
      i.minThreshold,
      i.unitCost,
      batchText,
      worth,
      i.lastRestocked || "",
      statusLabel,
    ];
  });

  rows.push(["TOTAL", `${items.length} Items`, "", "", "", sumQty, "", "", "", "", sumWorth, "", ""]);

  const prefix = getCompanyFilePrefix(companyName);
  const filename = `${prefix}_Stock_Register_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: items.length, filename };
}

/**
 * Exports business expenses ledger with categories, modes, and total spend.
 */
export function exportExpensesCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const expenses = data.expenses || [];
  if (expenses.length === 0) return null;

  const headers = ["Date", "Expense Title / Particulars", "Category", "Branch / Location", "Payment Mode", "Amount (INR)", "Note"];
  let sumAmount = 0;

  const rows: CsvCellValue[][] = expenses.map((e) => {
    sumAmount += e.amount;
    return [e.date, e.title, e.category, e.branchName || "", e.paymentMode, e.amount, e.note || ""];
  });

  rows.push(["TOTAL", `${expenses.length} Expenses`, "", "", "", sumAmount, ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_Expenses_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: expenses.length, filename };
}

/**
 * Exports Tally-compatible accounting Day Book journal vouchers.
 */
export function exportDayBookCsv(data: MockState): { exportedCount: number; filename: string } | null {
  const vouchers = data.journalVouchers || [];
  if (vouchers.length === 0) return null;

  const headers = [
    "Voucher No",
    "Date",
    "Voucher Type",
    "Debit Account (Dr)",
    "Credit Account (Cr)",
    "Amount (INR)",
    "Narration",
    "Reference Doc",
  ];

  let sumAmount = 0;
  const rows: CsvCellValue[][] = vouchers.map((j) => {
    sumAmount += j.amount;
    return [j.voucherNo, j.date, j.type.toUpperCase(), j.debitAccount, j.creditAccount, j.amount, j.narration, j.referenceDoc || ""];
  });

  rows.push(["TOTAL", `${vouchers.length} Vouchers`, "", "", "", sumAmount, "", ""]);

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_Tally_DayBook_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: vouchers.length, filename };
}

/**
 * Exports monthly employee/worker attendance and present-basis earned payroll summary.
 */
export function exportStaffPayrollCsv(
  rowsInput: Array<{
    name: string;
    roleType: string;
    trade: string;
    siteName: string;
    phone: string;
    presentDays: number;
    halfDays: number;
    absentDays: number;
    effectiveDays: number;
    baseRateLabel: string;
    earnedSalary: number;
    overtimePay?: number;
    pfDeduction: number;
    advancePaid?: number;
    salaryPaid?: number;
    balanceDue?: number;
    advanceRecoveryDue?: number;
    lastPaymentDate?: string;
    netPayable: number;
  }>,
  yearMonth: string,
  companyName?: string
): { exportedCount: number; filename: string } | null {
  if (rowsInput.length === 0) return null;

  const headers = [
    "Staff / Labor Name",
    "Category",
    "Trade / Role",
    "Assigned Location",
    "Phone",
    "Month",
    "Present Days",
    "Half Days",
    "Absent Days",
    "Effective Paid Days",
    "Rate / Monthly Base",
    "Gross Earned (INR)",
    "Overtime (INR)",
    "PF Deduction (INR)",
    "Kharch / Advance (INR)",
    "Salary Paid (INR)",
    "Balance Left (INR)",
    "Advance Due Recoverable (INR)",
    "Last Payment Date",
  ];

  let sumEarned = 0;
  let sumOt = 0;
  let sumPf = 0;
  let sumAdvance = 0;
  let sumPaid = 0;
  let sumLeft = 0;
  let sumAdvRecovery = 0;

  const rows: CsvCellValue[][] = rowsInput.map((r) => {
    const ot = r.overtimePay || 0;
    const adv = r.advancePaid || 0;
    const paid = r.salaryPaid || 0;
    const rawBal = r.earnedSalary - r.pfDeduction - adv - paid;
    const balLeft = r.balanceDue !== undefined ? r.balanceDue : Math.max(0, rawBal);
    const advRec = r.advanceRecoveryDue !== undefined ? r.advanceRecoveryDue : Math.max(0, -rawBal);
    sumEarned += r.earnedSalary;
    sumOt += ot;
    sumPf += r.pfDeduction;
    sumAdvance += adv;
    sumPaid += paid;
    sumLeft += balLeft;
    sumAdvRecovery += advRec;
    return [
      r.name,
      r.roleType.replace("_", " ").toUpperCase(),
      r.trade,
      r.siteName,
      r.phone,
      yearMonth,
      r.presentDays,
      r.halfDays,
      r.absentDays,
      r.effectiveDays,
      r.baseRateLabel,
      r.earnedSalary,
      ot,
      r.pfDeduction,
      adv,
      paid,
      balLeft,
      advRec,
      r.lastPaymentDate || "",
    ];
  });

  rows.push([
    "TOTAL",
    `${rowsInput.length} Staff`,
    "",
    "",
    "",
    yearMonth,
    "",
    "",
    "",
    "",
    "",
    sumEarned,
    sumOt,
    sumPf,
    sumAdvance,
    sumPaid,
    sumLeft,
    sumAdvRecovery,
    "",
  ]);

  const prefix = getCompanyFilePrefix(companyName);
  const filename = `${prefix}_Payroll_Attendance_${yearMonth}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { exportedCount: rowsInput.length, filename };
}

/**
 * Exports complete P&L Financial Statement with summary metrics and branch/site profitability breakdown.
 */
export function exportProfitLossReportCsv(
  data: MockState,
  metrics: {
    invoiceSalesInr: number;
    posSalesInr: number;
    combinedSalesInr: number;
    purchasesInr: number;
    expensesInr: number;
    netProfitInr: number;
    receivablesInr: number;
    payablesInr: number;
    netGstPayableInr: number;
    inventoryWorthInr: number;
  }
): { filename: string } {
  const isProduct = data.businessProfile?.accountType === "product_based";
  const headers = ["Section", "Particulars / Branch / Site", "Category / Code", "Sales / Inflow (INR)", "Spend / Outflow (INR)", "Net / Balance (INR)"];
  const rows: CsvCellValue[][] = [
    ["P&L Summary", "Invoices & Credit Billing", "Revenue", metrics.invoiceSalesInr, 0, metrics.invoiceSalesInr],
    ...(isProduct ? [["P&L Summary", "POS Counter Sales", "Revenue", metrics.posSalesInr, 0, metrics.posSalesInr]] : []),
    ["P&L Summary", "Gross Turnover (Total Sales + POS)", "Subtotal", metrics.combinedSalesInr, 0, metrics.combinedSalesInr],
    ["P&L Summary", "Supplier Purchases (POs)", "Cost", 0, metrics.purchasesInr, -metrics.purchasesInr],
    ["P&L Summary", "Operating & Daily Expenses", "Cost", 0, metrics.expensesInr, -metrics.expensesInr],
    ["P&L Summary", "Net Profit / Margin", "Net Result", metrics.combinedSalesInr, metrics.purchasesInr + metrics.expensesInr, metrics.netProfitInr],
    ["Balance Sheet Snapshot", "Pending Customer Receivables", "Asset", metrics.receivablesInr, 0, metrics.receivablesInr],
    ["Balance Sheet Snapshot", "Pending Supplier Payables", "Liability", 0, metrics.payablesInr, metrics.payablesInr],
    ["Balance Sheet Snapshot", "Closing Stock Valuation", "Asset", metrics.inventoryWorthInr, 0, metrics.inventoryWorthInr],
    ["GST Compliance", "Net GST Output Liability (After Est. ITC)", "Tax", 0, metrics.netGstPayableInr, metrics.netGstPayableInr],
  ];

  if (isProduct) {
    (data.shops || []).forEach((shp) => {
      const posRev = (data.shopSales || []).filter((b) => b.shopId === shp.id).reduce((acc, b) => acc + b.totalAmount, 0);
      const invRev = data.sales.filter((s) => s.siteId === shp.id).reduce((acc, s) => acc + s.totalAmount, 0);
      const branchSales = posRev + invRev;
      const branchPurchases = data.purchases.filter((p) => p.siteId === shp.id).reduce((acc, p) => acc + p.totalAmount, 0);
      rows.push(["Branch Breakdown", shp.name, shp.code, branchSales, branchPurchases, branchSales - branchPurchases]);
    });
  } else {
    data.sites.forEach((site) => {
      const siteSales = data.sales.filter((s) => s.siteId === site.id).reduce((acc, s) => acc + s.totalAmount, 0);
      const sitePurchases = data.purchases.filter((p) => p.siteId === site.id).reduce((acc, p) => acc + p.totalAmount, 0);
      rows.push(["Site Breakdown", site.name, site.code, siteSales, sitePurchases, siteSales - sitePurchases]);
    });
  }

  const prefix = getCompanyFilePrefix(data.businessProfile?.companyName);
  const filename = `${prefix}_PnL_Report_${getTodayIsoDate()}.csv`;
  downloadCsvFile(filename, headers, rows);
  return { filename };
}
