"use client";

import React from "react";
import {
  Download,
  FileSpreadsheet,
  Landmark,
  Plus,
  Scale,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import { MockState, getBranchMeta, getShopSaleCreditDue } from "@/lib/data/mock-db";
import { DashboardAnalyticsCharts } from "@/components/dashboard/DashboardAnalyticsCharts";
import { GstComplianceSummaryCard } from "@/components/dashboard/GstComplianceSummaryCard";
import { MidServiceReportsViewProps } from "@/components/dashboard/MidServiceReportsView";
import { ModernSelect } from "@/components/ui/select";

export interface SimpleAndProductReportsViewProps extends MidServiceReportsViewProps {
  rawData: MockState;
  isSimpleMode: boolean;
}

export const SimpleAndProductReportsView: React.FC<SimpleAndProductReportsViewProps> = ({
  data,
  rawData,
  isSimpleMode,
  activeSiteName,
  onClearSiteFilter,
  selectedSiteFilter,
  totalSalesInr,
  totalSalesBaseInr,
  totalPurchasesInr,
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
  const isProductAccount = rawData.businessProfile?.accountType === "product_based";
  const productBranches = rawData.shops || [];
  const posTotalInr = (data.shopSales || []).reduce((acc, s) => acc + s.totalAmount, 0);
  const posCreditTotal = isProductAccount
    ? (data.shopSales || []).reduce((acc, b) => acc + getShopSaleCreditDue(b), 0)
    : 0;
  const combinedReceivablesInr = totalDebtorsReceivablesInr + posCreditTotal;
  const combinedSalesInr = isProductAccount ? totalSalesInr + posTotalInr : totalSalesInr;
  const combinedProfitInr = combinedSalesInr - totalPurchasesInr - totalExpensesInr;
  const expensesList = data.expenses || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950">
            {isSimpleMode ? "Daily Account & Profit (Aaj Ka Hisab / Munafa)" : "Financial Reports & P&L Statement"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isSimpleMode
              ? "Simple earnings (Kamai: Cash + UPI + Bills), purchases (Kharid), credit (Udhar) & net profit (Bachat)."
              : isProductAccount
                ? "Branch-wise revenue, POS counter turnover, purchase spend, and 18% GST reconciliation."
                : "GST 18% reconciliation, site-wise margins, sales revenue vs procurement expenses."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {activeSiteName && (
            <button
              type="button"
              onClick={onClearSiteFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 transition"
            >
              <span>Site: {activeSiteName}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {isSimpleMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  const msg = `Aaj ki kul kamai ${combinedSalesInr} rupaye hai. Maal kharid ${totalPurchasesInr} rupaye, aur shudh bachat ${combinedProfitInr} rupaye hai. Customers se lena hai ${combinedReceivablesInr} rupaye.`;
                  if (typeof window !== "undefined" && "speechSynthesis" in window) {
                    window.speechSynthesis.cancel();
                    const u = new SpeechSynthesisUtterance(msg);
                    u.lang = "en-IN";
                    u.rate = 0.95;
                    window.speechSynthesis.speak(u);
                  }
                  showToast("Playing audio summary...");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold hover:bg-blue-100 transition"
              >
                <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                <span>Listen Summary (Suno)</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `📊 *${rawData.businessProfile?.companyName || "Shop"} — Daily Summary (Hisab)*\n` +
                  `• Total Earnings (Kamai): ₹${combinedSalesInr.toLocaleString("en-IN")}\n` +
                  `• Purchases (Maal Kharid): ₹${totalPurchasesInr.toLocaleString("en-IN")}\n` +
                  `• Net Profit (Munafa / Bachat): ₹${combinedProfitInr.toLocaleString("en-IN")}\n` +
                  `• To Collect (Lena Hai): ₹${combinedReceivablesInr.toLocaleString("en-IN")}\n` +
                  `• To Pay (Dena Hai): ₹${totalCreditorsPayablesInr.toLocaleString("en-IN")}`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>WhatsApp Summary (Hisab)</span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={exportSalesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Sales CSV</span>
          </button>
          <button
            type="button"
            onClick={exportPurchasesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Purchases CSV</span>
          </button>
          <button
            type="button"
            onClick={exportExpensesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-rose-600" />
            <span>Expenses CSV</span>
          </button>
          <button
            type="button"
            onClick={exportGstr1CSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-semibold shadow-xs hover:bg-indigo-100 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-600" />
            <span>GSTR-1 Tax CSV</span>
          </button>
          <button
            type="button"
            onClick={exportPnLCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xs hover:bg-slate-800 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>P&amp;L Statement CSV</span>
          </button>
          {(rawData.journalVouchers || []).length > 0 && (
            <button
              type="button"
              onClick={exportDayBookCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold shadow-xs hover:bg-amber-100 transition"
            >
              <Download className="w-3.5 h-3.5 text-amber-700" />
              <span>Day Book CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("expense")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold shadow-xs hover:bg-rose-700 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSimpleMode ? "Add Expense (Kharch)" : "Log Expense"}</span>
          </button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            {isSimpleMode ? "Total Earnings (Kul Kamai)" : "Gross Sales & POS"}
          </span>
          <p className="text-2xl font-bold text-slate-950 mt-1">₹{combinedSalesInr.toLocaleString("en-IN")}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {isProductAccount ? `POS: ₹${posTotalInr.toLocaleString("en-IN")}` : `Base: ₹${totalSalesBaseInr.toLocaleString("en-IN")}`}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            {isSimpleMode ? "Stock Purchases & Expenses (Kharid + Kharch)" : "Procurements & Expenses"}
          </span>
          <p className="text-2xl font-bold text-slate-950 mt-1">
            ₹{(totalPurchasesInr + totalExpensesInr).toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            POs ₹{totalPurchasesInr.toLocaleString("en-IN")} • Expenses ₹{totalExpensesInr.toLocaleString("en-IN")}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            {isSimpleMode ? "True Net Profit (Shudh Bachat)" : "True Net Margin"}
          </span>
          <p className={`text-2xl font-bold mt-1 ${combinedProfitInr >= 0 ? "text-emerald-700" : "text-red-700"}`}>
            ₹{combinedProfitInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            After Purchases &amp; Daily Expenses ({combinedSalesInr > 0 ? `${((combinedProfitInr / combinedSalesInr) * 100).toFixed(1)}%` : "0%"})
          </p>
        </div>

        {isSimpleMode ? (
          <div className="bg-amber-50/70 p-5 rounded-2xl border border-amber-200 shadow-sm">
            <span className="text-xs font-semibold text-amber-900">To Collect (Lena Hai vs Dena Hai)</span>
            <p className="text-2xl font-bold text-amber-800 mt-1">₹{combinedReceivablesInr.toLocaleString("en-IN")}</p>
            <p className="text-[11px] text-amber-900 mt-1">
              To Pay (Dena Hai): ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
            </p>
          </div>
        ) : (
          <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm">
            <span className="text-xs font-semibold text-blue-900">Net GST Output Liability</span>
            <p className="text-2xl font-bold text-blue-950 mt-1">₹{netGstPayableInr.toLocaleString("en-IN")}</p>
            <p className="text-[11px] text-blue-700 mt-1">After 18% Input Tax Credit</p>
          </div>
        )}
      </div>

      {/* GST Slab Summary & GSTR-1 Reconciliation (0% vs 5%/12%/18%/28%) */}
      <GstComplianceSummaryCard
        sales={data.sales}
        shopSales={data.shopSales || []}
        purchases={data.purchases}
        isSimpleMode={isSimpleMode}
        onExportGstr1Csv={exportGstr1CSV}
      />

      {/* Branch-wise (Product) or Site-wise (Service) P&L Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
          {isProductAccount
            ? isSimpleMode
              ? "Branch / Factory Earnings & Spend (Kamai / Kharch)"
              : "Branch, Factory & Shop Revenue Breakdown"
            : "Site-Wise Revenue & Expense Ledger"}
        </h3>

        {isProductAccount ? (
          productBranches.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
              No shops or manufacturing units added yet. Add a branch to compare branch-wise sales &amp; profit.
            </div>
          ) : (
            <>
            {/* Mobile Branch P&L Cards */}
            <div className="md:hidden space-y-2.5">
              {productBranches.map((shp) => {
                const posRev = (rawData.shopSales || [])
                  .filter((b) => b.shopId === shp.id)
                  .reduce((acc, b) => acc + b.totalAmount, 0);
                const invRev = rawData.sales
                  .filter((s) => s.siteId === shp.id)
                  .reduce((acc, s) => acc + s.totalAmount, 0);
                const branchSales = posRev + invRev;
                const branchPurchases = rawData.purchases
                  .filter((p) => p.siteId === shp.id)
                  .reduce((acc, p) => acc + p.totalAmount, 0);
                const branchMargin = branchSales - branchPurchases;
                const meta = getBranchMeta(shp.branchType);
                return (
                  <div key={shp.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-blue-700">{shp.code}</span>
                          <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-semibold text-[10px]">
                            {meta.shortLabel}
                          </span>
                        </div>
                        <div className="font-bold text-sm text-slate-950 truncate mt-0.5">{shp.name}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] font-semibold uppercase text-slate-500">Margin</div>
                        <div className={`text-sm font-extrabold tabular-nums ${branchMargin >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                          ₹{branchMargin.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs bg-white rounded-lg p-2 border border-slate-100">
                      <div>
                        <span className="block text-[10px] text-slate-500">Sales</span>
                        <span className="font-bold text-emerald-700 tabular-nums">₹{branchSales.toLocaleString("en-IN")}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500">Purchases</span>
                        <span className="font-bold text-slate-800 tabular-nums">₹{branchPurchases.toLocaleString("en-IN")}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Branch / Unit</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">
                      {isSimpleMode ? "Sales & POS (Kamai)" : "Sales & POS Revenue"}
                    </th>
                    <th className="px-4 py-3">Purchases</th>
                    <th className="px-4 py-3">Net Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {productBranches.map((shp) => {
                    const posRev = (rawData.shopSales || [])
                      .filter((b) => b.shopId === shp.id)
                      .reduce((acc, b) => acc + b.totalAmount, 0);
                    const invRev = rawData.sales
                      .filter((s) => s.siteId === shp.id)
                      .reduce((acc, s) => acc + s.totalAmount, 0);
                    const branchSales = posRev + invRev;
                    const branchPurchases = rawData.purchases
                      .filter((p) => p.siteId === shp.id)
                      .reduce((acc, p) => acc + p.totalAmount, 0);
                    const branchMargin = branchSales - branchPurchases;
                    const meta = getBranchMeta(shp.branchType);
                    return (
                      <tr key={shp.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-4 py-3.5 font-bold font-mono text-blue-700">{shp.code}</td>
                        <td className="px-4 py-3.5 font-bold text-slate-900">{shp.name}</td>
                        <td className="px-4 py-3.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[11px]">
                            {meta.shortLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-emerald-700">
                          ₹{branchSales.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                          ₹{branchPurchases.toLocaleString("en-IN")}
                        </td>
                        <td className={`px-4 py-3.5 font-bold ${branchMargin >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                          ₹{branchMargin.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : rawData.sites.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 bg-slate-50 rounded-xl">
            No sites available yet. Add projects to see site-wise profitability and revenue allocation.
          </div>
        ) : (
          <>
          {/* Mobile Site Profitability Cards */}
          <div className="md:hidden space-y-2.5">
            {rawData.sites.map((site) => {
              const fin = getSiteFinancials(site);
              const laborAndExp = fin.siteWagesInr + fin.siteExpensesInr;
              return (
                <div
                  key={site.id}
                  className={`rounded-xl border border-slate-200 p-3.5 space-y-2 ${selectedSiteFilter === site.id ? "bg-blue-50/40" : "bg-slate-50/60"}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-blue-700">{site.code}</span>
                      <div className="font-bold text-sm text-slate-950 truncate">{site.name}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-semibold uppercase text-slate-500">Net Margin</div>
                      <div className={`text-sm font-extrabold tabular-nums ${fin.netMarginInr >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                        ₹{fin.netMarginInr.toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs bg-white rounded-lg p-2.5 border border-slate-100">
                    <div>
                      <span className="block text-[10px] text-slate-500">Budget</span>
                      <span className="font-semibold text-slate-800 tabular-nums">₹{site.budget.toLocaleString("en-IN")}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">Invoiced</span>
                      <span className="font-bold text-emerald-700 tabular-nums">₹{fin.siteBilledInr.toLocaleString("en-IN")}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">Material POs</span>
                      <span className="font-semibold text-slate-800 tabular-nums">₹{fin.sitePurchasesInr.toLocaleString("en-IN")}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-500">Labor &amp; Exp</span>
                      <span className="font-semibold text-slate-700 tabular-nums">₹{laborAndExp.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3">Site Code</th>
                  <th className="px-4 py-3">Project Name</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Sales Invoiced</th>
                  <th className="px-4 py-3">Material POs</th>
                  <th className="px-4 py-3">Labor &amp; Exp</th>
                  <th className="px-4 py-3">Net Site Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {rawData.sites.map((site) => {
                  const fin = getSiteFinancials(site);
                  const laborAndExp = fin.siteWagesInr + fin.siteExpensesInr;
                  return (
                    <tr
                      key={site.id}
                      className={`hover:bg-slate-50/60 transition ${selectedSiteFilter === site.id ? "bg-blue-50/40" : ""}`}
                    >
                      <td className="px-4 py-3.5 font-bold font-mono text-blue-700">{site.code}</td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">{site.name}</td>
                      <td className="px-4 py-3.5">₹{site.budget.toLocaleString("en-IN")}</td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-700">
                        ₹{fin.siteBilledInr.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-800">
                        ₹{fin.sitePurchasesInr.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">
                        ₹{laborAndExp.toLocaleString("en-IN")}
                      </td>
                      <td className={`px-4 py-3.5 font-bold ${fin.netMarginInr >= 0 ? "text-emerald-700" : "text-red-700"}`}>
                        ₹{fin.netMarginInr.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Operating Expenses Register (Kharch Register) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              {isSimpleMode ? "Operating Expenses Register (Dukaan / Factory Kharch)" : "Operating Overhead Expenses Register"}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Total Expenses Recorded: <b className="text-rose-700">₹{totalExpensesInr.toLocaleString("en-IN")}</b> ({expensesList.length} entries)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen("expense")}
            className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSimpleMode ? "Add Expense (Kharch)" : "+ Log Expense"}</span>
          </button>
        </div>

        {expensesList.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No shop rent, freight, electricity, or overhead expenses recorded yet.
          </div>
        ) : (
          <>
          {/* Mobile Expenses Cards */}
          <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
            {expensesList.map((exp) => (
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
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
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
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Expense Note</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {expensesList.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/60 transition">
                    <td className="px-4 py-3 font-mono text-[11px]">{exp.date}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{exp.title}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 text-[11px] font-semibold">
                        {exp.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">{exp.paymentMode}</td>
                    <td className="px-4 py-3 font-bold text-rose-700">
                      ₹{exp.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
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

      {!isSimpleMode && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* TDS Subcontractor Compliance Register (194C / 194J / 194I) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-indigo-600" />
                  <span>TDS Compliance Register</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total Deducted: <b className="text-slate-900">₹{totalTdsDeductedInr.toLocaleString("en-IN")}</b>{" "}
                  • Pending Challan:{" "}
                  <b className="text-amber-700">
                    ₹{(rawData.tdsRecords || []).filter((t) => t.status === "deducted").reduce((acc, t) => acc + t.tdsAmount, 0).toLocaleString("en-IN")}
                  </b>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTdsAddForm((v) => !v)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 inline-flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showTdsAddForm ? "Close Form" : "Log TDS Entry"}</span>
              </button>
            </div>

            {showTdsAddForm && (
              <form onSubmit={handleCreateTdsRecord} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-2.5 text-xs">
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
                  className="sm:col-span-2 py-2 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 transition"
                >
                  Record TDS Deduction
                </button>
              </form>
            )}

            {(rawData.tdsRecords || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No Section 194C / 194J contractor TDS entries logged yet.
              </div>
            ) : (
              <>
              {/* Mobile TDS Cards */}
              <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {(rawData.tdsRecords || []).map((t) => (
                  <div key={t.id} className="p-3 bg-white space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">{t.section}</span>
                          <span className="font-bold text-xs text-slate-950 truncate">{t.partyName}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">{t.pan} • {t.date}</div>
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
                          className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold"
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
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2.5">Sec</th>
                      <th className="px-3 py-2.5">Party &amp; PAN</th>
                      <th className="px-3 py-2.5">Bill Amt</th>
                      <th className="px-3 py-2.5">TDS</th>
                      <th className="px-3 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {(rawData.tdsRecords || []).map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-3 py-2.5 font-mono font-bold text-indigo-700">{t.section}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{t.partyName}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {t.pan} • {t.date}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-semibold">₹{t.billAmount.toLocaleString("en-IN")}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-950">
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
                              className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-[11px] font-bold transition"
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

          {/* Journal Vouchers & Day Book Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-600" />
                  <span>Journal Vouchers &amp; Day Book</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Double-entry accounting ledger ({(rawData.journalVouchers || []).length} vouchers recorded)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportDayBookCSV}
                  className="px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold hover:bg-amber-100 inline-flex items-center gap-1 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoucherAddForm((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showVoucherAddForm ? "Close" : "Post Voucher"}</span>
                </button>
              </div>
            </div>

            {showVoucherAddForm && (
              <form onSubmit={handleCreateVoucher} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-2 gap-2.5 text-xs">
                <ModernSelect
                  value={voucherForm.type}
                  onChange={(e) =>
                    setVoucherForm((p) => ({
                      ...p,
                      type: e.target.value as "sales" | "purchase" | "payment" | "receipt" | "journal",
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
                  className="sm:col-span-2 py-2 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 transition"
                >
                  Post to Day Book
                </button>
              </form>
            )}

            {(rawData.journalVouchers || []).length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No journal vouchers logged yet. Post an adjustment entry to maintain your Day Book.
              </div>
            ) : (
              <>
              {/* Mobile Journal Voucher Cards */}
              <div className="md:hidden divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                {(rawData.journalVouchers || []).slice(0, 6).map((v) => (
                  <div key={v.id} className="p-3 bg-white flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-slate-900">{v.voucherNo}</span>
                        <span className="text-[10px] text-slate-500 uppercase">{v.type} • {v.date}</span>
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
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2.5">Voucher</th>
                      <th className="px-3 py-2.5">Dr / Cr Accounts</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {(rawData.journalVouchers || []).slice(0, 6).map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-bold text-slate-900">{v.voucherNo}</div>
                          <div className="text-[10px] text-slate-500 uppercase">
                            {v.type} • {v.date}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-900 truncate max-w-[230px]">Dr: {v.debitAccount}</div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[230px]">Cr: {v.creditAccount}</div>
                          {v.narration && (
                            <div className="text-[10px] text-slate-400 truncate max-w-[230px]">{v.narration}</div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-950">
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

      {/* EXECUTIVE VISUAL ANALYTICS */}
      <DashboardAnalyticsCharts
        data={data}
        isSimpleMode={isSimpleMode}
        totalSalesInr={totalSalesInr}
        totalPurchasesInr={totalPurchasesInr}
        totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
        totalCreditorsPayablesInr={totalCreditorsPayablesInr}
        totalExpensesInr={totalExpensesInr}
        setActiveView={setActiveView}
      />
    </div>
  );
};
