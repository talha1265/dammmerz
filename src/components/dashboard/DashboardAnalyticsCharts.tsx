"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Layers,
  PieChart,
  Smartphone,
  TrendingUp,
  Users,
} from "lucide-react";
import { MockState, getBranchMeta, getSaleCollectibleDue, getShopSaleCreditDue } from "@/lib/data/mock-db";
import { DashboardViewKey } from "@/components/dashboard/DashboardModals";

export interface DashboardAnalyticsChartsProps {
  data: MockState;
  isSimpleMode: boolean;
  totalSalesInr: number;
  totalPurchasesInr: number;
  totalDebtorsReceivablesInr: number;
  totalCreditorsPayablesInr: number;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setSalesTab?: React.Dispatch<React.SetStateAction<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">>;
  focusLens?: "all" | "money" | "stock";
  totalExpensesInr?: number;
}

const formatCompactInr = (val: number) => {
  const abs = Math.abs(val);
  if (abs >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${Math.round(val).toLocaleString("en-IN")}`;
};

const formatShortDate = (isoOrLabel: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrLabel)) {
    const [, m, d] = isoOrLabel.split("-");
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
    return `${Number(d)} ${months[mIdx]}`;
  }
  return isoOrLabel;
};

export const DashboardAnalyticsCharts: React.FC<DashboardAnalyticsChartsProps> = ({
  data,
  isSimpleMode,
  totalSalesInr,
  totalPurchasesInr,
  totalDebtorsReceivablesInr,
  totalCreditorsPayablesInr,
  setActiveView,
  setSalesTab,
  focusLens = "all",
  totalExpensesInr = 0,
}) => {
  const [hoveredPayLabel, setHoveredPayLabel] = useState<string | null>(null);

  const isProduct = data.businessProfile?.accountType === "product_based";
  const shopSales = data.shopSales || [];
  const orders = data.customerOrders || [];

  const showMoneySection = !isSimpleMode || focusLens === "all" || focusLens === "money";
  const showStockSection = !isSimpleMode || focusLens === "all" || focusLens === "stock";

  const analytics = useMemo(() => {
    const posTotal = isProduct ? shopSales.reduce((acc, s) => acc + s.totalAmount, 0) : 0;
    const grossRevenue = totalSalesInr + posTotal;

    const upiTotal = shopSales.reduce((acc, s) => {
      if (s.paymentMode === "UPI") return acc + s.totalAmount;
      if (s.paymentMode === "CREDIT" && (s.paidAmount || 0) > 0 && (!s.partialMode || s.partialMode === "UPI")) {
        return acc + Math.min(s.totalAmount, s.paidAmount || 0);
      }
      return acc;
    }, 0);
    const cashTotal = shopSales.reduce((acc, s) => {
      if (s.paymentMode === "CASH") return acc + s.totalAmount;
      if (s.paymentMode === "CREDIT" && (s.paidAmount || 0) > 0 && s.partialMode === "CASH") {
        return acc + Math.min(s.totalAmount, s.paidAmount || 0);
      }
      return acc;
    }, 0);
    const cardTotal = shopSales.reduce((acc, s) => {
      if (s.paymentMode === "CARD") return acc + s.totalAmount;
      if (s.paymentMode === "CREDIT" && (s.paidAmount || 0) > 0 && s.partialMode === "CARD") {
        return acc + Math.min(s.totalAmount, s.paidAmount || 0);
      }
      return acc;
    }, 0);
    const posCreditTotal = shopSales.reduce((acc, s) => acc + getShopSaleCreditDue(s), 0);
    const invoicePaidTotal = Math.max(0, totalSalesInr - totalDebtorsReceivablesInr);

    const creditTotal = totalDebtorsReceivablesInr + posCreditTotal;
    const collectedTotal = Math.max(0, grossRevenue - creditTotal);
    const collectionPct = grossRevenue > 0 ? Math.round((collectedTotal / grossRevenue) * 100) : 100;

    const paidPurchases = Math.max(0, totalPurchasesInr - totalCreditorsPayablesInr);
    const cashSurplus = grossRevenue - totalPurchasesInr - totalExpensesInr;

    const paymentSegments = [
      { label: "UPI / Online", value: upiTotal, color: "#4f46e5", dot: "bg-indigo-600" },
      { label: "Cash", value: cashTotal, color: "#10b981", dot: "bg-emerald-500" },
      { label: isSimpleMode ? "Bank / Paid Bills" : "Bank / Card", value: invoicePaidTotal + cardTotal, color: "#0284c7", dot: "bg-sky-600" },
      {
        label: isSimpleMode ? "Credit (Udhar)" : "Credit Pending",
        value: creditTotal,
        color: "#f59e0b",
        dot: "bg-amber-500",
      },
    ].filter((seg) => seg.value > 0);

    // Inventory breakdown + counts
    const catMap = new Map<
      string,
      { category: string; value: number; count: number; lowCount: number; outCount: number }
    >();
    let healthyStockCount = 0;
    let lowStockCount = 0;
    let outStockCount = 0;

    data.inventory.forEach((item) => {
      const cat = item.category || "General";
      const prev = catMap.get(cat) || { category: cat, value: 0, count: 0, lowCount: 0, outCount: 0 };
      const worth = item.currentStock * item.unitCost;
      const isOut = item.currentStock <= 0;
      const isLow = !isOut && (item.currentStock <= item.minThreshold || item.status !== "healthy");
      if (isOut) outStockCount += 1;
      else if (isLow) lowStockCount += 1;
      else healthyStockCount += 1;

      catMap.set(cat, {
        category: cat,
        value: prev.value + worth,
        count: prev.count + 1,
        lowCount: prev.lowCount + (isLow ? 1 : 0),
        outCount: prev.outCount + (isOut ? 1 : 0),
      });
    });

    const categoryRows = Array.from(catMap.values()).sort((a, b) => b.value - a.value);
    const totalInvVal = categoryRows.reduce((acc, r) => acc + r.value, 0);

    // Order funnel
    const activeOrders = orders.filter((o) => o.orderStatus !== "cancelled");
    const funnelCounts = {
      new_order: activeOrders.filter((o) => o.orderStatus === "new_order").length,
      packed: activeOrders.filter((o) => o.orderStatus === "packed").length,
      dispatched: activeOrders.filter((o) => o.orderStatus === "dispatched").length,
      delivered: activeOrders.filter((o) => o.orderStatus === "delivered").length,
      total: activeOrders.length,
    };

    // Pending Credit Parties ("Kinse Paisa Lena Hai")
    const debtorMap = new Map<
      string,
      { name: string; phone: string; pendingAmount: number; entries: number }
    >();
    const addDebtor = (rawName: string, amount: number, phone = "") => {
      if (amount <= 0) return;
      const cleanName = (rawName || "Walk-In Party").trim();
      const key = cleanName.toLowerCase();
      const prev = debtorMap.get(key) || { name: cleanName, phone, pendingAmount: 0, entries: 0 };
      debtorMap.set(key, {
        name: prev.name,
        phone: prev.phone || phone,
        pendingAmount: prev.pendingAmount + amount,
        entries: prev.entries + 1,
      });
    };

    data.sales.forEach((s) => {
      if (s.paymentStatus === "unpaid" || s.paymentStatus === "partial") {
        addDebtor(s.clientName, getSaleCollectibleDue(s));
      }
    });
    orders.forEach((o) => {
      if (
        !o.convertedToInvoice &&
        o.orderStatus !== "cancelled" &&
        (o.paymentStatus === "unpaid" || o.paymentStatus === "cod")
      ) {
        addDebtor(o.customerName, o.totalAmount, o.customerPhone || "");
      }
    });
    shopSales.forEach((b) => {
      if (b.paymentMode === "CREDIT") {
        addDebtor(b.customerName, getShopSaleCreditDue(b), b.customerPhone || "");
      }
    });

    const topDebtors = Array.from(debtorMap.values())
      .sort((a, b) => b.pendingAmount - a.pendingAmount)
      .slice(0, 5);

    // Clean Bar Timeline (Bikri Graph)
    type BarBucket = {
      key: string;
      label: string;
      collected: number;
      credit: number;
      total: number;
    };
    const dateMap = new Map<string, BarBucket>();
    const pushBucket = (dateKey: string, collectedAmt: number, creditAmt: number) => {
      const k = dateKey || "Today";
      const prev = dateMap.get(k) || {
        key: k,
        label: formatShortDate(k),
        collected: 0,
        credit: 0,
        total: 0,
      };
      dateMap.set(k, {
        ...prev,
        collected: prev.collected + collectedAmt,
        credit: prev.credit + creditAmt,
        total: prev.total + collectedAmt + creditAmt,
      });
    };

    shopSales.forEach((b) => {
      const creditDue = getShopSaleCreditDue(b);
      pushBucket(b.date, Math.max(0, b.totalAmount - creditDue), creditDue);
    });
    orders.forEach((o) => {
      if (o.orderStatus !== "cancelled" && !o.convertedToInvoice) {
        if (o.paymentStatus === "paid") pushBucket(o.orderDate, o.totalAmount, 0);
        else pushBucket(o.orderDate, 0, o.totalAmount);
      }
    });
    data.sales.forEach((s) => {
      if (s.paymentStatus === "paid") pushBucket(s.dueDate, s.totalAmount, 0);
      else {
        const creditDue = getSaleCollectibleDue(s);
        pushBucket(s.dueDate, Math.max(0, s.totalAmount - creditDue), creditDue);
      }
    });

    let salesBars = Array.from(dateMap.values()).sort((a, b) => a.key.localeCompare(b.key)).slice(-7);
    if (salesBars.length === 1) {
      const entryBars: BarBucket[] = [];
      shopSales.slice(-4).forEach((b) => {
        const creditDue = getShopSaleCreditDue(b);
        entryBars.push({
          key: `POS-${b.id}`,
          label: b.customerName.split(" ")[0].slice(0, 8) || b.billNumber.slice(-4),
          collected: Math.max(0, b.totalAmount - creditDue),
          credit: creditDue,
          total: b.totalAmount,
        });
      });
      data.sales.slice(-3).forEach((s) => {
        const creditDue = s.paymentStatus === "paid" ? 0 : getSaleCollectibleDue(s);
        entryBars.push({
          key: `INV-${s.id}`,
          label: s.clientName.split(" ")[0].slice(0, 8) || s.invoiceNumber.slice(-4),
          collected: Math.max(0, s.totalAmount - creditDue),
          credit: creditDue,
          total: s.totalAmount,
        });
      });
      if (entryBars.length >= 2) salesBars = entryBars.slice(-6);
    }

    return {
      grossRevenue,
      collectedTotal,
      creditTotal,
      collectionPct,
      paidPurchases,
      cashSurplus,
      paymentSegments,
      categoryRows,
      totalInvVal,
      healthyStockCount,
      lowStockCount,
      outStockCount,
      funnelCounts,
      topDebtors,
      salesBars,
    };
  }, [
    isProduct,
    shopSales,
    orders,
    totalSalesInr,
    totalPurchasesInr,
    totalDebtorsReceivablesInr,
    totalCreditorsPayablesInr,
    totalExpensesInr,
    data.inventory,
    data.sales,
    isSimpleMode,
  ]);

  const r = 40;
  const circumference = 2 * Math.PI * r;
  const maxCashFlowBar = Math.max(analytics.grossRevenue, totalPurchasesInr, 1);
  const maxBarTotal = Math.max(...analytics.salesBars.map((b) => b.total), 1);

  const activePaySegment = hoveredPayLabel
    ? analytics.paymentSegments.find((s) => s.label === hoveredPayLabel) || null
    : null;

  if (isSimpleMode) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 min-w-0">
        {/* 1. CLEAN ROUNDED BAR CHART — ANYONE CAN READ AT A GLANCE */}
        {showMoneySection && (
          <div className="min-w-0 w-full overflow-hidden lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs flex flex-col justify-between gap-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Sales Summary Chart (Bikri Ka Graph)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Green = Cash / UPI Received • Amber = Credit Due (Udhar)
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold text-slate-400">Net Profit (Bachat)</p>
                <p
                  className={`text-sm font-extrabold tabular-nums ${
                    analytics.cashSurplus >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {analytics.cashSurplus >= 0 ? "+" : ""}
                  ₹{analytics.cashSurplus.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {analytics.salesBars.length === 0 ? (
              <div className="py-12 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500">
                Your sales graph will appear here as soon as you save your first bill.
              </div>
            ) : (
              <div className="pt-4">
                <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-4 items-end h-44 px-1 border-b border-slate-200 pb-2">
                  {analytics.salesBars.map((bar) => {
                    const totalH = Math.max(12, Math.round((bar.total / maxBarTotal) * 130));
                    const collectedShare = bar.total > 0 ? Math.round((bar.collected / bar.total) * 100) : 0;
                    const creditShare = 100 - collectedShare;
                    return (
                      <div key={bar.key} className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
                        <span className="text-[11px] font-bold text-slate-700 tabular-nums truncate max-w-full">
                          {formatCompactInr(bar.total)}
                        </span>
                        <div
                          style={{ height: `${totalH}px` }}
                          className="w-full max-w-[44px] rounded-t-xl overflow-hidden bg-slate-100 flex flex-col justify-end shadow-xs"
                        >
                          {creditShare > 0 && (
                            <div
                              style={{ height: `${creditShare}%` }}
                              className="w-full bg-amber-400 transition-all duration-500"
                            />
                          )}
                          {collectedShare > 0 && (
                            <div
                              style={{ height: `${collectedShare}%` }}
                              className="w-full bg-emerald-500 transition-all duration-500"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="grid grid-flow-col auto-cols-fr gap-2 sm:gap-4 pt-2 px-1">
                  {analytics.salesBars.map((bar) => (
                    <span
                      key={bar.key}
                      className="text-center text-[11px] font-semibold text-slate-500 truncate"
                    >
                      {bar.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="p-2.5 sm:p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <span className="text-slate-600 font-medium block text-[11px]">Received (Jama)</span>
                <span className="text-sm sm:text-base font-bold text-emerald-700 tabular-nums mt-0.5 block truncate">
                  ₹{analytics.collectedTotal.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <span className="text-slate-600 font-medium block text-[11px]">Purchased (Kharid)</span>
                <span className="text-sm sm:text-base font-bold text-slate-900 tabular-nums mt-0.5 block truncate">
                  ₹{totalPurchasesInr.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="p-2.5 sm:p-3 rounded-xl bg-rose-50/60 border border-rose-100">
                <span className="text-slate-600 font-medium block text-[11px]">Expenses (Kharch)</span>
                <span className="text-sm sm:text-base font-bold text-rose-700 tabular-nums mt-0.5 block truncate">
                  ₹{totalExpensesInr.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 2. CLEAN PAYMENT SPLIT & COLLECTION RING (5 cols) */}
        {showMoneySection && (
          <div className="min-w-0 w-full overflow-hidden lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  How Money Came In (Payment)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {analytics.collectionPct}% of sales collected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("sales")}
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-0.5"
              >
                <span>Bills</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {analytics.paymentSegments.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Save a Cash, UPI, or Credit bill to see your payment breakdown.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 py-1">
                <div className="relative w-32 h-32 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
                    {(() => {
                      const segSum = analytics.paymentSegments.reduce((a, b) => a + b.value, 0) || 1;
                      let cumulative = 0;
                      return analytics.paymentSegments.map((seg) => {
                        const len = (seg.value / segSum) * circumference;
                        const offset = -cumulative;
                        cumulative += len;
                        const isFocused = hoveredPayLabel === seg.label;
                        return (
                          <circle
                            key={seg.label}
                            cx="50"
                            cy="50"
                            r={r}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth={isFocused ? "17" : "14"}
                            strokeDasharray={`${len} ${circumference}`}
                            strokeDashoffset={offset}
                            className="cursor-pointer transition-all duration-200"
                            onMouseEnter={() => setHoveredPayLabel(seg.label)}
                            onMouseLeave={() => setHoveredPayLabel(null)}
                            onClick={() => setHoveredPayLabel(isFocused ? null : seg.label)}
                          />
                        );
                      });
                    })()}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-2">
                    <span className="text-[10px] font-semibold text-slate-400 truncate max-w-full">
                      {activePaySegment ? activePaySegment.label.split(" ")[0] : "Collected"}
                    </span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                      {activePaySegment ? formatCompactInr(activePaySegment.value) : `${analytics.collectionPct}%`}
                    </span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2.5 text-xs">
                  {analytics.paymentSegments.map((seg) => {
                    const segSum = analytics.paymentSegments.reduce((a, b) => a + b.value, 0) || 1;
                    const pct = Math.round((seg.value / segSum) * 100);
                    return (
                      <button
                        type="button"
                        key={seg.label}
                        onMouseEnter={() => setHoveredPayLabel(seg.label)}
                        onMouseLeave={() => setHoveredPayLabel(null)}
                        onClick={() => setHoveredPayLabel(hoveredPayLabel === seg.label ? null : seg.label)}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-slate-50/80 hover:bg-slate-100 transition text-left"
                      >
                        <span className="inline-flex items-center gap-2 text-slate-700 font-semibold truncate">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dot}`} />
                          <span className="truncate">{seg.label}</span>
                        </span>
                        <span className="font-bold text-slate-900 shrink-0 tabular-nums">
                          {pct}% ({formatCompactInr(seg.value)})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. WHO OWES YOU MONEY ("KINSE PAISA LENA HAI") — 6 COLS */}
        {showMoneySection && (
          <div className="min-w-0 w-full overflow-hidden lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-4 h-4 text-amber-600" />
                  <span>To Collect List (Udhar Lena Hai)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tap Remind to send a polite payment message on WhatsApp
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (setSalesTab) setSalesTab("customers");
                  setActiveView("sales");
                }}
                className="text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
              >
                <span>All Parties</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {analytics.topDebtors.length === 0 ? (
              <div className="py-8 text-center text-xs text-emerald-700 font-semibold bg-emerald-50/60 rounded-xl border border-dashed border-emerald-200">
                No pending customer credit (koi udhar baki nahi hai).
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.topDebtors.slice(0, 4).map((party) => {
                  const topVal = Math.max(analytics.topDebtors[0]?.pendingAmount || 1, 1);
                  const pct = Math.max(10, Math.round((party.pendingAmount / topVal) * 100));
                  const digits = party.phone.replace(/\D/g, "");
                  const waUrl =
                    digits.length >= 10
                      ? `https://wa.me/${digits.startsWith("91") ? digits : `91${digits.slice(-10)}`}?text=${encodeURIComponent(
                          `Namaste ${party.name} ji, ${data.businessProfile?.companyName || "Dammerz"} ke hisab se aapka ₹${party.pendingAmount.toLocaleString("en-IN")} payment pending hai. Kripya clear karein. Dhanyawad!`
                        )}`
                      : `https://wa.me/?text=${encodeURIComponent(
                          `Namaste ${party.name} ji, ${data.businessProfile?.companyName || "Dammerz"} ke hisab se aapka ₹${party.pendingAmount.toLocaleString("en-IN")} payment pending hai.`
                        )}`;

                  return (
                    <div key={party.name} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900 truncate">{party.name}</span>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-bold text-amber-700 tabular-nums">
                            ₹{party.pendingAmount.toLocaleString("en-IN")}
                          </span>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-bold transition"
                          >
                            <Smartphone className="w-3 h-3" />
                            <span>Remind</span>
                          </a>
                        </div>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-amber-400 transition-all duration-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4. STOCK HEALTH & VALUE BY CATEGORY — 6 COLS */}
        {showStockSection && (
          <div className="min-w-0 w-full overflow-hidden lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Stock Status (Godown Maal)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Where your inventory money is stocked
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView("inventory")}
                className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-0.5"
              >
                <span>Open Stock</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {data.inventory.length > 0 && (
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70">
                  <p className="text-lg font-extrabold text-emerald-700 tabular-nums">{analytics.healthyStockCount}</p>
                  <p className="text-[11px] font-semibold text-emerald-900">Healthy (Thik)</p>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70">
                  <p className="text-lg font-extrabold text-amber-700 tabular-nums">{analytics.lowStockCount}</p>
                  <p className="text-[11px] font-semibold text-amber-900">Low (Kam)</p>
                </div>
                <div className="p-2.5 rounded-xl bg-red-50/80 border border-red-200/70">
                  <p className="text-lg font-extrabold text-red-700 tabular-nums">{analytics.outStockCount}</p>
                  <p className="text-[11px] font-semibold text-red-900">Out (Khatam)</p>
                </div>
              </div>
            )}

            {analytics.categoryRows.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                Add items in Stock to see value breakdown here.
              </div>
            ) : (
              <div className="space-y-3">
                {analytics.categoryRows.slice(0, 4).map((row) => {
                  const sharePct =
                    analytics.totalInvVal > 0 ? Math.max(6, Math.round((row.value / analytics.totalInvVal) * 100)) : 0;
                  const barColor =
                    row.outCount > 0 ? "bg-red-500" : row.lowCount > 0 ? "bg-amber-500" : "bg-blue-600";
                  return (
                    <div
                      key={row.category}
                      onClick={() => setActiveView("inventory")}
                      className="space-y-1 cursor-pointer group"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800 group-hover:text-blue-700 truncate">
                          {row.category} ({row.count})
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums shrink-0">
                          ₹{row.value.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${sharePct}%` }}
                          className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 5. WHEN STOCK LENS IS SELECTED ONLY, ALSO SHOW SIMPLE ORDER STAGES + BRANCH SALES */}
        {focusLens === "stock" && (
          <div className="min-w-0 w-full overflow-hidden lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {isProduct ? "Orders & Branch Sales" : "Project Progress"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Live summary across your locations</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView(isProduct ? "shops" : "sites")}
                className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isProduct ? (
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-2 text-center text-xs font-bold">
                  <div className="p-2.5 rounded-xl bg-blue-50 text-blue-900">
                    <div className="text-base font-extrabold tabular-nums">{analytics.funnelCounts.new_order}</div>
                    <div className="text-[11px] font-medium">New</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-900">
                    <div className="text-base font-extrabold tabular-nums">{analytics.funnelCounts.packed}</div>
                    <div className="text-[11px] font-medium">Packed</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 text-amber-900">
                    <div className="text-base font-extrabold tabular-nums">{analytics.funnelCounts.dispatched}</div>
                    <div className="text-[11px] font-medium">Sent</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900">
                    <div className="text-base font-extrabold tabular-nums">{analytics.funnelCounts.delivered}</div>
                    <div className="text-[11px] font-medium">Delivered</div>
                  </div>
                </div>
                {(data.shops || []).slice(0, 3).map((shp) => {
                  const posRev = shopSales.filter((b) => b.shopId === shp.id).reduce((a, b) => a + b.totalAmount, 0);
                  const invRev = data.sales.filter((s) => s.siteId === shp.id).reduce((a, b) => a + b.totalAmount, 0);
                  const actual = posRev + invRev;
                  const target = Math.max(shp.monthlyTurnoverInr || 100000, actual, 1);
                  const pct = Math.min(100, Math.max(actual > 0 ? 8 : 3, Math.round((actual / target) * 100)));
                  return (
                    <div key={shp.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-800">
                        <span className="truncate">{shp.name}</span>
                        <span className="text-emerald-700 tabular-nums">₹{actual.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-emerald-500" />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                {data.sites.slice(0, 4).map((site) => (
                  <div key={site.id} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-800">
                      <span className="truncate">{site.name}</span>
                      <span className="tabular-nums">{site.progressPercent}% Done</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div style={{ width: `${site.progressPercent}%` }} className="h-full rounded-full bg-blue-600" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // MID-SIZE / ENTERPRISE VIEW (Pure English, Clean Executive Layout)
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 min-w-0">
      {/* 1. CASH INFLOW vs OUTFLOW + COLLECTION GAUGE (7 cols) */}
      <div className="min-w-0 w-full overflow-hidden lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>{isProduct ? "Cashflow, Collection Efficiency & Margin" : "Money Coming In vs Going Out"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isProduct
                ? "Collected inflows vs pending receivables against paid purchases and supplier payables"
                : "Client payments received and due compared with supplier bills & spending"}
            </p>
          </div>
          <span
            className={`text-xs font-extrabold px-2.5 py-1 rounded-full border tabular-nums ${
              analytics.cashSurplus >= 0
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-700 border-red-200"
            }`}
          >
            Net Surplus: {analytics.cashSurplus >= 0 ? "+" : ""}
            {formatCompactInr(analytics.cashSurplus)}
          </span>
        </div>

        <div className="grid sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-8 space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>Total Revenue</span>
                <span className="font-mono text-slate-950 tabular-nums">
                  ₹{analytics.grossRevenue.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
                {analytics.grossRevenue > 0 && (
                  <>
                    <div
                      style={{ width: `${(analytics.collectedTotal / maxCashFlowBar) * 100}%` }}
                      className="h-full bg-emerald-600 transition-all duration-500"
                    />
                    <div
                      style={{ width: `${(analytics.creditTotal / maxCashFlowBar) * 100}%` }}
                      className="h-full bg-amber-400 transition-all duration-500"
                    />
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Collected: <b className="tabular-nums">₹{analytics.collectedTotal.toLocaleString("en-IN")}</b>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Receivable: <b className="text-amber-700 tabular-nums">₹{analytics.creditTotal.toLocaleString("en-IN")}</b>
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>Purchases &amp; Outflow</span>
                <span className="font-mono text-slate-950 tabular-nums">
                  ₹{totalPurchasesInr.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="w-full h-4 bg-slate-100 rounded-full overflow-hidden flex">
                {totalPurchasesInr > 0 && (
                  <>
                    <div
                      style={{ width: `${(analytics.paidPurchases / maxCashFlowBar) * 100}%` }}
                      className="h-full bg-slate-800 transition-all duration-500"
                    />
                    <div
                      style={{ width: `${(totalCreditorsPayablesInr / maxCashFlowBar) * 100}%` }}
                      className="h-full bg-red-500 transition-all duration-500"
                    />
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                  Paid Out: <b className="tabular-nums">₹{analytics.paidPurchases.toLocaleString("en-IN")}</b>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  Payable: <b className="text-red-700 tabular-nums">₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}</b>
                </span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-4 flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div className="relative w-24 h-24 flex items-center justify-center">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
                <circle
                  cx="50"
                  cy="50"
                  r={r}
                  fill="none"
                  stroke={analytics.collectionPct >= 75 ? "#059669" : analytics.collectionPct >= 45 ? "#f59e0b" : "#dc2626"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(analytics.collectionPct / 100) * circumference} ${circumference}`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-black text-slate-950 leading-none tabular-nums">
                  {analytics.collectionPct}%
                </span>
                <span className="text-[9px] font-bold uppercase text-slate-500 mt-0.5">Collected</span>
              </div>
            </div>
            <p className="text-[11px] font-bold text-slate-700 mt-1 text-center">
              {analytics.grossRevenue === 0 ? "No sales yet" : "Recovery Ratio"}
            </p>
          </div>
        </div>
      </div>

      {/* 2. PAYMENT MODE & CREDIT DONUT CHART (5 cols) */}
      <div className="min-w-0 w-full overflow-hidden lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-indigo-600" />
              <span>{isProduct ? "Payment Mix & Credit Split" : "How Clients Pay You"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">UPI, Cash, Bank vs Pending Credit</p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView("sales")}
            className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-0.5"
          >
            <span>Details</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {analytics.paymentSegments.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Log a Cash, UPI, or Credit bill to view live payment split.
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
                {(() => {
                  const segSum = analytics.paymentSegments.reduce((a, b) => a + b.value, 0) || 1;
                  let cumulative = 0;
                  return analytics.paymentSegments.map((seg) => {
                    const len = (seg.value / segSum) * circumference;
                    const offset = -cumulative;
                    cumulative += len;
                    return (
                      <circle
                        key={seg.label}
                        cx="50"
                        cy="50"
                        r={r}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="14"
                        strokeDasharray={`${len} ${circumference}`}
                        strokeDashoffset={offset}
                      />
                    );
                  });
                })()}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] font-bold text-slate-400 uppercase">Total</span>
                <span className="text-xs font-black text-slate-950 tabular-nums">{formatCompactInr(analytics.grossRevenue)}</span>
              </div>
            </div>

            <div className="flex-1 min-w-0 space-y-2 text-xs">
              {analytics.paymentSegments.map((seg) => {
                const segSum = analytics.paymentSegments.reduce((a, b) => a + b.value, 0) || 1;
                const pct = Math.round((seg.value / segSum) * 100);
                return (
                  <div key={seg.label} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-slate-700 font-semibold truncate">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.dot}`} />
                      <span className="truncate">{seg.label}</span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 shrink-0 text-[11px] tabular-nums">
                      {pct}% • {formatCompactInr(seg.value)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3. CATEGORY STOCK HEALTH & VALUATION BAR CHART (6 cols) */}
      <div className="min-w-0 w-full overflow-hidden lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>{isProduct ? "Inventory Valuation by Category" : "Material Stock Value"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Color shows stock health: Green = Healthy • Amber = Low • Red = Out
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView("inventory")}
            className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5"
          >
            <span>Manage</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {analytics.categoryRows.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Add inventory items to visualize stock valuation across categories.
          </div>
        ) : (
          <div className="space-y-3">
            {analytics.categoryRows.slice(0, 5).map((row) => {
              const sharePct =
                analytics.totalInvVal > 0 ? Math.max(4, Math.round((row.value / analytics.totalInvVal) * 100)) : 0;
              const barColor =
                row.outCount > 0 ? "bg-red-500" : row.lowCount > 0 ? "bg-amber-500" : "bg-emerald-600";
              return (
                <div
                  key={row.category}
                  onClick={() => setActiveView("inventory")}
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 group-hover:text-blue-700 transition">
                      {row.category}{" "}
                      <span className="text-[10px] font-semibold text-slate-400">
                        ({row.count} {row.count === 1 ? "item" : "items"}
                        {row.outCount > 0 ? ` • ${row.outCount} out` : row.lowCount > 0 ? ` • ${row.lowCount} low` : ""})
                      </span>
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      ₹{row.value.toLocaleString("en-IN")} ({sharePct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={{ width: `${sharePct}%` }}
                      className={`h-full rounded-full ${barColor} transition-all duration-500`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. BRANCH / UNIT OUTPUT & ORDER PIPELINE FUNNEL (6 cols) */}
      <div className="min-w-0 w-full overflow-hidden lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>{isProduct ? "Orders Pipeline & Branch Performance" : "Project Budget vs Billed & Spent"}</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {isProduct
                ? "Order fulfillment stages & turnover against branch target"
                : "Green bar = billed to client • Blue/Red bar = spent so far"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveView(isProduct ? "shops" : "sites")}
            className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5"
          >
            <span>View All</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {isProduct ? (
          <div className="space-y-4">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                <span>Order Pipeline ({analytics.funnelCounts.total} Active)</span>
                <span className="text-indigo-700">{analytics.funnelCounts.delivered} Delivered</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold">
                <div className="p-1.5 rounded-lg bg-blue-100/80 text-blue-900">
                  <div className="text-sm font-black">{analytics.funnelCounts.new_order}</div>
                  <div>New</div>
                </div>
                <div className="p-1.5 rounded-lg bg-indigo-100/80 text-indigo-900">
                  <div className="text-sm font-black">{analytics.funnelCounts.packed}</div>
                  <div>Packed</div>
                </div>
                <div className="p-1.5 rounded-lg bg-amber-100/80 text-amber-900">
                  <div className="text-sm font-black">{analytics.funnelCounts.dispatched}</div>
                  <div>Dispatched</div>
                </div>
                <div className="p-1.5 rounded-lg bg-emerald-100/80 text-emerald-900">
                  <div className="text-sm font-black">{analytics.funnelCounts.delivered}</div>
                  <div>Delivered</div>
                </div>
              </div>
            </div>

            {(data.shops || []).length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">Add shops or factory units to compare branch performance.</p>
            ) : (
              <div className="space-y-2.5">
                {(data.shops || []).slice(0, 3).map((shp) => {
                  const posRev = shopSales.filter((b) => b.shopId === shp.id).reduce((a, b) => a + b.totalAmount, 0);
                  const invRev = data.sales.filter((s) => s.siteId === shp.id).reduce((a, b) => a + b.totalAmount, 0);
                  const actual = posRev + invRev;
                  const target = Math.max(shp.monthlyTurnoverInr || 100000, actual, 1);
                  const pct = Math.min(100, Math.max(actual > 0 ? 8 : 3, Math.round((actual / target) * 100)));
                  const meta = getBranchMeta(shp.branchType);
                  return (
                    <div key={shp.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 truncate">
                          {shp.name}{" "}
                          <span className="text-[10px] font-semibold text-slate-400">({meta.shortLabel})</span>
                        </span>
                        <span className="font-mono font-bold text-emerald-700 shrink-0 text-[11px] tabular-nums">
                          {formatCompactInr(actual)} / {formatCompactInr(target)}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full rounded-full ${meta.isManufacturing ? "bg-indigo-600" : "bg-emerald-600"}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : data.sites.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            Add project sites to track budget vs billed progress.
          </div>
        ) : (
          <div className="space-y-3">
            {data.sites.slice(0, 4).map((site) => {
              const billed = data.sales
                .filter((s) => s.siteId === site.id || s.siteName === site.name)
                .reduce((a, s) => a + s.totalAmount, 0);
              const poBurn = data.purchases
                .filter((p) => p.siteId === site.id || p.siteName === site.name)
                .reduce((a, p) => a + p.totalAmount, 0);
              const spent = Math.max(site.spent || 0, poBurn);
              const budget = Math.max(site.budget, 1);
              const billedPct = Math.min(100, Math.max(billed > 0 ? 5 : 2, Math.round((billed / budget) * 100)));
              const spentPct = Math.min(100, Math.max(spent > 0 ? 5 : 2, Math.round((spent / budget) * 100)));
              const isOverBurn = spent > site.budget;
              return (
                <div key={site.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800 gap-2">
                    <span className="truncate">{site.name}</span>
                    <span className="font-mono text-[11px] text-slate-600 shrink-0 tabular-nums">
                      Billed <b className="text-emerald-700">{formatCompactInr(billed)}</b> • Spent{" "}
                      <b className={isOverBurn ? "text-red-700" : "text-slate-900"}>{formatCompactInr(spent)}</b> / {formatCompactInr(budget)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden" title="Client Billed vs Contract Budget">
                      <div style={{ width: `${billedPct}%` }} className="h-full rounded-full bg-emerald-600 transition-all duration-500" />
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden" title="Actual Burn vs Contract Budget">
                      <div
                        style={{ width: `${spentPct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${isOverBurn ? "bg-red-500" : "bg-blue-500"}`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
