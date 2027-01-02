"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  HardHat,
  Landmark,
  Plus,
  Receipt,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { MockState } from "@/lib/data/mock-db";
import { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { DashboardAnalyticsCharts } from "@/components/dashboard/DashboardAnalyticsCharts";
import { GstComplianceSummaryCard } from "@/components/dashboard/GstComplianceSummaryCard";
import { ModernSelect } from "@/components/ui/select";

export interface MidServiceReportsViewProps {
  data: MockState;
  activeSiteName: string | null;
  onClearSiteFilter: () => void;
  selectedSiteFilter: number | "all";
  totalSalesInr: number;
  totalSalesBaseInr: number;
  totalSalesGstInr: number;
  totalPurchasesInr: number;
  estimatedInputTaxGstInr: number;
  netGstPayableInr: number;
  totalExpensesInr: number;
  totalDebtorsReceivablesInr: number;
  totalCreditorsPayablesInr: number;
  totalTdsDeductedInr: number;
  getSiteFinancials: (site: MockState["sites"][number]) => {
    sitePurchasesInr: number;
    siteWagesInr: number;
    siteExpensesInr: number;
    siteBilledInr: number;
    liveSpentInr: number;
    netMarginInr: number;
  };
  exportSalesCSV: () => void;
  exportPurchasesCSV: () => void;
  exportExpensesCSV: () => void;
  exportGstr1CSV: () => void;
  exportPnLCSV: () => void;
  exportDayBookCSV: () => void;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  handleDeleteExpense: (expId: number) => void;
  tdsForm: {
    section: "194C" | "194J" | "194I";
    partyName: string;
    pan: string;
    billAmount: string;
    tdsRatePct: string;
  };
  setTdsForm: React.Dispatch<React.SetStateAction<MidServiceReportsViewProps["tdsForm"]>>;
  showTdsAddForm: boolean;
  setShowTdsAddForm: React.Dispatch<React.SetStateAction<boolean>>;
  handleCreateTdsRecord: (e: React.FormEvent) => void;
  handleMarkTdsDeposited: (tdsId: number) => void;
  voucherForm: {
    type: "sales" | "purchase" | "payment" | "receipt" | "journal";
    debitAccount: string;
    creditAccount: string;
    amount: string;
    narration: string;
    referenceDoc: string;
  };
  setVoucherForm: React.Dispatch<React.SetStateAction<MidServiceReportsViewProps["voucherForm"]>>;
  showVoucherAddForm: boolean;
  setShowVoucherAddForm: React.Dispatch<React.SetStateAction<boolean>>;
  handleCreateVoucher: (e: React.FormEvent) => void;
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

export const MidServiceReportsView: React.FC<MidServiceReportsViewProps> = ({
  data,
  activeSiteName,
  onClearSiteFilter,
  selectedSiteFilter,
  totalSalesInr,
  totalSalesBaseInr,
  totalSalesGstInr,
  totalPurchasesInr,
  estimatedInputTaxGstInr,
  netGstPayableInr,
  totalExpensesInr,
  totalDebtorsReceivablesInr,
  totalCreditorsPayablesInr,
  totalTdsDeductedInr,
  getSiteFinancials,
  exportSalesCSV,
  exportPurchasesCSV,
  exportExpensesCSV,
  exportGstr1CSV,
  exportPnLCSV,
  exportDayBookCSV,
  setModalOpen,
  setActiveView,
  handleDeleteExpense,
  tdsForm,
  setTdsForm,
  showTdsAddForm,
  setShowTdsAddForm,
  handleCreateTdsRecord,
  handleMarkTdsDeposited,
  voucherForm,
  setVoucherForm,
  showVoucherAddForm,
  setShowVoucherAddForm,
  handleCreateVoucher,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"pnl" | "tax" | "ledger" | "exports">("pnl");
  const [expSearch, setExpSearch] = useState("");
  const [expCategory, setExpCategory] = useState("all");
  const [tdsStatusFilter, setTdsStatusFilter] = useState<"all" | "deducted" | "deposited">("all");
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  const expensesList = data.expenses || [];
  const tdsList = data.tdsRecords || [];
  const voucherList = data.journalVouchers || [];

  const totalWagesEstimate = useMemo(
    () => data.sites.reduce((acc, s) => acc + getSiteFinancials(s).siteWagesInr, 0),
    [data.sites, getSiteFinancials]
  );

  const totalDirectAndOverhead = totalPurchasesInr + totalExpensesInr;
  const trueNetProfit = totalSalesInr - totalDirectAndOverhead;
  const profitMarginPct = totalSalesInr > 0 ? (trueNetProfit / totalSalesInr) * 100 : 0;

  const pendingTdsChallan = useMemo(
    () => tdsList.filter((t) => t.status === "deducted").reduce((acc, t) => acc + t.tdsAmount, 0),
    [tdsList]
  );

  const clientTds26As = useMemo(
    () => data.sales.reduce((acc, s) => acc + (s.tdsDeducted || 0), 0),
    [data.sales]
  );

  const retentionHeld = useMemo(
    () =>
      data.sales
        .filter((s) => (s.retentionHeld || 0) > 0 && !s.retentionReleased)
        .reduce((acc, s) => acc + (s.retentionHeld || 0), 0),
    [data.sales]
  );

  const expenseCategories = useMemo(() => {
    const set = new Set<string>();
    for (const e of expensesList) {
      if (e.category) set.add(e.category);
    }
    return Array.from(set);
  }, [expensesList]);

  const filteredExpenses = useMemo(() => {
    const q = expSearch.trim().toLowerCase();
    return expensesList.filter((e) => {
      if (expCategory !== "all" && e.category !== expCategory) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        (e.branchName || "").toLowerCase().includes(q) ||
        e.paymentMode.toLowerCase().includes(q)
      );
    });
  }, [expensesList, expCategory, expSearch]);

  const filteredTds = useMemo(
    () => tdsList.filter((t) => tdsStatusFilter === "all" || t.status === tdsStatusFilter),
    [tdsList, tdsStatusFilter]
  );

  const executiveSummaryText = useMemo(
    () =>
      `Financial Summary — ${data.businessProfile?.companyName || "Dammerz"}\n` +
      `• Revenue Billed (Incl. GST): ₹${totalSalesInr.toLocaleString("en-IN")}\n` +
      `• Material POs + Overheads: ₹${totalDirectAndOverhead.toLocaleString("en-IN")}\n` +
      `• Net Margin: ₹${trueNetProfit.toLocaleString("en-IN")} (${profitMarginPct.toFixed(1)}%)\n` +
      `• Net 18% GST Payable: ₹${netGstPayableInr.toLocaleString("en-IN")}\n` +
      `• Pending TDS Challan: ₹${pendingTdsChallan.toLocaleString("en-IN")}\n` +
      `• Client Receivables: ₹${totalDebtorsReceivablesInr.toLocaleString("en-IN")} | Vendor Payables: ₹${totalCreditorsPayablesInr.toLocaleString("en-IN")}`,
    [
      data.businessProfile?.companyName,
      totalSalesInr,
      totalDirectAndOverhead,
      trueNetProfit,
      profitMarginPct,
      netGstPayableInr,
      pendingTdsChallan,
      totalDebtorsReceivablesInr,
      totalCreditorsPayablesInr,
    ]
  );

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 text-xs font-bold border border-indigo-200 mb-2">
            <BarChart3 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Project Margins, GST &amp; TDS Compliance &amp; CA Exports</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Profits, Tax &amp; Reports</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review project-by-project profitability, reconcile 18% GST &amp; 194C TDS liabilities, log overheads, and export CA-ready CSVs.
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
            onClick={() => setModalOpen("expense")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-xs hover:bg-rose-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Expense</span>
          </button>
          <button
            type="button"
            onClick={exportPnLCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Download P&amp;L CSV</span>
          </button>
        </div>
      </div>

      {/* Collapsible 3-Step Financial Review Guide */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Check Site Margins</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Compare revenue vs POs, wages &amp; spend</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("pnl")}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              Site P&amp;L
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Reconcile GST &amp; TDS</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Output GST minus Input Credit &amp; 194C</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("tax")}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] hover:bg-blue-100 shrink-0 cursor-pointer"
            >
              Tax Center
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Export CA Statements</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">GSTR-1, P&amp;L, Day Book &amp; Tax CSVs</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("exports")}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] hover:bg-indigo-100 shrink-0 cursor-pointer"
            >
              CA Reports
            </button>
          </div>
        </div>
      )}

      {/* 4-Card Executive Financial Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSubTab("pnl")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Revenue Billed</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">{formatCompact(totalSalesInr)}</p>
          <p className="text-[11px] text-slate-500 truncate">
            Base ₹{totalSalesBaseInr.toLocaleString("en-IN")} + GST
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("ledger")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-rose-300 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Purchases &amp; Overheads</span>
            <ArrowDownRight className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {formatCompact(totalDirectAndOverhead)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            POs {formatCompact(totalPurchasesInr)} · Exp {formatCompact(totalExpensesInr)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("pnl")}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs space-y-1 cursor-pointer ${
            trueNetProfit >= 0 ? "border-emerald-200 hover:border-emerald-400" : "border-rose-200 hover:border-rose-400"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
            <span>True Net Margin</span>
            <span
              className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                trueNetProfit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
              }`}
            >
              {profitMarginPct.toFixed(1)}%
            </span>
          </div>
          <p className={`text-xl font-extrabold tabular-nums ${trueNetProfit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
            {formatCompact(trueNetProfit)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Est. site wages: {formatCompact(totalWagesEstimate)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("tax")}
          className="text-left bg-white p-4 rounded-2xl border border-blue-200/90 shadow-xs space-y-1 hover:border-blue-400 cursor-pointer"
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-blue-900">
            <span>Net GST &amp; TDS Due</span>
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <p className="text-xl font-extrabold text-blue-950 tabular-nums">{formatCompact(netGstPayableInr)}</p>
          <p className="text-[11px] text-blue-700 truncate">
            18% Net GST · Pending TDS {formatCompact(pendingTdsChallan)}
          </p>
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
          {(
            [
              ["pnl", `1. Profit & Site P&L (${data.sites.length})`],
              ["tax", `2. Tax Center · GST & TDS (${tdsList.length})`],
              ["ledger", `3. Expenses & Day Book (${expensesList.length + voucherList.length})`],
              ["exports", `4. CA Reports & Exports`],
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

        <div className="flex items-center gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(executiveSummaryText);
              showToast("Copied executive P&L summary!");
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Summary</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(executiveSummaryText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
          >
            <Send className="w-3.5 h-3.5" />
            <span>WhatsApp CA</span>
          </a>
        </div>
      </div>

      {/* ============================================================ */}
      {/* TAB 1: PROFIT & PROJECT SITE P&L                             */}
      {/* ============================================================ */}
      {subTab === "pnl" && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-950">Project Site Profitability &amp; Margin Breakdown</h3>
                <p className="text-xs text-slate-500">
                  Compares client billing against material purchase orders, earned site wages, and site overheads.
                </p>
              </div>
              <button
                type="button"
                onClick={exportPnLCSV}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Site P&amp;L</span>
              </button>
            </div>

            {data.sites.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
                No active sites yet. Add a project site to track project-level margins.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Site &amp; Code</th>
                      <th className="px-4 py-3 text-right">Budget</th>
                      <th className="px-4 py-3 text-right">Billed Revenue</th>
                      <th className="px-4 py-3 text-right">Material POs</th>
                      <th className="px-4 py-3 text-right">Wages &amp; Exp</th>
                      <th className="px-4 py-3 text-right">Net Site Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {data.sites.map((site) => {
                      const fin = getSiteFinancials(site);
                      const laborAndExp = fin.siteWagesInr + fin.siteExpensesInr;
                      const marginPct = fin.siteBilledInr > 0 ? (fin.netMarginInr / fin.siteBilledInr) * 100 : 0;
                      return (
                        <tr
                          key={site.id}
                          className={`hover:bg-slate-50/70 transition ${selectedSiteFilter === site.id ? "bg-blue-50/40" : ""}`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-slate-950">{site.name}</div>
                            <span className="font-mono text-[10px] text-blue-700 font-bold">{site.code}</span>
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums">₹{site.budget.toLocaleString("en-IN")}</td>
                          <td className="px-4 py-3.5 text-right font-semibold text-emerald-700 tabular-nums">
                            ₹{fin.siteBilledInr.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-800 tabular-nums">
                            ₹{fin.sitePurchasesInr.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-700 tabular-nums">
                            ₹{laborAndExp.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums">
                            <div className={`font-extrabold ${fin.netMarginInr >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                              ₹{fin.netMarginInr.toLocaleString("en-IN")}
                            </div>
                            <div className="text-[10px] text-slate-400">{marginPct.toFixed(1)}% margin</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <DashboardAnalyticsCharts
            data={data}
            isSimpleMode={false}
            totalSalesInr={totalSalesInr}
            totalPurchasesInr={totalPurchasesInr}
            totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
            totalCreditorsPayablesInr={totalCreditorsPayablesInr}
            totalExpensesInr={totalExpensesInr}
            setActiveView={setActiveView}
          />
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: TAX CENTER (ALL-SLAB GST RECONCILIATION & TDS 194C/J/I) */}
      {/* ============================================================ */}
      {subTab === "tax" && (
        <div className="space-y-5">
          <GstComplianceSummaryCard
            sales={data.sales}
            shopSales={data.shopSales || []}
            purchases={data.purchases}
            isSimpleMode={false}
            onExportGstr1Csv={exportGstr1CSV}
          />
          <div className="grid lg:grid-cols-12 gap-5">
          {/* GST Input/Output Summary */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-blue-600" />
                <span>GST Input/Output Summary</span>
              </h3>
              <button
                type="button"
                onClick={exportGstr1CSV}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 cursor-pointer"
              >
                GSTR-1 CSV
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Output GST (Billed on Client Invoices)</span>
                <b className="text-slate-950">+ ₹{totalSalesGstInr.toLocaleString("en-IN")}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Est. Input Tax Credit (18% on Material POs)</span>
                <b className="text-emerald-700">- ₹{estimatedInputTaxGstInr.toLocaleString("en-IN")}</b>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-200 text-sm">
                <span className="font-extrabold text-slate-950">Net GST Cash Liability</span>
                <b className="text-blue-800">₹{netGstPayableInr.toLocaleString("en-IN")}</b>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs">
              <h4 className="font-bold text-amber-950">Project Tax Credits &amp; Holdbacks</h4>
              <div className="flex justify-between">
                <span className="text-amber-900">Client TDS Deducted (Form 26AS Credit)</span>
                <b className="text-slate-950">₹{clientTds26As.toLocaleString("en-IN")}</b>
              </div>
              <div className="flex justify-between">
                <span className="text-amber-900">DLP Retention Held by Clients</span>
                <b className="text-indigo-800">₹{retentionHeld.toLocaleString("en-IN")}</b>
              </div>
            </div>
          </div>

          {/* TDS Compliance Register */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-indigo-600" />
                  <span>TDS Compliance Register (194C / 194J / 194I)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total Deducted: <b className="text-slate-900">₹{totalTdsDeductedInr.toLocaleString("en-IN")}</b> · Pending Challan:{" "}
                  <b className="text-amber-700">₹{pendingTdsChallan.toLocaleString("en-IN")}</b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTdsAddForm((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showTdsAddForm ? "Close Form" : "Log TDS Entry"}</span>
              </button>
            </div>

            {showTdsAddForm && (
              <form
                onSubmit={handleCreateTdsRecord}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-2.5 text-xs"
              >
                <ModernSelect
                  value={tdsForm.section}
                  onChange={(e) => {
                    const sec = e.target.value as "194C" | "194J" | "194I";
                    setTdsForm((p) => ({
                      ...p,
                      section: sec,
                      tdsRatePct: sec === "194C" ? "2" : "10",
                    }));
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold"
                >
                  <option value="194C">Sec 194C — Subcontractor (2%)</option>
                  <option value="194J">Sec 194J — Professional Fees (10%)</option>
                  <option value="194I">Sec 194I — Equipment / Rent (10%)</option>
                </ModernSelect>
                <input
                  type="text"
                  required
                  placeholder="Contractor / Party Name"
                  value={tdsForm.partyName}
                  onChange={(e) => setTdsForm((p) => ({ ...p, partyName: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="PAN Number (optional)"
                  value={tdsForm.pan}
                  onChange={(e) => setTdsForm((p) => ({ ...p, pan: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white uppercase font-mono"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Bill Amount (₹)"
                    value={tdsForm.billAmount}
                    onChange={(e) => setTdsForm((p) => ({ ...p, billAmount: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white"
                  />
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="30"
                    placeholder="%"
                    value={tdsForm.tdsRatePct}
                    onChange={(e) => setTdsForm((p) => ({ ...p, tdsRatePct: e.target.value }))}
                    className="w-16 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-center font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="sm:col-span-2 py-2 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Record TDS Deduction
                </button>
              </form>
            )}

            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              {(["all", "deducted", "deposited"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTdsStatusFilter(k)}
                  className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${
                    tdsStatusFilter === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {k === "all" ? `All (${tdsList.length})` : k === "deducted" ? "Pending Deposit" : "Deposited"}
                </button>
              ))}
            </div>

            {filteredTds.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No TDS entries match the current filter.
              </div>
            ) : (
              <>
              {/* Mobile TDS Cards */}
              <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {filteredTds.map((t) => (
                  <div key={t.id} className="p-3 bg-white space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{t.section}</span>
                          <span className="font-bold text-xs text-slate-950 truncate">{t.partyName}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{t.pan} · {t.date}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-xs text-slate-950 tabular-nums">₹{t.tdsAmount.toLocaleString("en-IN")}</div>
                        <div className="text-[10px] text-slate-500">({t.tdsRatePct}% of ₹{t.billAmount.toLocaleString("en-IN")})</div>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      {t.status === "deposited" ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Deposited {t.challanBSR ? `• ${t.challanBSR}` : ""}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleMarkTdsDeposited(t.id)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold cursor-pointer"
                        >
                          Mark Deposited
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5">Sec</th>
                      <th className="px-3 py-2.5">Party &amp; PAN</th>
                      <th className="px-3 py-2.5 text-right">Bill Amt</th>
                      <th className="px-3 py-2.5 text-right">TDS</th>
                      <th className="px-3 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredTds.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5 font-mono font-bold text-indigo-700">{t.section}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{t.partyName}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {t.pan} · {t.date}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                          ₹{t.billAmount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-950 tabular-nums">
                          ₹{t.tdsAmount.toLocaleString("en-IN")}{" "}
                          <span className="text-[10px] text-slate-500 font-normal">({t.tdsRatePct}%)</span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          {t.status === "deposited" ? (
                            <span className="inline-flex flex-col items-end">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                Deposited
                              </span>
                              {t.challanBSR && (
                                <span className="text-[10px] font-mono text-slate-400 mt-0.5">{t.challanBSR}</span>
                              )}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMarkTdsDeposited(t.id)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-[11px] font-bold cursor-pointer"
                            >
                              Mark Deposited
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </div>
        </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: OPERATING EXPENSES & DAY BOOK LEDGER                  */}
      {/* ============================================================ */}
      {subTab === "ledger" && (
        <div className="space-y-5">
          {/* Operating Overhead Expenses */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-950">Operating Overhead Expenses Register</h3>
                <p className="text-xs text-slate-500">
                  Total Recorded: <b className="text-rose-700">₹{totalExpensesInr.toLocaleString("en-IN")}</b> ({expensesList.length} entries)
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={expSearch}
                    onChange={(e) => setExpSearch(e.target.value)}
                    placeholder="Search expenses..."
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <ModernSelect
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  containerClassName="w-auto"
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                >
                  <option value="all">All Categories</option>
                  {expenseCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </ModernSelect>
                <button
                  type="button"
                  onClick={() => setModalOpen("expense")}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Expense</span>
                </button>
              </div>
            </div>

            {filteredExpenses.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No operating expenses match the current filter.
              </div>
            ) : (
              <>
              {/* Mobile Expense Cards */}
              <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {filteredExpenses.map((exp) => (
                  <div key={exp.id} className="p-3 bg-white flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="font-bold text-sm text-slate-950 truncate">{exp.title}</div>
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                        <span className="font-mono text-slate-500">{exp.date}</span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                          {exp.category}
                        </span>
                        <span className="font-semibold text-slate-600">{exp.paymentMode}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-extrabold text-sm text-rose-700 tabular-nums">
                        ₹{exp.amount.toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Expense Title</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Mode</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredExpenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-mono text-[11px]">{exp.date}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{exp.title}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-semibold">
                            {exp.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold">{exp.paymentMode}</td>
                        <td className="px-4 py-3 text-right font-bold text-rose-700 tabular-nums">
                          ₹{exp.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete expense"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </div>

          {/* Journal Vouchers & Day Book */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-600" />
                  <span>Journal Vouchers &amp; Double-Entry Day Book ({voucherList.length})</span>
                </h3>
                <p className="text-xs text-slate-500">Audit adjustments, payment entries, and contra vouchers.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportDayBookCSV}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Day Book CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoucherAddForm((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showVoucherAddForm ? "Close" : "Post Voucher"}</span>
                </button>
              </div>
            </div>

            {showVoucherAddForm && (
              <form
                onSubmit={handleCreateVoucher}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-2.5 text-xs"
              >
                <ModernSelect
                  value={voucherForm.type}
                  onChange={(e) =>
                    setVoucherForm((p) => ({
                      ...p,
                      type: e.target.value as MidServiceReportsViewProps["voucherForm"]["type"],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white font-semibold capitalize"
                >
                  <option value="journal">Journal Voucher</option>
                  <option value="payment">Payment Voucher</option>
                  <option value="receipt">Receipt Voucher</option>
                  <option value="purchase">Purchase Entry</option>
                  <option value="sales">Sales Entry</option>
                </ModernSelect>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Amount (₹)"
                  value={voucherForm.amount}
                  onChange={(e) => setVoucherForm((p) => ({ ...p, amount: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Debit Account"
                  value={voucherForm.debitAccount}
                  onChange={(e) => setVoucherForm((p) => ({ ...p, debitAccount: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Credit Account"
                  value={voucherForm.creditAccount}
                  onChange={(e) => setVoucherForm((p) => ({ ...p, creditAccount: e.target.value }))}
                  className="px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="Narration / Bill Ref"
                  value={voucherForm.narration}
                  onChange={(e) => setVoucherForm((p) => ({ ...p, narration: e.target.value }))}
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-slate-200 bg-white"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 py-2 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Post to Day Book
                </button>
              </form>
            )}

            {voucherList.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No journal vouchers logged yet.
              </div>
            ) : (
              <>
              {/* Mobile Voucher Cards */}
              <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {voucherList.map((v) => (
                  <div key={v.id} className="p-3 bg-white flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-slate-900">{v.voucherNo}</span>
                        <span className="text-[10px] text-slate-500 uppercase">{v.type} · {v.date}</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 truncate">Dr: {v.debitAccount}</div>
                      <div className="text-[11px] text-slate-500 truncate">Cr: {v.creditAccount}</div>
                      {v.narration && <div className="text-[10px] text-slate-400 truncate">{v.narration}</div>}
                    </div>
                    <span className="shrink-0 font-extrabold text-xs text-slate-950 tabular-nums">
                      ₹{v.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                    <tr>
                      <th className="px-3 py-2.5">Voucher</th>
                      <th className="px-3 py-2.5">Dr / Cr Accounts</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {voucherList.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-bold text-slate-900">{v.voucherNo}</div>
                          <div className="text-[10px] text-slate-500 uppercase">
                            {v.type} · {v.date}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900">Dr: {v.debitAccount}</div>
                          <div className="text-[11px] text-slate-500">Cr: {v.creditAccount}</div>
                          {v.narration && <div className="text-[10px] text-slate-400">{v.narration}</div>}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-950 tabular-nums">
                          ₹{v.amount.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: CA EXPORTS & STATEMENTS CENTER                        */}
      {/* ============================================================ */}
      {subTab === "exports" && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: "Profit & Loss Statement (P&L)",
              desc: "Consolidated income, procurement costs, overheads, net profit %, and site margins.",
              badge: "CA Audit Ready",
              onClick: exportPnLCSV,
              btnCls: "bg-slate-900 text-white hover:bg-slate-800",
            },
            {
              title: "GSTR-1 Tax Filing CSV",
              desc: "Client GST invoices with taxable base value, 18% GST breakup, retention & TDS.",
              badge: "GST Filing",
              onClick: exportGstr1CSV,
              btnCls: "bg-indigo-600 text-white hover:bg-indigo-700",
            },
            {
              title: "Client Invoices Register",
              desc: "All project bills, RA progress invoices, due dates, collected amounts, and balances.",
              badge: `${data.sales.length} Bills`,
              onClick: exportSalesCSV,
              btnCls: "bg-blue-600 text-white hover:bg-blue-700",
            },
            {
              title: "Vendor Purchase & ITC CSV",
              desc: "Supplier POs, vendor GSTINs, delivery stages, and input tax credit amounts.",
              badge: `${data.purchases.length} POs`,
              onClick: exportPurchasesCSV,
              btnCls: "bg-emerald-600 text-white hover:bg-emerald-700",
            },
            {
              title: "Operating Expenses Register",
              desc: "All site & office overhead expenses categorized with payment modes.",
              badge: `${expensesList.length} Entries`,
              onClick: exportExpensesCSV,
              btnCls: "bg-rose-600 text-white hover:bg-rose-700",
            },
            {
              title: "Accounting Day Book CSV",
              desc: "Double-entry journal, receipt, and payment vouchers for Tally / accounting sync.",
              badge: `${voucherList.length} Vouchers`,
              onClick: exportDayBookCSV,
              btnCls: "bg-amber-600 text-white hover:bg-amber-700",
            },
          ].map((card) => (
            <div key={card.title} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <BookOpen className="w-5 h-5 text-slate-700" />
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {card.badge}
                  </span>
                </div>
                <h3 className="font-bold text-slate-950 text-sm mt-3">{card.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
              </div>
              <button
                type="button"
                onClick={card.onClick}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${card.btnCls}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
