"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Bot,
  CheckCircle2,
  ClipboardList,
  HardHat,
  Lock,
  Pencil,
  Plus,
  Receipt,
  ShieldAlert,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { MockState, UserRole, getSaleCollectibleDue } from "@/lib/data/mock-db";
import type { AgenticActionItem, AgenticCopilotPlan } from "@/app/api/ai/agentic-copilot/route";
import { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { DashboardAnalyticsCharts } from "@/components/dashboard/DashboardAnalyticsCharts";

export interface SiteFinancialSummary {
  sitePurchasesInr: number;
  siteWagesInr: number;
  siteExpensesInr: number;
  siteBilledInr: number;
  liveSpentInr: number;
  netMarginInr: number;
}

export interface ServiceMidOverviewProps {
  data: MockState;
  allSites: MockState["sites"];
  allStaff: MockState["staff"];
  userRole: UserRole;
  todayIsoDate: string;
  currentDayOfMonth: number;
  activeLocationLabel: string | null;
  selectedSiteFilter: number | "all";
  onClearLocationFilter: () => void;
  onSelectSiteFilter: (siteId: number) => void;
  totalSalesInr: number;
  totalPurchasesInr: number;
  totalExpensesInr: number;
  totalDebtorsReceivablesInr: number;
  totalCreditorsPayablesInr: number;
  grossProfitInr: number;
  netGstPayableInr: number;
  pendingApprovalsCount: number;
  getStaffDayStatus: (st: MockState["staff"][0], day: number) => "present" | "half_day" | "absent" | "unmarked" | "future";
  getSiteFinancials: (site: MockState["sites"][number]) => SiteFinancialSummary;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setSalesTab: React.Dispatch<React.SetStateAction<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">>;
  setInventoryTab: React.Dispatch<React.SetStateAction<"stock" | "warehouses" | "transfers" | "grn" | "issues">>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onOpenDprModal: (siteId?: number) => void;
  onOpenSaleForSite: (site: MockState["sites"][number]) => void;
  onOpenReceivePaymentForClient: (clientName: string, dueAmount: number) => void;
  onViewInvoiceSlip: (sale: MockState["sales"][number]) => void;
  handleLoadSampleTemplate: () => void;
  handleClearAllData: () => void;
  hasDemoData?: boolean;
  handleApprovalAction: (id: number, action: "approve" | "reject") => Promise<boolean>;
  openEditApprovalModal: (item: MockState["approvalQueue"][0]) => void;
  whatsappLogs: Array<{ from: string; text: string; time: string; isOwner: boolean }>;
  agenticGoal: string;
  setAgenticGoal: React.Dispatch<React.SetStateAction<string>>;
  isAgenticLoading: boolean;
  handleRunAgenticCopilot: () => void;
  agenticPlan: AgenticCopilotPlan | null;
  handleStageAgenticAction: (act: AgenticActionItem) => void;
  showToast: (msg: string) => void;
}

const formatCompact = (amount: number): string => {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
};

export const ServiceMidOverview: React.FC<ServiceMidOverviewProps> = ({
  data,
  allSites,
  allStaff,
  userRole,
  todayIsoDate,
  currentDayOfMonth,
  activeLocationLabel,
  selectedSiteFilter,
  onClearLocationFilter,
  onSelectSiteFilter,
  totalSalesInr,
  totalPurchasesInr,
  totalExpensesInr,
  totalDebtorsReceivablesInr,
  totalCreditorsPayablesInr,
  grossProfitInr,
  pendingApprovalsCount,
  getStaffDayStatus,
  getSiteFinancials,
  setActiveView,
  setSalesTab,
  setInventoryTab,
  setModalOpen,
  onOpenDprModal,
  onOpenSaleForSite,
  onOpenReceivePaymentForClient,
  onViewInvoiceSlip,
  handleLoadSampleTemplate,
  handleClearAllData,
  hasDemoData = false,
  handleApprovalAction,
  openEditApprovalModal,
  whatsappLogs,
  agenticGoal,
  setAgenticGoal,
  isAgenticLoading,
  handleRunAgenticCopilot,
  agenticPlan,
  handleStageAgenticAction,
  showToast,
}) => {
  const [watchlistTab, setWatchlistTab] = useState<"receivables" | "tenders">("receivables");

  const activeSites = allSites.filter((s) => s.status === "in_progress");
  const sitesMissingDpr = activeSites.filter(
    (s) =>
      !data.dailyReports.some(
        (r) => (r.siteId === s.id || r.siteName === s.name) && r.date === todayIsoDate
      )
  );
  const presentTodayCount = data.staff.filter(
    (st) => getStaffDayStatus(st, currentDayOfMonth) === "present"
  ).length;
  const inTransitMtnCount = (data.stockTransfers || []).filter((t) => t.status === "in_transit").length;
  const openPoCount = data.purchases.filter((p) => p.deliveryStatus !== "delivered").length;

  const unreleasedRetentionInr = data.sales
    .filter((s) => (s.retentionHeld || 0) > 0 && !s.retentionReleased)
    .reduce((acc, s) => acc + (s.retentionHeld || 0), 0);
  const openTenders = data.tenders.filter((t) => t.status !== "rejected" && t.status !== "awarded");

  const collectedInr = Math.max(0, totalSalesInr - totalDebtorsReceivablesInr - unreleasedRetentionInr);
  const collectionPct = totalSalesInr > 0 ? Math.min(100, Math.round((collectedInr / totalSalesInr) * 100)) : 0;

  const unpaidInvoices = data.sales.filter((s) => s.paymentStatus !== "paid" && getSaleCollectibleDue(s) > 0);
  const pendingApprovalItems = data.approvalQueue.filter((q) => q.status === "pending");

  // Calm priority action nudges — only show items that actually need attention
  const attentionItems: Array<{
    key: string;
    tone: "amber" | "blue" | "emerald" | "indigo";
    title: string;
    detail: string;
    ctaLabel: string;
    onClick: () => void;
  }> = [];

  if (sitesMissingDpr.length > 0) {
    attentionItems.push({
      key: "dpr",
      tone: "blue",
      title: `${sitesMissingDpr.length} ${sitesMissingDpr.length === 1 ? "project needs" : "projects need"} today's work update`,
      detail: `Log workers present & work done for ${sitesMissingDpr[0]?.name || "active site"}`,
      ctaLabel: "Update Now",
      onClick: () => onOpenDprModal(sitesMissingDpr[0]?.id),
    });
  }
  if (pendingApprovalsCount > 0) {
    attentionItems.push({
      key: "approvals",
      tone: "amber",
      title: `${pendingApprovalsCount} team ${pendingApprovalsCount === 1 ? "update is" : "updates are"} waiting for your OK`,
      detail: "Confirm or decline logs sent by your site staff",
      ctaLabel: "Review",
      onClick: () => setActiveView("approvals"),
    });
  }
  if (totalDebtorsReceivablesInr > 0) {
    attentionItems.push({
      key: "collect",
      tone: "emerald",
      title: `₹${totalDebtorsReceivablesInr.toLocaleString("en-IN")} due from client bills`,
      detail: `${unpaidInvoices.length} unpaid ${unpaidInvoices.length === 1 ? "bill" : "bills"} ready to collect or remind`,
      ctaLabel: "Collect Money",
      onClick: () => setModalOpen("customer_payment"),
    });
  }
  if (openPoCount > 0 || inTransitMtnCount > 0) {
    attentionItems.push({
      key: "deliveries",
      tone: "indigo",
      title: `${openPoCount + inTransitMtnCount} material ${openPoCount + inTransitMtnCount === 1 ? "delivery" : "deliveries"} pending`,
      detail: "Confirm when materials reach the project site",
      ctaLabel: "Check Deliveries",
      onClick: () => {
        setInventoryTab("grn");
        setActiveView("inventory");
      },
    });
  }

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-7xl mx-auto min-w-0">
      {/* First-Time Empty Workspace Quick Start */}
      {userRole === "owner" &&
        data.inventory.length === 0 &&
        data.sales.length === 0 &&
        allSites.length === 0 && (
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-950">
                  New here? Try Dammerz with Sample Project Data
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Load sample projects, client bills, attendance, and material stock in 1 click to explore how everything works (you can clear it anytime).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleTemplate}
              className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Load Sample Data</span>
            </button>
          </div>
        )}

      {/* Mobile Clear Demo Data Banner (shown after loading sample data) */}
      {userRole === "owner" && hasDemoData && (
        <div className="md:hidden rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-950">Sample Demo Data Active</p>
            <p className="text-[11px] text-amber-800/90 mt-0.5">
              Clear sample records anytime to start with a clean workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearAllData}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold hover:bg-red-50 active:scale-95 transition shadow-2xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Demo Data</span>
          </button>
        </div>
      )}

      {/* Active Site Scope Banner */}
      {activeLocationLabel && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-blue-950 flex items-center gap-2">
            <HardHat className="w-3.5 h-3.5 text-blue-600" />
            <span>
              Currently viewing one project only: <b>{activeLocationLabel}</b>
            </span>
          </span>
          <button
            type="button"
            onClick={onClearLocationFilter}
            className="px-3 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 font-bold hover:bg-blue-100 transition"
          >
            Show All Projects
          </button>
        </div>
      )}

      {/* 1. WELCOME HEADER & THUMB-FRIENDLY PRIMARY ACTIONS */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 sm:bg-none sm:bg-white rounded-2xl border border-slate-800 sm:border-slate-200/90 p-4 sm:p-6 shadow-md sm:shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1.5 sm:space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 sm:bg-emerald-50 sm:border-emerald-200 sm:text-emerald-800 text-[10.5px] sm:text-[11px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 sm:bg-emerald-500 animate-pulse" />
            <span>
              {activeSites.length} Active {activeSites.length === 1 ? "Project" : "Projects"} • {presentTodayCount}/{data.staff.length} Present
            </span>
          </div>
          <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white sm:text-slate-950 leading-tight">
            {data.businessProfile?.companyName || "Your Business Home"}
          </h1>
          <p className="text-[11.5px] sm:text-sm text-slate-300 sm:text-slate-500 leading-snug">
            Track project progress, cash flow, and daily priorities in one tap.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalOpen("site")}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white text-slate-950 sm:bg-slate-900 sm:text-white text-xs font-bold shadow-xs hover:bg-slate-100 sm:hover:bg-slate-800 active:scale-95 transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Project</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("sale")}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500 sm:bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-400 sm:hover:bg-emerald-700 active:scale-95 transition"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Bill Client</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenDprModal(sitesMissingDpr[0]?.id)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white sm:bg-blue-50 sm:border-blue-200 sm:text-blue-900 text-xs font-bold hover:bg-white/20 sm:hover:bg-blue-100 active:scale-95 transition"
          >
            <ClipboardList className="w-3.5 h-3.5 text-sky-300 sm:text-blue-600" />
            <span>Update Work</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("purchase")}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 border border-white/15 text-slate-100 sm:bg-white sm:border-slate-200 sm:text-slate-700 text-xs font-semibold hover:bg-white/20 sm:hover:bg-slate-50 active:scale-95 transition"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-slate-300 sm:text-slate-500" />
            <span>Purchase</span>
          </button>
        </div>
      </div>

      {/* 2. FOUR KEY NUMBERS — 2×2 COMPACT GRID ON MOBILE */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div
          onClick={() => {
            setSalesTab("invoices");
            setActiveView("sales");
          }}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:border-emerald-300 hover:shadow-md active:scale-[0.98] transition space-y-1.5 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
              <span className="sm:hidden">Billed</span>
              <span className="hidden sm:inline">Money Billed to Clients</span>
            </span>
            <span className="text-[10px] sm:text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
              {collectionPct}%
              <span className="hidden sm:inline"> Collected</span>
            </span>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-950 tabular-nums leading-tight">
            <span className="sm:hidden">{formatCompact(totalSalesInr)}</span>
            <span className="hidden sm:inline">₹{totalSalesInr.toLocaleString("en-IN")}</span>
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{ width: `${Math.max(4, Math.min(100, collectionPct))}%` }}
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            />
          </div>
          <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">
            Due: <b className="text-amber-700">{formatCompact(totalDebtorsReceivablesInr)}</b>
            {unreleasedRetentionInr > 0 ? (
              <span className="hidden sm:inline"> • Holdback: {formatCompact(unreleasedRetentionInr)}</span>
            ) : null}
          </p>
        </div>

        <div
          onClick={() => setActiveView("purchases")}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:border-blue-300 hover:shadow-md active:scale-[0.98] transition space-y-1.5 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
              <span className="sm:hidden">Spent</span>
              <span className="hidden sm:inline">Total Spent &amp; Purchases</span>
            </span>
            <div className="w-6 h-6 sm:w-auto sm:h-auto rounded-lg bg-blue-50 sm:bg-transparent flex items-center justify-center shrink-0">
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-950 tabular-nums leading-tight">
            <span className="sm:hidden">{formatCompact(totalPurchasesInr + totalExpensesInr)}</span>
            <span className="hidden sm:inline">₹{(totalPurchasesInr + totalExpensesInr).toLocaleString("en-IN")}</span>
          </p>
          <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">
            Payable: <b className="text-slate-800">{formatCompact(totalCreditorsPayablesInr)}</b>
          </p>
        </div>

        <div
          onClick={() => setActiveView("reports")}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:border-slate-300 hover:shadow-md active:scale-[0.98] transition space-y-1.5 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
              <span className="sm:hidden">Net Profit</span>
              <span className="hidden sm:inline">Net Business Profit</span>
            </span>
            <div className={`w-6 h-6 sm:w-auto sm:h-auto rounded-lg sm:bg-transparent flex items-center justify-center shrink-0 ${grossProfitInr >= 0 ? "bg-emerald-50" : "bg-red-50"}`}>
              {grossProfitInr >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600" />
              )}
            </div>
          </div>
          <p
            className={`text-lg sm:text-2xl font-extrabold tabular-nums leading-tight ${
              grossProfitInr >= 0 ? "text-emerald-700" : "text-red-700"
            }`}
          >
            <span className="sm:hidden">{formatCompact(grossProfitInr)}</span>
            <span className="hidden sm:inline">
              {grossProfitInr < 0 ? "-" : ""}₹{Math.abs(grossProfitInr).toLocaleString("en-IN")}
            </span>
          </p>
          <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">
            <span className="sm:hidden">Billed minus costs</span>
            <span className="hidden sm:inline">Total billed minus all material bills &amp; expenses</span>
          </p>
        </div>

        <div
          onClick={() => setActiveView("staff")}
          className="bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs cursor-pointer hover:border-indigo-300 hover:shadow-md active:scale-[0.98] transition space-y-1.5 sm:space-y-2.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
              <span className="sm:hidden">Team Duty</span>
              <span className="hidden sm:inline">Team On Duty Today</span>
            </span>
            <div className="w-6 h-6 sm:w-auto sm:h-auto rounded-lg bg-indigo-50 sm:bg-transparent flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
            </div>
          </div>
          <p className="text-lg sm:text-2xl font-extrabold text-slate-950 tabular-nums leading-tight">
            {presentTodayCount}{" "}
            <span className="text-xs sm:text-sm font-semibold text-slate-400">
              / {data.staff.length}
              <span className="hidden sm:inline"> people</span>
            </span>
          </p>
          <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">
            <span className="sm:hidden">Tap for attendance</span>
            <span className="hidden sm:inline">Tap here to mark daily attendance &amp; salaries</span>
          </p>
        </div>
      </div>

      {/* 3. TODAY'S PRIORITY ALERTS — SWIPEABLE CARDS ON MOBILE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-5 shadow-xs space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[11px] sm:text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 sm:gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <span className="sm:hidden">Today&apos;s Priorities ({attentionItems.length})</span>
              <span className="hidden sm:inline">What Needs Your Attention Today</span>
            </span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveView("reports")}
            className="text-[11px] sm:text-xs font-bold text-slate-600 hover:text-slate-950 inline-flex items-center gap-1 shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
            <span className="sm:hidden">Reports →</span>
            <span className="hidden sm:inline">Open Profit &amp; Tax Report →</span>
          </button>
        </div>

        {attentionItems.length === 0 ? (
          <div className="p-3.5 sm:p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>All caught up today! No missing site reports, pending approvals, or urgent collections.</span>
          </div>
        ) : (
          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-2.5 pb-1 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-3">
            {attentionItems.map((item) => {
              const badgeStyles =
                item.tone === "amber"
                  ? "bg-amber-50/80 border-amber-200 text-amber-950"
                  : item.tone === "emerald"
                    ? "bg-emerald-50/80 border-emerald-200 text-emerald-950"
                    : item.tone === "blue"
                      ? "bg-blue-50/80 border-blue-200 text-blue-950"
                      : "bg-indigo-50/80 border-indigo-200 text-indigo-950";
              const btnStyles =
                item.tone === "amber"
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : item.tone === "emerald"
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                    : item.tone === "blue"
                      ? "bg-blue-600 hover:bg-blue-700 text-white"
                      : "bg-indigo-600 hover:bg-indigo-700 text-white";
              return (
                <div
                  key={item.key}
                  className={`w-[78vw] max-w-[280px] shrink-0 snap-start sm:w-auto sm:max-w-none p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 text-xs ${badgeStyles}`}
                >
                  <div>
                    <p className="font-extrabold leading-snug">{item.title}</p>
                    <p className="text-[11px] opacity-80 mt-0.5 leading-snug">{item.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={item.onClick}
                    className={`w-fit px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow-2xs active:scale-95 ${btnStyles}`}
                  >
                    {item.ctaLabel} →
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. MAIN WORKSPACE: YOUR PROJECTS (LEFT) + INBOX & WHATSAPP (RIGHT) */}
      <div className="grid lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* LEFT 8 COLS: PROJECTS IN PLAIN LANGUAGE */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-6 shadow-xs space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950 flex items-center gap-2">
                <HardHat className="w-4 h-4 text-blue-600" />
                <span>Your Active Projects ({allSites.length})</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any project to update work, add a client bill, or see full expenses.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("site")}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Project</span>
            </button>
          </div>

          {allSites.length === 0 ? (
            <div className="py-12 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60">
              <HardHat className="w-9 h-9 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-900">No Projects Added Yet</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Start by adding your first client project or service site to track team attendance, materials, and billing.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen("site")}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
              >
                + Add Your First Project
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {allSites.map((site) => {
                const fin = getSiteFinancials(site);
                const burnPct = site.budget > 0 ? Math.min(100, Math.round((fin.liveSpentInr / site.budget) * 100)) : 0;
                const isOverBudget = fin.liveSpentInr > site.budget;
                const isScoped = selectedSiteFilter === site.id;
                const siteStaffList = allStaff.filter((st) => st.siteId === site.id || st.siteName === site.name);
                const sitePresent = siteStaffList.filter(
                  (st) => getStaffDayStatus(st, currentDayOfMonth) === "present"
                ).length;

                return (
                  <div
                    key={site.id}
                    className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-4 ${
                      isScoped
                        ? "border-blue-500 bg-blue-50/25 ring-2 ring-blue-100"
                        : "border-slate-200 bg-slate-50/40 hover:bg-white hover:border-slate-300 hover:shadow-sm"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3
                            onClick={() => {
                              onSelectSiteFilter(site.id);
                              setActiveView("sites");
                            }}
                            className="font-extrabold text-slate-950 text-base hover:text-blue-700 cursor-pointer transition truncate"
                          >
                            {site.name}
                          </h3>
                          <p className="text-xs text-slate-500 truncate">
                            Client: <b>{site.clientName}</b> • {site.city}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                            isOverBudget
                              ? "bg-red-50 text-red-700 border-red-200"
                              : burnPct > 85
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {isOverBudget ? "Over Budget" : burnPct > 85 ? "Near Budget" : "On Track"}
                        </span>
                      </div>

                      <div>
                        <div className="flex justify-between text-xs text-slate-600 mb-1">
                          <span>Work Finished</span>
                          <b className="text-slate-950">{site.progressPercent}%</b>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${site.progressPercent >= 100 ? "bg-emerald-600" : "bg-slate-900"}`}
                            style={{ width: `${site.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Budget</span>
                          <b className="text-slate-900 tabular-nums">{formatCompact(site.budget)}</b>
                        </div>
                        <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Billed Client</span>
                          <b className="text-emerald-700 tabular-nums">{formatCompact(fin.siteBilledInr)}</b>
                        </div>
                        <div className="rounded-xl bg-white border border-slate-200/80 px-2.5 py-2">
                          <span className="text-[10px] text-slate-400 block">Spent</span>
                          <b className={`tabular-nums ${isOverBudget ? "text-red-700" : "text-slate-900"}`}>
                            {formatCompact(fin.liveSpentInr)}
                          </b>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <span className="text-[11px] text-slate-500 truncate">
                        Lead: <b className="text-slate-800">{site.managerName}</b>
                        {siteStaffList.length > 0 && ` (${sitePresent}/${siteStaffList.length} today)`}
                      </span>
                      <div className="grid grid-cols-3 sm:flex items-center gap-1.5 font-bold text-[11px]">
                        <button
                          type="button"
                          onClick={() => onOpenDprModal(site.id)}
                          className="py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 active:scale-95 transition text-center"
                        >
                          Update
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenSaleForSite(site)}
                          className="py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 active:scale-95 transition text-center"
                        >
                          + Bill
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSiteFilter(site.id);
                            setActiveView("sites");
                            showToast(`Opened "${site.name}"`);
                          }}
                          className="py-2 sm:py-1.5 px-2.5 rounded-xl sm:rounded-lg bg-slate-900 text-white hover:bg-slate-800 active:scale-95 transition text-center"
                        >
                          Details →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT 4 COLS: TEAM APPROVALS, MONEY TO COLLECT & WHATSAPP */}
        <div className="lg:col-span-4 space-y-5">
          {/* Waiting for Your Approval */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600" />
                <span>Waiting for Your OK</span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveView("approvals")}
                className="text-xs font-bold text-slate-600 hover:text-slate-950"
              >
                See All ({pendingApprovalsCount}) →
              </button>
            </div>

            {pendingApprovalItems.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                No pending updates from your team.
              </div>
            ) : (
              <div className="space-y-2.5">
                {pendingApprovalItems.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-amber-200/80 bg-amber-50/40 space-y-2 text-xs"
                  >
                    <p className="font-bold text-slate-900 leading-snug">{item.summary}</p>
                    <p className="text-[11px] text-slate-500">
                      Sent by {item.submitterName} • {item.siteName}
                    </p>
                    <div className="flex items-center gap-1.5 pt-1">
                      {userRole === "owner" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditApprovalModal(item)}
                            title="Edit details"
                            className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(item.id, "approve")}
                            className="flex-1 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition"
                          >
                            Approve ✓
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(item.id, "reject")}
                            className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition"
                          >
                            Decline
                          </button>
                        </>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 text-slate-500 text-[11px] font-semibold">
                          <Lock className="w-3 h-3" />
                          Only Owner can approve
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Money to Collect / Active Bids */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-bold flex-1 sm:flex-none">
                <button
                  type="button"
                  onClick={() => setWatchlistTab("receivables")}
                  className={`flex-1 sm:flex-none px-2.5 py-1.5 sm:py-1 rounded-lg transition text-center ${
                    watchlistTab === "receivables" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600"
                  }`}
                >
                  Unpaid ({unpaidInvoices.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWatchlistTab("tenders")}
                  className={`flex-1 sm:flex-none px-2.5 py-1.5 sm:py-1 rounded-lg transition text-center ${
                    watchlistTab === "tenders" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600"
                  }`}
                >
                  Bids ({openTenders.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (watchlistTab === "receivables") {
                    setSalesTab("invoices");
                    setActiveView("sales");
                  } else {
                    setActiveView("tenders");
                  }
                }}
                className="text-[11px] font-bold text-blue-600 hover:underline"
              >
                See All →
              </button>
            </div>

            {watchlistTab === "receivables" ? (
              unpaidInvoices.length === 0 ? (
                <div className="py-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  All client bills are paid up!
                </div>
              ) : (
                <div className="space-y-2">
                  {unpaidInvoices.slice(0, 3).map((inv) => {
                    const due = getSaleCollectibleDue(inv);
                    return (
                      <div
                        key={inv.id}
                        className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 truncate">{inv.clientName}</p>
                          <p className="text-[10px] text-slate-500 font-mono">
                            {inv.invoiceNumber} • Due {inv.dueDate}
                          </p>
                        </div>
                        <div className="text-right shrink-0 space-y-1">
                          <p className="font-extrabold text-amber-700 tabular-nums">
                            ₹{due.toLocaleString("en-IN")}
                          </p>
                          <div className="flex items-center justify-end gap-1 text-[10px] font-bold">
                            <button
                              type="button"
                              onClick={() => onViewInvoiceSlip(inv)}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenReceivePaymentForClient(inv.clientName, due)}
                              className="px-2 py-0.5 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                            >
                              Collect
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            ) : openTenders.length === 0 ? (
              <div className="py-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No active tenders right now.
              </div>
            ) : (
              <div className="space-y-2">
                {openTenders.slice(0, 3).map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setActiveView("tenders")}
                    className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 hover:border-indigo-300 cursor-pointer transition space-y-1 text-xs"
                  >
                    <p className="font-bold text-slate-900 line-clamp-1">{t.title}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{t.authority} • Ends {t.deadline}</span>
                      <b className="text-slate-900">{formatCompact(t.estimatedValue)}</b>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* WhatsApp Assistant Shortcut */}
          <div
            onClick={() => setActiveView("whatsapp")}
            className="bg-gradient-to-br from-emerald-50 to-white rounded-2xl border border-emerald-200 p-5 shadow-xs cursor-pointer hover:shadow-md transition space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-600" />
                <span>Manage via WhatsApp</span>
              </h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Open →
              </span>
            </div>
            <p className="text-xs text-emerald-900/80 leading-relaxed">
              Ask for daily profit, approve site logs, or check low stock straight from WhatsApp chat.
            </p>
            {whatsappLogs[whatsappLogs.length - 1] && (
              <div className="p-2.5 rounded-xl bg-white border border-emerald-200/80 text-[11px] text-slate-700 line-clamp-2">
                {whatsappLogs[whatsappLogs.length - 1].text}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. EASY VISUAL CHARTS */}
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

      {/* 6. OPTIONAL SMART BUSINESS ASSISTANT */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 sm:p-5 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-extrabold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Dammerz Smart Business Check</span>
            </h2>
            <p className="text-xs text-slate-300">
              Unsure what to fix next? Let AI scan your projects, unpaid bills, and materials and suggest easy actions.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <input
              type="text"
              value={agenticGoal}
              onChange={(e) => setAgenticGoal(e.target.value)}
              placeholder="Optional question (e.g. Save costs)..."
              className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 sm:w-56"
            />
            <button
              type="button"
              onClick={handleRunAgenticCopilot}
              disabled={isAgenticLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-bold shadow-sm transition disabled:opacity-60 whitespace-nowrap"
            >
              <Bot className={`w-3.5 h-3.5 ${isAgenticLoading ? "animate-spin" : ""}`} />
              <span>{isAgenticLoading ? "Checking..." : "Check My Business"}</span>
            </button>
          </div>
        </div>

        {agenticPlan && (
          <div className="mt-5 pt-5 border-t border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-xl p-4">
              <p className="text-xs text-slate-200 leading-relaxed">
                <span className="font-bold text-white">Summary: </span>
                {agenticPlan.executiveDiagnosis}
              </p>
              <div className="shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-extrabold">
                <span>Business Score:</span>
                <span>{agenticPlan.healthScore}/100</span>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              {agenticPlan.proactiveActions.map((act) => (
                <div
                  key={act.id}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3 hover:bg-white/10 transition"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          act.urgency === "critical"
                            ? "bg-red-500/20 text-red-200 border border-red-400/30"
                            : act.urgency === "high"
                              ? "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                              : "bg-blue-500/20 text-blue-200 border border-blue-400/30"
                        }`}
                      >
                        {act.urgency}
                      </span>
                      <span className="text-[11px] font-mono text-emerald-300 font-bold">
                        ₹{Number(act.estimatedImpactInr || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white leading-snug">{act.title}</h4>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{act.reasoning}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleStageAgenticAction(act)}
                    className="w-full py-2 rounded-lg bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold transition shadow-xs"
                  >
                    Send to My Approval List →
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
