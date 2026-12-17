"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  FileText,
  HardHat,
  Phone,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { MockState, UserRole, getSaleCollectibleDue } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { exportQuotationsCsv } from "@/lib/csv/export";
import { ModernSelect } from "@/components/ui/select";

export interface MidServiceSalesViewProps {
  data: MockState;
  userRole: UserRole;
  activeSiteName: string | null;
  onClearSiteFilter: () => void;
  totalSalesInr: number;
  totalDebtorsReceivablesInr: number;
  exportSalesCSV: () => void;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onPrefillNewSale: (opts: { clientName?: string; siteId?: string }) => void;
  onPrefillCustomerPayment: (customer: { name: string; phone?: string; dueAmount?: number }) => void;
  handleMarkSalePaid: (saleId: number) => void;
  handleReleaseRetention: (saleId: number) => void;
  handleDeleteSale: (saleId: number, invoiceNumber: string) => void;
  setSelectedInvoiceForBill: React.Dispatch<React.SetStateAction<MockState["sales"][0] | null>>;
  handleConvertQuotation: (quoteId: number, target: "order" | "sale" | "site") => void;
  showToast: (msg: string) => void;
}

function formatCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

function getOverdueDays(dueDateStr?: string): number {
  if (!dueDateStr) return 0;
  const dueMs = new Date(`${dueDateStr}T00:00:00`).getTime();
  if (Number.isNaN(dueMs)) return 0;
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const diffDays = Math.floor((todayMid - dueMs) / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
}

const BILL_TYPE_LABEL: Record<string, { label: string; cls: string }> = {
  ra_bill: { label: "RA Progress Bill", cls: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  milestone: { label: "Milestone Bill", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  amc: { label: "AMC / Retainer", cls: "bg-teal-50 text-teal-700 border-teal-200" },
  tax_invoice: { label: "GST Tax Invoice", cls: "bg-slate-100 text-slate-700 border-slate-200" },
};

export const MidServiceSalesView: React.FC<MidServiceSalesViewProps> = ({
  data,
  userRole,
  activeSiteName,
  onClearSiteFilter,
  totalSalesInr,
  totalDebtorsReceivablesInr,
  exportSalesCSV,
  setModalOpen,
  onPrefillNewSale,
  onPrefillCustomerPayment,
  handleMarkSalePaid,
  handleReleaseRetention,
  handleDeleteSale,
  setSelectedInvoiceForBill,
  handleConvertQuotation,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"invoices" | "clients" | "quotes">("invoices");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "overdue" | "paid" | "retention">("all");
  const [billTypeFilter, setBillTypeFilter] = useState<"all" | "tax_invoice" | "ra_bill" | "milestone" | "amc">("all");
  const [sortBy, setSortBy] = useState<"due_first" | "highest" | "newest">("due_first");
  const [showFlowGuide, setShowFlowGuide] = useState(true);
  const [inspectorSaleId, setInspectorSaleId] = useState<number | null>(null);

  const quotations = data.quotations || [];
  const salesReturns = (data.stockReturns || []).filter((r) => r.returnType === "sales_return");

  const stats = useMemo(() => {
    let overdueCount = 0;
    let overdueAmount = 0;
    let unpaidCount = 0;
    let retentionHeldTotal = 0;
    let retentionCount = 0;
    let tdsTotal = 0;

    for (const s of data.sales) {
      const due = getSaleCollectibleDue(s);
      if (s.paymentStatus !== "paid") {
        unpaidCount += 1;
        if (due > 0 && getOverdueDays(s.dueDate) > 0) {
          overdueCount += 1;
          overdueAmount += due;
        }
      }
      if ((s.retentionHeld || 0) > 0 && !s.retentionReleased) {
        retentionHeldTotal += s.retentionHeld || 0;
        retentionCount += 1;
      }
      tdsTotal += s.tdsDeducted || 0;
    }
    const collectedTotal = Math.max(0, totalSalesInr - totalDebtorsReceivablesInr - retentionHeldTotal - tdsTotal);
    return {
      overdueCount,
      overdueAmount,
      unpaidCount,
      retentionHeldTotal,
      retentionCount,
      tdsTotal,
      collectedTotal,
    };
  }, [data.sales, totalSalesInr, totalDebtorsReceivablesInr]);

  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.sales.filter((s) => {
      const due = getSaleCollectibleDue(s);
      const isOverdue = s.paymentStatus !== "paid" && due > 0 && getOverdueDays(s.dueDate) > 0;
      const hasHeldRet = (s.retentionHeld || 0) > 0 && !s.retentionReleased;

      if (statusFilter === "pending" && s.paymentStatus === "paid") return false;
      if (statusFilter === "overdue" && !isOverdue) return false;
      if (statusFilter === "paid" && s.paymentStatus !== "paid") return false;
      if (statusFilter === "retention" && !hasHeldRet) return false;

      if (billTypeFilter !== "all" && (s.billType || "tax_invoice") !== billTypeFilter) return false;

      if (!q) return true;
      return (
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.siteName.toLowerCase().includes(q) ||
        (s.workDescription || "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "due_first") {
        const aDue = a.paymentStatus === "paid" ? -1 : getSaleCollectibleDue(a);
        const bDue = b.paymentStatus === "paid" ? -1 : getSaleCollectibleDue(b);
        const aOv = a.paymentStatus !== "paid" ? getOverdueDays(a.dueDate) : -1;
        const bOv = b.paymentStatus !== "paid" ? getOverdueDays(b.dueDate) : -1;
        if ((aOv > 0) !== (bOv > 0)) return aOv > 0 ? -1 : 1;
        if ((a.paymentStatus !== "paid") !== (b.paymentStatus !== "paid")) {
          return a.paymentStatus !== "paid" ? -1 : 1;
        }
        return bDue - aDue;
      }
      if (sortBy === "highest") {
        return b.totalAmount - a.totalAmount;
      }
      return b.id - a.id;
    });
  }, [data.sales, searchQuery, statusFilter, billTypeFilter, sortBy]);

  // Client Directory auto-aggregated from Invoices, Quotes, and Project Sites
  const clientDirectory = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        phone: string;
        siteNames: string[];
        primarySiteId?: string;
        totalBilled: number;
        collected: number;
        pendingDue: number;
        retentionHeld: number;
        billCount: number;
        lastDueDate: string;
      }
    >();

    const ensure = (rawName: string) => {
      const clean = (rawName || "Client Account").trim();
      const key = clean.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: clean,
          phone: "",
          siteNames: [],
          totalBilled: 0,
          collected: 0,
          pendingDue: 0,
          retentionHeld: 0,
          billCount: 0,
          lastDueDate: "",
        };
        map.set(key, entry);
      }
      return entry;
    };

    for (const site of data.sites) {
      if (!site.clientName) continue;
      const entry = ensure(site.clientName);
      if (!entry.siteNames.includes(site.name)) entry.siteNames.push(site.name);
      if (!entry.primarySiteId) entry.primarySiteId = String(site.id);
    }

    for (const s of data.sales) {
      const entry = ensure(s.clientName);
      if (s.siteName && !entry.siteNames.includes(s.siteName)) entry.siteNames.push(s.siteName);
      if (!entry.primarySiteId && s.siteId) entry.primarySiteId = String(s.siteId);
      const due = getSaleCollectibleDue(s);
      const held = (s.retentionHeld || 0) > 0 && !s.retentionReleased ? s.retentionHeld || 0 : 0;
      const paid =
        s.paymentStatus === "paid"
          ? Math.max(0, s.totalAmount - held - (s.tdsDeducted || 0))
          : s.paidAmount || 0;
      entry.totalBilled += s.totalAmount;
      entry.collected += paid;
      entry.pendingDue += due;
      entry.retentionHeld += held;
      entry.billCount += 1;
      if (s.dueDate && (!entry.lastDueDate || s.dueDate > entry.lastDueDate)) {
        entry.lastDueDate = s.dueDate;
      }
    }

    for (const q of quotations) {
      const entry = ensure(q.customerName);
      if (!entry.phone && q.customerPhone) entry.phone = q.customerPhone;
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.siteNames.some((s) => s.toLowerCase().includes(q)))
      .sort((a, b) => b.pendingDue - a.pendingDue || b.totalBilled - a.totalBilled);
  }, [data.sites, data.sales, quotations, searchQuery]);

  const filteredQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quotations.filter(
      (item) =>
        !q ||
        item.quoteNumber.toLowerCase().includes(q) ||
        item.customerName.toLowerCase().includes(q) ||
        item.itemsSummary.toLowerCase().includes(q)
    );
  }, [quotations, searchQuery]);

  const inspectorSale = useMemo(
    () => (inspectorSaleId === null ? null : data.sales.find((s) => s.id === inspectorSaleId) || null),
    [inspectorSaleId, data.sales]
  );

  useEffect(() => {
    if (inspectorSaleId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectorSaleId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectorSaleId]);

  const handleExportContextCsv = () => {
    if (subTab === "quotes") {
      const res = exportQuotationsCsv(data);
      showToast(res ? `Exported ${res.exportedCount} quotations to CSV.` : "No quotations available to export.");
      return;
    }
    exportSalesCSV();
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 text-xs font-bold border border-indigo-200 mb-2">
            <Receipt className="w-3.5 h-3.5 text-indigo-600" />
            <span>Client Billing, Progress Bills &amp; Collections</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Client Bills &amp; Payments</h1>
          <p className="text-xs text-slate-500 mt-1">
            Raise GST / RA progress bills, track overdue client receivables &amp; retention holdbacks, and record receipts cleanly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSiteName && (
            <button
              type="button"
              onClick={onClearSiteFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Site: {activeSiteName}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFlowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            {showFlowGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{showFlowGuide ? "Hide Flow" : "How It Works"}</span>
          </button>
          <button
            type="button"
            onClick={handleExportContextCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>{subTab === "quotes" ? "Export Quotes CSV" : "Export Bills CSV"}</span>
          </button>
          {totalDebtorsReceivablesInr > 0 && (
            <button
              type="button"
              onClick={() => onPrefillCustomerPayment({ name: "", dueAmount: 0 })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("quotation")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>+ Quote</span>
          </button>
          <button
            type="button"
            onClick={() => onPrefillNewSale({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Generate Client Bill</span>
          </button>
        </div>
      </div>

      {/* Collapsible 3-Step Billing Lifecycle Strip */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Send Proposal / Quote</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Approve scope &amp; convert to Site or Bill</p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("quotation")}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] hover:bg-blue-100 shrink-0 cursor-pointer"
            >
              + Quote
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Raise Client / RA Bill</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Auto 18% GST, Retention holdback &amp; TDS</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillNewSale({})}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] hover:bg-indigo-100 shrink-0 cursor-pointer"
            >
              + Bill
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Collect &amp; Release Retention</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Log part payments &amp; WhatsApp reminders</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillCustomerPayment({ name: "", dueAmount: 0 })}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              + Collect
            </button>
          </div>
        </div>
      )}

      {/* 4-Card Interactive KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setSubTab("invoices");
            setStatusFilter("all");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Total Billed (Incl. GST)</span>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">{formatCompact(totalSalesInr)}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {data.sales.length} invoices · ₹{totalSalesInr.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("invoices");
            setStatusFilter("paid");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs space-y-1 hover:border-emerald-400 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-800">
            <span>Collected from Clients</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums">{formatCompact(stats.collectedTotal)}</p>
          <p className="text-[11px] text-emerald-700/80 truncate">
            {data.sales.filter((s) => s.paymentStatus === "paid").length} settled invoices
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("invoices");
            setStatusFilter(stats.overdueCount > 0 ? "overdue" : "pending");
          }}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs space-y-1 cursor-pointer ${
            stats.overdueCount > 0 ? "border-rose-200 hover:border-rose-400" : "border-amber-200 hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>Net Collectible Due</span>
            <Clock className={`w-3.5 h-3.5 ${stats.overdueCount > 0 ? "text-rose-600" : "text-amber-600"}`} />
          </div>
          <p className={`text-xl font-extrabold tabular-nums ${stats.overdueCount > 0 ? "text-rose-700" : "text-amber-700"}`}>
            {formatCompact(totalDebtorsReceivablesInr)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {stats.overdueCount > 0
              ? `${stats.overdueCount} Overdue (${formatCompact(stats.overdueAmount)}) · Click to view`
              : `${stats.unpaidCount} pending invoices`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("invoices");
            setStatusFilter("retention");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-indigo-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Retention Escrow &amp; TDS</span>
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <p className="text-xl font-extrabold text-indigo-700 tabular-nums">
            {formatCompact(stats.retentionHeldTotal)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {stats.retentionCount} held · TDS Credit {formatCompact(stats.tdsTotal)}
          </p>
        </button>
      </div>

      {/* Sub-Tabs & Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(
              [
                ["invoices", `1. Client Invoices (${data.sales.length})`],
                ["clients", `2. Client Directory (${clientDirectory.length})`],
                ["quotes", `3. Quotes & Adjustments (${quotations.length})`],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSubTab(k)}
                className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                  subTab === k ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice #, client, site, quote..."
              className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {subTab === "invoices" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "All Bills"],
                  ["pending", `Unpaid / Partial (${stats.unpaidCount})`],
                  ["overdue", `Overdue (${stats.overdueCount})`],
                  ["retention", `Retention Held (${stats.retentionCount})`],
                  ["paid", "Settled"],
                ] as const
              ).map(([sKey, sLbl]) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setStatusFilter(sKey)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    statusFilter === sKey
                      ? sKey === "overdue"
                        ? "bg-rose-600 text-white"
                        : "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {sLbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <ModernSelect
                value={billTypeFilter}
                onChange={(e) => setBillTypeFilter(e.target.value as typeof billTypeFilter)}
                searchable={false}
                containerClassName="w-auto"
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
              >
                <option value="all">All Bill Types</option>
                <option value="tax_invoice">GST Tax Invoice</option>
                <option value="ra_bill">RA Progress Bill</option>
                <option value="milestone">Milestone Bill</option>
                <option value="amc">AMC / Retainer</option>
              </ModernSelect>

              <ModernSelect
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                searchable={false}
                containerClassName="w-auto"
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
              >
                <option value="due_first">Sort: Overdue &amp; Due First</option>
                <option value="highest">Sort: Highest Amount</option>
                <option value="newest">Sort: Newest First</option>
              </ModernSelect>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: CLIENT INVOICES & RA PROGRESS BILLS                   */}
      {/* ============================================================ */}
      {subTab === "invoices" && (
        <>
          {filteredInvoices.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Receipt className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {data.sales.length === 0 ? "No Client Bills Created Yet" : "No Bills Match Current Filter"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Create GST tax invoices, running account (RA) milestone bills, or monthly AMC retainers for your clients.
              </p>
              <button
                type="button"
                onClick={() => (data.sales.length === 0 ? onPrefillNewSale({}) : setStatusFilter("all"))}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                {data.sales.length === 0 ? "+ Generate First Client Bill" : "Show All Bills"}
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {filteredInvoices.map((sale) => {
                  const netDue = getSaleCollectibleDue(sale);
                  const overdueDays = sale.paymentStatus !== "paid" ? getOverdueDays(sale.dueDate) : 0;
                  const typeMeta = BILL_TYPE_LABEL[sale.billType || "tax_invoice"] || BILL_TYPE_LABEL.tax_invoice;
                  return (
                    <div key={sale.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setInspectorSaleId(sale.id)}
                              className="font-mono font-bold text-slate-950 hover:text-blue-700 cursor-pointer"
                            >
                              {sale.invoiceNumber}
                            </button>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${typeMeta.cls}`}>
                              {typeMeta.label}
                            </span>
                          </div>
                          <h3 className="font-bold text-slate-950 text-sm mt-1">{sale.clientName}</h3>
                          <p className="text-[11px] text-slate-500">{sale.siteName}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border shrink-0 ${
                            sale.paymentStatus === "paid"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : overdueDays > 0
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {overdueDays > 0 ? `Overdue ${overdueDays}d` : sale.paymentStatus}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between pt-1">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Net Collectible Due</span>
                          <b className={`text-base tabular-nums ${netDue > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                            ₹{netDue.toLocaleString("en-IN")}
                          </b>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Gross Total (18% GST)</span>
                          <b className="text-slate-900 tabular-nums">₹{sale.totalAmount.toLocaleString("en-IN")}</b>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 font-bold">
                        <div className="flex items-center gap-1.5">
                          {sale.paymentStatus !== "paid" && (
                            <button
                              type="button"
                              onClick={() => onPrefillCustomerPayment({ name: sale.clientName, dueAmount: netDue })}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] cursor-pointer"
                            >
                              Record Payment
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedInvoiceForBill(sale)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] cursor-pointer"
                          >
                            Print
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectorSaleId(sale.id)}
                          className="text-blue-700 hover:underline text-[11px] cursor-pointer"
                        >
                          Inspect →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">Bill # &amp; Type</th>
                      <th className="px-5 py-3.5">Client &amp; Work Scope</th>
                      <th className="px-5 py-3.5">Project Site</th>
                      <th className="px-5 py-3.5 text-right">Gross Total</th>
                      <th className="px-5 py-3.5 text-right">Net Collectible Due</th>
                      <th className="px-5 py-3.5">Status / Due Date</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredInvoices.map((sale) => {
                      const netDue = getSaleCollectibleDue(sale);
                      const overdueDays = sale.paymentStatus !== "paid" ? getOverdueDays(sale.dueDate) : 0;
                      const typeMeta = BILL_TYPE_LABEL[sale.billType || "tax_invoice"] || BILL_TYPE_LABEL.tax_invoice;
                      const waReminder = `Hello ${sale.clientName}, gentle reminder for ${typeMeta.label} ${sale.invoiceNumber} (Net Due: ₹${netDue.toLocaleString("en-IN")}) for project ${sale.siteName}. - ${data.businessProfile?.companyName || "Dammerz"}`;

                      return (
                        <tr key={sale.id} className="hover:bg-slate-50/75 transition">
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setInspectorSaleId(sale.id)}
                              className="font-mono font-bold text-slate-950 hover:text-blue-700 cursor-pointer"
                            >
                              {sale.invoiceNumber}
                            </button>
                            <div className="mt-1">
                              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeMeta.cls}`}>
                                {typeMeta.label}
                              </span>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-950">{sale.clientName}</div>
                            {sale.workDescription && (
                              <div className="text-[11px] text-slate-500 max-w-[230px] truncate">{sale.workDescription}</div>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-slate-700">{sale.siteName}</td>

                          <td className="px-5 py-3.5 text-right tabular-nums">
                            <div className="font-bold text-slate-950">₹{sale.totalAmount.toLocaleString("en-IN")}</div>
                            <div className="text-[10px] text-slate-400">
                              Base ₹{sale.amount.toLocaleString("en-IN")} + GST ₹{sale.taxGst.toLocaleString("en-IN")}
                            </div>
                          </td>

                          <td className="px-5 py-3.5 text-right tabular-nums">
                            <div className={`font-extrabold ${netDue > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                              ₹{netDue.toLocaleString("en-IN")}
                            </div>
                            {((sale.retentionHeld || 0) > 0 || (sale.tdsDeducted || 0) > 0) && (
                              <div className="text-[10px] text-slate-500">
                                {(sale.retentionHeld || 0) > 0 && (
                                  <span className={sale.retentionReleased ? "text-emerald-700" : "text-indigo-700"}>
                                    {sale.retentionReleased ? "Ret Released ✓" : `Ret -₹${(sale.retentionHeld || 0).toLocaleString("en-IN")}`}
                                  </span>
                                )}
                                {(sale.tdsDeducted || 0) > 0 && (
                                  <span> · TDS -₹{(sale.tdsDeducted || 0).toLocaleString("en-IN")}</span>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                                sale.paymentStatus === "paid"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : overdueDays > 0
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                              }`}
                            >
                              {overdueDays > 0 && <AlertTriangle className="w-3 h-3" />}
                              <span>{overdueDays > 0 ? `Overdue ${overdueDays}d` : sale.paymentStatus}</span>
                            </span>
                            {sale.dueDate && (
                              <div className="text-[10px] text-slate-400 mt-0.5 font-mono">Due: {sale.dueDate}</div>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5 text-[11px] font-bold">
                              {sale.paymentStatus !== "paid" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onPrefillCustomerPayment({ name: sale.clientName, dueAmount: netDue })
                                    }
                                    className="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                                  >
                                    Collect
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkSalePaid(sale.id)}
                                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                    title="Mark Entire Invoice Settled"
                                  >
                                    Paid
                                  </button>
                                  <a
                                    href={`https://wa.me/?text=${encodeURIComponent(waReminder)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                    title="Send WhatsApp Reminder"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                  </a>
                                </>
                              )}
                              {(sale.retentionHeld || 0) > 0 && !sale.retentionReleased && (
                                <button
                                  type="button"
                                  onClick={() => handleReleaseRetention(sale.id)}
                                  className="px-2 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                  title="Release DLP Retention Escrow"
                                >
                                  Release Ret.
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedInvoiceForBill(sale)}
                                className="p-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                                title="Print GST / RA Invoice"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 2: CLIENT DIRECTORY & BALANCES                           */}
      {/* ============================================================ */}
      {subTab === "clients" && (
        <div className="space-y-4">
          {clientDirectory.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">No Client Accounts Found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Clients from your active project sites, quotations, and invoices appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {clientDirectory.map((client) => {
                const phoneDigits = client.phone.replace(/\D/g, "");
                const waText = encodeURIComponent(
                  client.pendingDue > 0
                    ? `Hello ${client.name}, gentle follow-up on your pending project billing balance of ₹${client.pendingDue.toLocaleString("en-IN")} with ${data.businessProfile?.companyName || "Dammerz"}.`
                    : `Hello ${client.name}, sharing our latest project billing statement from ${data.businessProfile?.companyName || "Dammerz"}.`
                );
                return (
                  <div
                    key={client.name}
                    className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 ${
                      client.pendingDue > 0 ? "border-amber-300" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-950 text-sm truncate flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{client.name}</span>
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {client.siteNames.length > 0 ? client.siteNames.join(", ") : "General Client"}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                            client.pendingDue > 0
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {client.pendingDue > 0 ? "Payment Due" : "Settled"}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Billed</span>
                          <b className="text-slate-950">{formatCompact(client.totalBilled)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Collected</span>
                          <b className="text-emerald-700">{formatCompact(client.collected)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Due Now</span>
                          <b className={client.pendingDue > 0 ? "text-amber-700" : "text-slate-600"}>
                            {formatCompact(client.pendingDue)}
                          </b>
                        </div>
                      </div>

                      {client.retentionHeld > 0 && (
                        <p className="text-[11px] text-indigo-700 font-semibold">
                          DLP Retention Held: ₹{client.retentionHeld.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => onPrefillNewSale({ clientName: client.name, siteId: client.primarySiteId })}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                      >
                        + New Bill
                      </button>
                      {client.pendingDue > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onPrefillCustomerPayment({
                              name: client.name,
                              phone: client.phone,
                              dueAmount: client.pendingDue,
                            })
                          }
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Collect
                        </button>
                      )}
                      {phoneDigits && (
                        <a
                          href={`tel:${phoneDigits}`}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                          title="Call Client"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                        </a>
                      )}
                      <a
                        href={`https://wa.me/${phoneDigits}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        title="Send WhatsApp Statement / Reminder"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: QUOTATIONS & CREDIT ADJUSTMENTS                       */}
      {/* ============================================================ */}
      {subTab === "quotes" && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Client Proposals, BOQ Estimates &amp; Credit Notes</h3>
              <p className="text-xs text-slate-500">
                Convert approved proposals directly into an active Project Site or GST / RA Invoice in one click.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen("stock_return")}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                <span>Log Credit Adjustment</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen("quotation")}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Quotation</span>
              </button>
            </div>
          </div>

          {filteredQuotes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-2">
              <FileText className="w-9 h-9 text-blue-500 mx-auto" />
              <p className="text-sm font-bold text-slate-900">No Quotations Found</p>
              <p className="text-xs text-slate-500">Prepare a formal estimate first before kicking off work or invoicing.</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredQuotes.map((q) => {
                const digits = (q.customerPhone || "").replace(/\D/g, "");
                const waDigits = digits.length === 10 ? `91${digits}` : digits;
                const waQuoteText = encodeURIComponent(
                  `Quotation *${q.quoteNumber}* from ${data.businessProfile?.companyName || "Dammerz"}\nClient: ${q.customerName}\nScope: ${q.itemsSummary}\nEstimated Value: ₹${q.totalAmount.toLocaleString("en-IN")}\nValid Till: ${q.validUntil}`
                );
                return (
                  <div key={q.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                          {q.quoteNumber}
                        </span>
                        <h4 className="font-bold text-slate-950 text-sm mt-1.5">{q.customerName}</h4>
                        <p className="text-[11px] text-slate-500">
                          {q.customerPhone || "No phone"} · Valid till {q.validUntil}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-extrabold text-slate-950 tabular-nums">
                          ₹{q.totalAmount.toLocaleString("en-IN")}
                        </p>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border capitalize ${
                            q.status === "converted"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-800 border-amber-200"
                          }`}
                        >
                          {q.convertedToBill ? `Converted (${q.convertedToBill})` : q.status}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      {q.itemsSummary}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-bold">
                      <a
                        href={`https://wa.me/${waDigits}?text=${waQuoteText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send on WhatsApp</span>
                      </a>
                      {q.status !== "converted" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConvertQuotation(q.id, "site")}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                          >
                            → Start Project Site
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConvertQuotation(q.id, "sale")}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                          >
                            → Convert to Invoice
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {salesReturns.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">Client Credit Notes &amp; Adjustments ({salesReturns.length})</h3>
              <div className="divide-y divide-slate-100 text-xs">
                {salesReturns.map((ret) => (
                  <div key={ret.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-slate-700 mr-2">{ret.returnNumber}</span>
                      <span className="font-bold text-slate-900">{ret.partyName}</span>
                      <span className="text-slate-500 ml-2">
                        · {ret.quantity} {ret.unit} {ret.itemName} ({ret.reason})
                      </span>
                    </div>
                    <span className="font-bold text-rose-700">
                      Credit ₹{ret.refundAmount.toLocaleString("en-IN")} · {ret.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER CLIENT BILL INSPECTOR DRAWER (z-[45])             */}
      {/* ============================================================ */}
      {inspectorSale && (() => {
        const netDue = getSaleCollectibleDue(inspectorSale);
        const typeMeta = BILL_TYPE_LABEL[inspectorSale.billType || "tax_invoice"] || BILL_TYPE_LABEL.tax_invoice;
        const overdueDays = inspectorSale.paymentStatus !== "paid" ? getOverdueDays(inspectorSale.dueDate) : 0;
        const billSummaryText = `Invoice ${inspectorSale.invoiceNumber} (${typeMeta.label})\nClient: ${inspectorSale.clientName}\nProject: ${inspectorSale.siteName}\nGross Total: ₹${inspectorSale.totalAmount.toLocaleString("en-IN")}\nNet Collectible Due: ₹${netDue.toLocaleString("en-IN")}\nDue Date: ${inspectorSale.dueDate}`;

        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setInspectorSaleId(null)} />
            <aside
              aria-label={`Invoice details for ${inspectorSale.invoiceNumber}`}
              className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-slate-950 text-base">
                      {inspectorSale.invoiceNumber}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${typeMeta.cls}`}>
                      {typeMeta.label}
                    </span>
                  </div>
                  <h2 className="font-bold text-slate-900 text-sm mt-1">{inspectorSale.clientName}</h2>
                  <p className="text-xs text-slate-500">{inspectorSale.siteName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorSaleId(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
                {/* Breakdown Card */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Base Value</span>
                    <b className="text-slate-900">₹{inspectorSale.amount.toLocaleString("en-IN")}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">18% GST</span>
                    <b className="text-slate-900">+ ₹{inspectorSale.taxGst.toLocaleString("en-IN")}</b>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="font-bold text-slate-900">Gross Invoice Total</span>
                    <b className="text-slate-950">₹{inspectorSale.totalAmount.toLocaleString("en-IN")}</b>
                  </div>
                  {(inspectorSale.retentionHeld || 0) > 0 && (
                    <div className="flex justify-between text-indigo-700">
                      <span>
                        DLP Retention {inspectorSale.retentionReleased ? "(Released)" : "(Held)"}
                      </span>
                      <b>- ₹{(inspectorSale.retentionHeld || 0).toLocaleString("en-IN")}</b>
                    </div>
                  )}
                  {(inspectorSale.tdsDeducted || 0) > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Client TDS Deducted</span>
                      <b>- ₹{(inspectorSale.tdsDeducted || 0).toLocaleString("en-IN")}</b>
                    </div>
                  )}
                  {(inspectorSale.paidAmount || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Received So Far</span>
                      <b>- ₹{(inspectorSale.paidAmount || 0).toLocaleString("en-IN")}</b>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-slate-200 text-sm">
                    <span className="font-extrabold text-slate-950">Net Collectible Due</span>
                    <b className={netDue > 0 ? "text-amber-700" : "text-emerald-700"}>
                      ₹{netDue.toLocaleString("en-IN")}
                    </b>
                  </div>
                </div>

                {inspectorSale.workDescription && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Work Scope / Note</span>
                    <p className="text-slate-800">{inspectorSale.workDescription}</p>
                  </div>
                )}

                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white border border-slate-200">
                  <span className="text-slate-500">Due Date</span>
                  <span className={`font-bold ${overdueDays > 0 ? "text-rose-600" : "text-slate-900"}`}>
                    {inspectorSale.dueDate} {overdueDays > 0 ? `(${overdueDays} days overdue)` : ""}
                  </span>
                </div>

                {/* Drawer Action Buttons */}
                <div className="space-y-2 pt-2 font-bold">
                  {inspectorSale.paymentStatus !== "paid" && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onPrefillCustomerPayment({ name: inspectorSale.clientName, dueAmount: netDue })
                        }
                        className="py-2.5 px-3 rounded-xl bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Record Installment
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkSalePaid(inspectorSale.id)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Mark Fully Paid
                      </button>
                    </div>
                  )}

                  {(inspectorSale.retentionHeld || 0) > 0 && !inspectorSale.retentionReleased && (
                    <button
                      type="button"
                      onClick={() => handleReleaseRetention(inspectorSale.id)}
                      className="w-full py-2.5 px-3 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                    >
                      Release Retention Escrow (₹{(inspectorSale.retentionHeld || 0).toLocaleString("en-IN")})
                    </button>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedInvoiceForBill(inspectorSale)}
                      className="py-2 px-3 rounded-xl bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Bill</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(billSummaryText);
                        showToast(`Copied ${inspectorSale.invoiceNumber} summary!`);
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(billSummaryText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center justify-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {userRole === "owner" && (
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteSale(inspectorSale.id, inspectorSale.invoiceNumber);
                        setInspectorSaleId(null);
                      }}
                      className="w-full py-2 px-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Bill</span>
                    </button>
                  )}
                </div>
              </div>
            </aside>
          </div>
        );
      })()}
    </div>
  );
};
