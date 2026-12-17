"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  Building2,
  ChevronRight,
  ClipboardList,
  HardHat,
  Layers,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Table2,
  Trash2,
  Warehouse,
  X,
} from "lucide-react";
import { MockState, UserRole, getSaleCollectibleDue } from "@/lib/data/mock-db";
import { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { SiteFinancialSummary } from "@/components/dashboard/ServiceMidOverview";
import { ModernSelect } from "@/components/ui/select";

export interface SiteEditPatch {
  name: string;
  code: string;
  clientName: string;
  managerName: string;
  location: string;
  city: string;
  state: string;
  budget: number;
  status: MockState["sites"][number]["status"];
}

export interface MidServiceProjectsViewProps {
  data: MockState;
  userRole: UserRole;
  todayIsoDate: string;
  currentDayOfMonth: number;
  selectedSiteFilter: number | "all";
  activeSiteName: string | null;
  onSelectSiteFilter: (siteId: number) => void;
  onClearLocationFilter: () => void;
  getSiteFinancials: (site: MockState["sites"][number]) => SiteFinancialSummary;
  getStaffDayStatus: (
    st: MockState["staff"][0],
    day: number
  ) => "present" | "half_day" | "absent" | "unmarked" | "future";
  handleUpdateSiteProgress: (
    siteId: number,
    nextProgress: number,
    nextStatus?: MockState["sites"][number]["status"]
  ) => void;
  handleUpdateSiteDetails: (siteId: number, patch: SiteEditPatch) => void;
  handleDeleteSite: (siteId: number, siteName: string) => void;
  varSiteId: string;
  setVarSiteId: React.Dispatch<React.SetStateAction<string>>;
  varKind: "extra_work" | "snag_task";
  setVarKind: React.Dispatch<React.SetStateAction<"extra_work" | "snag_task">>;
  varTitle: string;
  setVarTitle: React.Dispatch<React.SetStateAction<string>>;
  varAmount: string;
  setVarAmount: React.Dispatch<React.SetStateAction<string>>;
  handleCreateSiteVariation: (e: React.FormEvent) => void;
  handleToggleVariationDone: (id: number) => void;
  handleBillVariationToClient: (item: NonNullable<MockState["siteVariations"]>[number]) => void;
  handleDeleteVariation: (id: number) => void;
  handleMarkSalePaid: (saleId: number) => void;
  handleReleaseRetention: (saleId: number) => void;
  onOpenDprModal: (siteId?: number) => void;
  onOpenNewProjectModal: (prefillClientName?: string) => void;
  onOpenSaleForSite: (siteId: number, clientName: string) => void;
  onOpenReceivePaymentForClient: (clientName: string, dueAmount: number) => void;
  onViewInvoiceSlip: (sale: MockState["sales"][number]) => void;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  showToast: (msg: string) => void;
}

type SiteStatus = MockState["sites"][number]["status"];

const SITE_STATUS_META: Record<
  SiteStatus,
  { label: string; badgeCls: string }
> = {
  in_progress: {
    label: "In Progress",
    badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  planning: {
    label: "Planning",
    badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
  },
  on_hold: {
    label: "On Hold",
    badgeCls: "bg-amber-50 text-amber-800 border-amber-200",
  },
  completed: {
    label: "Completed",
    badgeCls: "bg-slate-100 text-slate-700 border-slate-300",
  },
};

const BILL_TYPE_LABEL: Record<string, string> = {
  ra_bill: "RA Bill",
  milestone: "Milestone",
  amc: "AMC",
  tax_invoice: "Tax Invoice",
};

function formatCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

function getClientInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const MidServiceProjectsView: React.FC<MidServiceProjectsViewProps> = ({
  data,
  userRole,
  todayIsoDate,
  currentDayOfMonth,
  selectedSiteFilter,
  activeSiteName,
  onSelectSiteFilter,
  onClearLocationFilter,
  getSiteFinancials,
  getStaffDayStatus,
  handleUpdateSiteProgress,
  handleUpdateSiteDetails,
  handleDeleteSite,
  varSiteId,
  setVarSiteId,
  varKind,
  setVarKind,
  varTitle,
  setVarTitle,
  varAmount,
  setVarAmount,
  handleCreateSiteVariation,
  handleToggleVariationDone,
  handleBillVariationToClient,
  handleDeleteVariation,
  handleMarkSalePaid,
  handleReleaseRetention,
  onOpenDprModal,
  onOpenNewProjectModal,
  onOpenSaleForSite,
  onOpenReceivePaymentForClient,
  onViewInvoiceSlip,
  setActiveView,
  setModalOpen,
  showToast,
}) => {
  const [mainTab, setMainTab] = useState<"projects" | "clients" | "variations">("projects");
  const [layoutMode, setLayoutMode] = useState<"cards" | "table">("cards");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SiteStatus>("all");
  const [alertFilter, setAlertFilter] = useState<"all" | "dpr_pending" | "receivable" | "over_budget" | "extras">("all");

  // Variations tab filters
  const [varSiteFilter, setVarSiteFilter] = useState<string>("all");
  const [varStatusFilter, setVarStatusFilter] = useState<"all" | "pending" | "done" | "billed">("all");

  // Slide-over Project Drawer state
  const [drawerSiteId, setDrawerSiteId] = useState<number | null>(null);
  const [drawerTab, setDrawerTab] = useState<"overview" | "billing" | "team" | "variations" | "edit">("overview");
  const [editDraft, setEditDraft] = useState<SiteEditPatch | null>(null);

  // Slide-over Client Account Drawer state
  const [drawerClientName, setDrawerClientName] = useState<string | null>(null);

  // Per-site pre-computed operational + financial metrics
  const enrichedSites = useMemo(() => {
    const variations = data.siteVariations || [];
    const expenses = data.expenses || [];
    const dprs = data.dailyReports || [];

    return data.sites.map((site) => {
      const fin = getSiteFinancials(site);
      const siteSales = data.sales.filter((s) => s.siteId === site.id || s.siteName === site.name);
      const sitePurchases = data.purchases.filter((p) => p.siteId === site.id || p.siteName === site.name);
      const siteStaff = data.staff.filter((st) => st.siteId === site.id || st.siteName === site.name);
      const siteDprs = dprs.filter((r) => r.siteId === site.id || r.siteName === site.name);
      const siteVars = variations.filter((v) => v.siteId === site.id || v.siteName === site.name);
      const siteExpenses = expenses.filter((ex) => ex.branchName === site.name);
      const siteInventory = data.inventory.filter((inv) => inv.siteId === site.id || inv.siteName === site.name);

      const hasDprToday = siteDprs.some((r) => r.date === todayIsoDate);
      const presentToday = siteStaff.filter(
        (st) => getStaffDayStatus(st, currentDayOfMonth) === "present"
      ).length;

      let receivableDue = 0;
      let retentionLocked = 0;
      let tdsDeducted = 0;
      let cashCollected = 0;
      for (const inv of siteSales) {
        const due = getSaleCollectibleDue(inv);
        receivableDue += due;
        if (!inv.retentionReleased) retentionLocked += inv.retentionHeld || 0;
        tdsDeducted += inv.tdsDeducted || 0;
        if (inv.paymentStatus === "paid") {
          cashCollected += Math.max(0, inv.totalAmount - (!inv.retentionReleased ? inv.retentionHeld || 0 : 0) - (inv.tdsDeducted || 0));
        } else {
          cashCollected += inv.paidAmount || 0;
        }
      }

      const unbilledExtras = siteVars.filter((v) => v.kind === "extra_work" && v.status !== "billed" && v.amount > 0);
      const unbilledExtrasValue = unbilledExtras.reduce((acc, v) => acc + v.amount, 0);
      const openSnagsCount = siteVars.filter((v) => v.kind === "snag_task" && v.status !== "done").length;

      const burnPct = site.budget > 0 ? Math.round((fin.liveSpentInr / site.budget) * 100) : 0;
      const remainingBudget = site.budget - fin.liveSpentInr;
      const isOverBudget = remainingBudget < 0;
      const isBurnAhead = burnPct > site.progressPercent + 15 && site.status === "in_progress";
      const lowStockCount = siteInventory.filter((i) => i.status !== "healthy").length;

      return {
        site,
        fin,
        burnPct,
        remainingBudget,
        isOverBudget,
        isBurnAhead,
        receivableDue,
        retentionLocked,
        tdsDeducted,
        cashCollected,
        hasDprToday,
        presentToday,
        lowStockCount,
        unbilledExtrasCount: unbilledExtras.length,
        unbilledExtrasValue,
        openSnagsCount,
        siteSales,
        sitePurchases,
        siteStaff,
        siteDprs,
        siteVars,
        siteExpenses,
        siteInventory,
      };
    });
  }, [data, getSiteFinancials, getStaffDayStatus, todayIsoDate, currentDayOfMonth]);

  // Aggregate client accounts across sites + orphan sales
  const clientAccounts = useMemo(() => {
    const map = new Map<
      string,
      {
        clientName: string;
        cities: string[];
        projects: typeof enrichedSites;
        invoices: MockState["sales"];
        contractValue: number;
        totalBilled: number;
        cashCollected: number;
        receivableDue: number;
        retentionLocked: number;
        tdsDeducted: number;
        unbilledExtrasValue: number;
      }
    >();

    const ensureClient = (rawName: string) => {
      const key = (rawName || "Direct Client").trim() || "Direct Client";
      let entry = map.get(key);
      if (!entry) {
        entry = {
          clientName: key,
          cities: [],
          projects: [],
          invoices: [],
          contractValue: 0,
          totalBilled: 0,
          cashCollected: 0,
          receivableDue: 0,
          retentionLocked: 0,
          tdsDeducted: 0,
          unbilledExtrasValue: 0,
        };
        map.set(key, entry);
      }
      return entry;
    };

    for (const item of enrichedSites) {
      const entry = ensureClient(item.site.clientName);
      entry.projects.push(item);
      entry.contractValue += item.site.budget;
      entry.unbilledExtrasValue += item.unbilledExtrasValue;
      if (item.site.city && !entry.cities.includes(item.site.city)) {
        entry.cities.push(item.site.city);
      }
    }

    for (const sale of data.sales) {
      const matchedSite = enrichedSites.find(
        (e) => e.site.id === sale.siteId || e.site.name === sale.siteName
      );
      const clientKey = sale.clientName?.trim() || matchedSite?.site.clientName || "Direct Client";
      const entry = ensureClient(clientKey);
      entry.invoices.push(sale);
      entry.totalBilled += sale.totalAmount;
      const due = getSaleCollectibleDue(sale);
      entry.receivableDue += due;
      if (!sale.retentionReleased) entry.retentionLocked += sale.retentionHeld || 0;
      entry.tdsDeducted += sale.tdsDeducted || 0;
      if (sale.paymentStatus === "paid") {
        entry.cashCollected += Math.max(
          0,
          sale.totalAmount - (!sale.retentionReleased ? sale.retentionHeld || 0 : 0) - (sale.tdsDeducted || 0)
        );
      } else {
        entry.cashCollected += sale.paidAmount || 0;
      }
    }

    return Array.from(map.values()).sort((a, b) => b.receivableDue - a.receivableDue || b.contractValue - a.contractValue);
  }, [enrichedSites, data.sales]);

  // Global Portfolio KPIs
  const portfolioStats = useMemo(() => {
    let activeCount = 0;
    let planningCount = 0;
    let completedCount = 0;
    let onHoldCount = 0;
    let totalBudget = 0;
    let totalSpent = 0;
    let totalBilled = 0;
    let totalDue = 0;
    let totalRetention = 0;
    let dprPendingCount = 0;
    let overBudgetCount = 0;
    let extrasSitesCount = 0;
    let receivableSitesCount = 0;
    let totalUnbilledExtrasValue = 0;
    let totalOpenSnags = 0;
    let progressSum = 0;

    for (const item of enrichedSites) {
      if (item.site.status === "in_progress") activeCount += 1;
      else if (item.site.status === "planning") planningCount += 1;
      else if (item.site.status === "completed") completedCount += 1;
      else if (item.site.status === "on_hold") onHoldCount += 1;

      totalBudget += item.site.budget;
      totalSpent += item.fin.liveSpentInr;
      totalBilled += item.fin.siteBilledInr;
      totalDue += item.receivableDue;
      totalRetention += item.retentionLocked;
      totalUnbilledExtrasValue += item.unbilledExtrasValue;
      totalOpenSnags += item.openSnagsCount;
      progressSum += item.site.progressPercent;

      if (item.site.status === "in_progress" && !item.hasDprToday) dprPendingCount += 1;
      if (item.isOverBudget || item.isBurnAhead) overBudgetCount += 1;
      if (item.unbilledExtrasCount > 0 || item.openSnagsCount > 0) extrasSitesCount += 1;
      if (item.receivableDue > 0) receivableSitesCount += 1;
    }

    const avgProgress = enrichedSites.length > 0 ? Math.round(progressSum / enrichedSites.length) : 0;
    const portfolioBurnPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

    return {
      activeCount,
      planningCount,
      completedCount,
      onHoldCount,
      totalBudget,
      totalSpent,
      totalBilled,
      totalDue,
      totalRetention,
      dprPendingCount,
      overBudgetCount,
      extrasSitesCount,
      receivableSitesCount,
      totalUnbilledExtrasValue,
      totalOpenSnags,
      avgProgress,
      portfolioBurnPct,
    };
  }, [enrichedSites]);

  // Filtered Projects
  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedSites.filter((item) => {
      if (statusFilter !== "all" && item.site.status !== statusFilter) return false;
      if (alertFilter === "dpr_pending" && (item.site.status !== "in_progress" || item.hasDprToday)) return false;
      if (alertFilter === "receivable" && item.receivableDue <= 0) return false;
      if (alertFilter === "over_budget" && !item.isOverBudget && !item.isBurnAhead) return false;
      if (alertFilter === "extras" && item.unbilledExtrasCount === 0 && item.openSnagsCount === 0) return false;

      if (!q) return true;
      return (
        item.site.name.toLowerCase().includes(q) ||
        item.site.code.toLowerCase().includes(q) ||
        item.site.clientName.toLowerCase().includes(q) ||
        item.site.city.toLowerCase().includes(q) ||
        item.site.managerName.toLowerCase().includes(q)
      );
    });
  }, [enrichedSites, statusFilter, alertFilter, searchQuery]);

  // Filtered Client Accounts
  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clientAccounts;
    return clientAccounts.filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.cities.some((city) => city.toLowerCase().includes(q)) ||
        c.projects.some((p) => p.site.name.toLowerCase().includes(q) || p.site.code.toLowerCase().includes(q))
    );
  }, [clientAccounts, searchQuery]);

  // Filtered Variations & Snags
  const filteredVariations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return (data.siteVariations || []).filter((v) => {
      if (varSiteFilter !== "all" && String(v.siteId) !== varSiteFilter) return false;
      if (varStatusFilter !== "all" && v.status !== varStatusFilter) return false;
      if (!q) return true;
      return v.title.toLowerCase().includes(q) || v.siteName.toLowerCase().includes(q);
    });
  }, [data.siteVariations, varSiteFilter, varStatusFilter, searchQuery]);

  const drawerProject = useMemo(
    () => (drawerSiteId === null ? null : enrichedSites.find((e) => e.site.id === drawerSiteId) || null),
    [drawerSiteId, enrichedSites]
  );

  const drawerClient = useMemo(
    () =>
      drawerClientName === null
        ? null
        : clientAccounts.find((c) => c.clientName === drawerClientName) || null,
    [drawerClientName, clientAccounts]
  );

  useEffect(() => {
    if (drawerSiteId === null && drawerClientName === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerSiteId(null);
        setDrawerClientName(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerSiteId, drawerClientName]);

  const openProjectDrawer = (
    item: (typeof enrichedSites)[number],
    initialTab: "overview" | "billing" | "team" | "variations" | "edit" = "overview"
  ) => {
    setDrawerClientName(null);
    setDrawerSiteId(item.site.id);
    setDrawerTab(initialTab);
    setEditDraft({
      name: item.site.name,
      code: item.site.code,
      clientName: item.site.clientName,
      managerName: item.site.managerName,
      location: item.site.location,
      city: item.site.city,
      state: item.site.state,
      budget: item.site.budget,
      status: item.site.status,
    });
  };

  const openClientDrawer = (clientName: string) => {
    setDrawerSiteId(null);
    setDrawerClientName(clientName);
  };

  const hasProjectFilters =
    Boolean(searchQuery.trim()) || statusFilter !== "all" || alertFilter !== "all";

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            Projects &amp; Client Accounts
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor live project budgets, client RA billing, DLP retentions, site teams, and scope variations in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSiteName && (
            <button
              type="button"
              onClick={onClearLocationFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Workspace Filter: {activeSiteName}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenDprModal()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-2xs transition cursor-pointer"
          >
            <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
            <span>+ Log Today&apos;s DPR</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("warehouse")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
          >
            <Warehouse className="w-3.5 h-3.5" />
            <span>+ Add Site Store</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenNewProjectModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-[0.98] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Project / Site</span>
          </button>
        </div>
      </div>

      {/* 4-Card Portfolio KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Project Book ({data.sites.length})</span>
            <HardHat className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {formatCompact(portfolioStats.totalBudget)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {portfolioStats.activeCount} Active · {portfolioStats.planningCount} Plan · {portfolioStats.completedCount} Done
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Execution vs Cost Burn</span>
            <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {portfolioStats.avgProgress}% <span className="text-xs font-bold text-slate-400">vs {portfolioStats.portfolioBurnPct}% Cost</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Live Cost {formatCompact(portfolioStats.totalSpent)} across POs &amp; wages
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Client Receivables &amp; DLP</span>
            <Receipt className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums">
            {formatCompact(portfolioStats.totalDue)} <span className="text-xs font-bold text-slate-400">Due</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            Billed {formatCompact(portfolioStats.totalBilled)} · Retention {formatCompact(portfolioStats.totalRetention)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Extras, Snags &amp; DPRs</span>
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <p className="text-xl font-extrabold text-amber-700 tabular-nums">
            {formatCompact(portfolioStats.totalUnbilledExtrasValue)}
            <span className="text-xs font-bold text-slate-400 ml-1">Unbilled</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {portfolioStats.dprPendingCount} DPR Pending Today · {portfolioStats.totalOpenSnags} Open Snags
          </p>
        </div>
      </div>

      {/* Primary Workspace Switcher + Search + Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Sub-Tabs */}
          <div className="inline-flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setMainTab("projects")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                mainTab === "projects" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Projects &amp; Sites ({data.sites.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab("clients")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                mainTab === "clients" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Client Accounts ({clientAccounts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab("variations")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                mainTab === "variations" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Variations &amp; Snags ({(data.siteVariations || []).length})</span>
            </button>
          </div>

          {/* Search + Layout Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {mainTab === "projects" && data.sites.length > 0 && (
              <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setLayoutMode("cards")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    layoutMode === "cards" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  <span>Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode("table")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
                    layoutMode === "table" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Table2 className="w-3 h-3" />
                  <span>Table</span>
                </button>
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mainTab === "clients"
                    ? "Search client or linked project..."
                    : mainTab === "variations"
                      ? "Search extra work or snag..."
                      : "Search project, code, client or lead..."
                }
                className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Projects Filters */}
        {mainTab === "projects" && data.sites.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `All (${data.sites.length})`],
                  ["in_progress", `In Progress (${portfolioStats.activeCount})`],
                  ["planning", `Planning (${portfolioStats.planningCount})`],
                  ["on_hold", `On Hold (${portfolioStats.onHoldCount})`],
                  ["completed", `Completed (${portfolioStats.completedCount})`],
                ] as const
              ).map(([sKey, sLbl]) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setStatusFilter(sKey)}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    statusFilter === sKey
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {sLbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400 font-semibold mr-0.5">Focus:</span>
              {portfolioStats.dprPendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAlertFilter(alertFilter === "dpr_pending" ? "all" : "dpr_pending")}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    alertFilter === "dpr_pending"
                      ? "bg-amber-600 text-white"
                      : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                  }`}
                >
                  DPR Pending ({portfolioStats.dprPendingCount})
                </button>
              )}
              {portfolioStats.receivableSitesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAlertFilter(alertFilter === "receivable" ? "all" : "receivable")}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    alertFilter === "receivable"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                  }`}
                >
                  Due ({portfolioStats.receivableSitesCount})
                </button>
              )}
              {portfolioStats.overBudgetCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAlertFilter(alertFilter === "over_budget" ? "all" : "over_budget")}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    alertFilter === "over_budget"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                  }`}
                >
                  Cost Alert ({portfolioStats.overBudgetCount})
                </button>
              )}
              {portfolioStats.extrasSitesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setAlertFilter(alertFilter === "extras" ? "all" : "extras")}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                    alertFilter === "extras"
                      ? "bg-blue-600 text-white"
                      : "bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100"
                  }`}
                >
                  Extras / Snags ({portfolioStats.extrasSitesCount})
                </button>
              )}
              {hasProjectFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setAlertFilter("all");
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: PROJECTS & SITES                                      */}
      {/* ============================================================ */}
      {mainTab === "projects" && (
        <>
          {data.sites.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <HardHat className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">No Projects or Sites Created Yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Add your first client project or service site to track contract budgets, PO/material costs, team attendance, RA billing, and retentions.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewProjectModal()}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                + Create First Project
              </button>
            </div>
          ) : filteredSites.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
              No projects match your current filters.{" "}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setAlertFilter("all");
                }}
                className="text-blue-600 font-bold underline cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : layoutMode === "cards" ? (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
              {filteredSites.map((item) => {
                const { site, fin } = item;
                const isSiteScoped = selectedSiteFilter === site.id;
                const statusMeta = SITE_STATUS_META[site.status];
                const burnBarCls = item.isOverBudget
                  ? "bg-rose-600"
                  : item.isBurnAhead
                    ? "bg-amber-500"
                    : "bg-emerald-500";

                return (
                  <div
                    key={site.id}
                    className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition hover:shadow-md ${
                      isSiteScoped ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-3.5">
                      {/* Top Strip: Code, DPR chip, Status */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-blue-700 px-2 py-0.5 rounded-lg bg-blue-50 border border-blue-200 font-mono">
                            {site.code}
                          </span>
                          {site.status === "in_progress" && (
                            <button
                              type="button"
                              onClick={() => onOpenDprModal(site.id)}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border transition cursor-pointer ${
                                item.hasDprToday
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                  : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                              }`}
                              title={item.hasDprToday ? "Today's DPR logged (click to add another)" : "Today's DPR missing (click to log)"}
                            >
                              {item.hasDprToday ? "DPR Today ✓" : "DPR Pending"}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <ModernSelect
                            value={site.status}
                            onChange={(e) =>
                              handleUpdateSiteProgress(
                                site.id,
                                e.target.value === "completed" ? 100 : site.progressPercent,
                                e.target.value as SiteStatus
                              )
                            }
                            searchable={false}
                            containerClassName="w-auto"
                            className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold border capitalize ${statusMeta.badgeCls}`}
                          >
                            <option value="planning">Planning</option>
                            <option value="in_progress">In Progress</option>
                            <option value="on_hold">On Hold</option>
                            <option value="completed">Completed</option>
                          </ModernSelect>
                          {userRole === "owner" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSite(site.id, site.name)}
                              title="Delete Project"
                              className="p-1 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Project Title, Clickable Client & Metadata */}
                      <div>
                        <button
                          type="button"
                          onClick={() => openProjectDrawer(item, "overview")}
                          className="font-extrabold text-slate-950 text-base sm:text-lg leading-snug text-left hover:text-blue-700 transition cursor-pointer"
                        >
                          {site.name}
                        </button>
                        <div className="mt-1 flex items-center flex-wrap gap-x-3 gap-y-1 text-xs">
                          <button
                            type="button"
                            onClick={() => openClientDrawer(site.clientName)}
                            className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline cursor-pointer"
                          >
                            <Building2 className="w-3.5 h-3.5" />
                            <span>{site.clientName}</span>
                          </button>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{site.city}</span>
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <span>Lead: <b className="text-slate-800">{site.managerName}</b></span>
                          <span>·</span>
                          <span>
                            Team: <b className="text-slate-800">{item.presentToday}/{item.siteStaff.length} Present</b>
                          </span>
                          {item.lowStockCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[10px]">
                              {item.lowStockCount} Low Stock
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Dual Execution vs Budget Burn Visualization */}
                      <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-2.5 text-xs">
                        <div>
                          <div className="flex justify-between text-[11px] font-semibold mb-1">
                            <span className="text-slate-600">Physical Work Done</span>
                            <span className="font-extrabold text-slate-950">{site.progressPercent}%</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                site.progressPercent >= 100 ? "bg-emerald-600" : "bg-slate-900"
                              }`}
                              style={{ width: `${site.progressPercent}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-[11px] font-semibold mb-1">
                            <span className="text-slate-600">
                              Budget Consumed ({formatCompact(fin.liveSpentInr)} / {formatCompact(site.budget)})
                            </span>
                            <span
                              className={`font-extrabold ${
                                item.isOverBudget
                                  ? "text-rose-600"
                                  : item.isBurnAhead
                                    ? "text-amber-700"
                                    : "text-emerald-700"
                              }`}
                            >
                              {item.burnPct}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-200/80 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${burnBarCls}`}
                              style={{ width: `${Math.min(100, item.burnPct)}%` }}
                            />
                          </div>
                        </div>

                        {/* 3-Metric Financial Mini Strip */}
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/80 text-[11px]">
                          <div>
                            <div className="text-slate-500">Client Billed</div>
                            <div className="font-extrabold text-slate-950 tabular-nums">
                              {formatCompact(fin.siteBilledInr)}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-500">Due / Retention</div>
                            <div className="font-extrabold text-emerald-700 tabular-nums">
                              {formatCompact(item.receivableDue)}
                              {item.retentionLocked > 0 && (
                                <span className="block text-[9px] font-bold text-indigo-700">
                                  DLP {formatCompact(item.retentionLocked)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-slate-500">Cash Margin</div>
                            <div
                              className={`font-extrabold tabular-nums ${
                                fin.netMarginInr >= 0 ? "text-emerald-700" : "text-rose-600"
                              }`}
                            >
                              {fin.netMarginInr >= 0 ? "+" : ""}
                              {formatCompact(fin.netMarginInr)}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Unbilled Extra Work Alert Pill */}
                      {(item.unbilledExtrasCount > 0 || item.openSnagsCount > 0) && (
                        <button
                          type="button"
                          onClick={() => openProjectDrawer(item, "variations")}
                          className="w-full text-left px-3 py-2 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-900 text-[11px] font-bold flex items-center justify-between gap-2 hover:bg-amber-100 transition cursor-pointer"
                        >
                          <span>
                            {item.unbilledExtrasCount > 0
                              ? `${item.unbilledExtrasCount} Unbilled Extra (${formatCompact(item.unbilledExtrasValue)})`
                              : `${item.openSnagsCount} Open Snag Checklist Item(s)`}
                          </span>
                          <span className="underline shrink-0">Review →</span>
                        </button>
                      )}
                    </div>

                    {/* Footer Controls */}
                    <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5">
                      <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleUpdateSiteProgress(site.id, site.progressPercent - 5)}
                            className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            -5%
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateSiteProgress(site.id, site.progressPercent + 5)}
                            className="px-2 py-1 rounded-lg bg-slate-100 text-slate-900 hover:bg-slate-200 cursor-pointer"
                          >
                            +5%
                          </button>
                          {site.progressPercent < 100 && (
                            <button
                              type="button"
                              onClick={() => handleUpdateSiteProgress(site.id, 100, "completed")}
                              className="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              ✓ 100%
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenSaleForSite(site.id, site.clientName)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                        >
                          + Raise RA Bill
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => openProjectDrawer(item, "overview")}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-900 hover:bg-slate-200 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-blue-600" />
                          <span>Project Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSiteFilter(site.id);
                            setActiveView("reports");
                            showToast(`Opened site P&L ledger for "${site.name}"`);
                          }}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition cursor-pointer"
                        >
                          <span>Site Ledger</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Executive Portfolio Table Mode */
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                  <tr>
                    <th className="px-4 py-3.5">Project &amp; Client</th>
                    <th className="px-4 py-3.5">Lead &amp; Team</th>
                    <th className="px-4 py-3.5">Progress vs Burn</th>
                    <th className="px-4 py-3.5 text-right">Budget / Live Cost</th>
                    <th className="px-4 py-3.5 text-right">Billed / Due / DLP</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredSites.map((item) => {
                    const { site, fin } = item;
                    const statusMeta = SITE_STATUS_META[site.status];
                    return (
                      <tr key={site.id} className="hover:bg-slate-50/75 transition">
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => openProjectDrawer(item, "overview")}
                            className="font-bold text-slate-950 hover:text-blue-700 text-left cursor-pointer block"
                          >
                            {site.name}
                          </button>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px]">
                            <span className="font-mono font-bold text-blue-700">{site.code}</span>
                            <span>·</span>
                            <button
                              type="button"
                              onClick={() => openClientDrawer(site.clientName)}
                              className="text-indigo-700 font-semibold hover:underline cursor-pointer"
                            >
                              {site.clientName}
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-slate-800">{site.managerName}</div>
                          <div className="text-[11px] text-slate-500">
                            {item.presentToday}/{item.siteStaff.length} Present Today · {site.city}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 min-w-[140px]">
                          <div className="flex justify-between text-[11px] font-bold">
                            <span>{site.progressPercent}% Done</span>
                            <span className={item.isOverBudget ? "text-rose-600" : "text-slate-500"}>
                              {item.burnPct}% Spent
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1 overflow-hidden">
                            <div
                              className="h-full bg-slate-900 rounded-full"
                              style={{ width: `${site.progressPercent}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          <div className="font-bold text-slate-950">{formatCompact(site.budget)}</div>
                          <div className={`text-[11px] font-semibold ${item.isOverBudget ? "text-rose-600" : "text-slate-500"}`}>
                            Spent {formatCompact(fin.liveSpentInr)}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          <div className="font-bold text-slate-950">{formatCompact(fin.siteBilledInr)}</div>
                          <div className="text-[11px] text-emerald-700 font-semibold">
                            Due {formatCompact(item.receivableDue)}
                            {item.retentionLocked > 0 ? ` · Ret ${formatCompact(item.retentionLocked)}` : ""}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusMeta.badgeCls}`}>
                            {statusMeta.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openProjectDrawer(item, "overview")}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-900 font-bold hover:bg-slate-200 cursor-pointer"
                            >
                              Manage
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenSaleForSite(site.id, site.clientName)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                            >
                              + Bill
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 2: CLIENT ACCOUNTS PORTFOLIO                             */}
      {/* ============================================================ */}
      {mainTab === "clients" && (
        <>
          {filteredClients.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">No Client Accounts Found</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Clients appear automatically from your active projects and RA/tax invoices.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewProjectModal()}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
              >
                + Add Client Project
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4 sm:gap-5">
              {filteredClients.map((client) => {
                const primarySiteId = client.projects[0]?.site.id || data.sites[0]?.id || 1;
                return (
                  <div
                    key={client.clientName}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold text-sm flex items-center justify-center shrink-0">
                            {getClientInitials(client.clientName)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openClientDrawer(client.clientName)}
                              className="font-extrabold text-slate-950 text-base hover:text-blue-700 transition text-left truncate block max-w-full cursor-pointer"
                            >
                              {client.clientName}
                            </button>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
                              <span>{client.projects.length} Project{client.projects.length === 1 ? "" : "s"}</span>
                              <span>·</span>
                              <span>{client.invoices.length} Invoice{client.invoices.length === 1 ? "" : "s"}</span>
                              {client.cities.length > 0 && (
                                <>
                                  <span>·</span>
                                  <span>{client.cities.join(", ")}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {client.receivableDue > 0 ? (
                          <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-extrabold shrink-0">
                            Due {formatCompact(client.receivableDue)}
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold shrink-0">
                            Settled ✓
                          </span>
                        )}
                      </div>

                      {/* Linked Projects Pills */}
                      {client.projects.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {client.projects.map((p) => (
                            <button
                              key={p.site.id}
                              type="button"
                              onClick={() => openProjectDrawer(p, "overview")}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 text-[11px] font-semibold transition cursor-pointer"
                            >
                              <span className="font-mono text-[10px] text-slate-500">{p.site.code}</span>
                              <span>{p.site.name}</span>
                              <span className="text-[10px] text-slate-400">({p.site.progressPercent}%)</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Client Financial Ledger Metrics */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px]">
                        <div>
                          <div className="text-slate-500">Contract Book</div>
                          <div className="font-extrabold text-slate-950 tabular-nums mt-0.5">
                            {formatCompact(client.contractValue)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Total Billed</div>
                          <div className="font-extrabold text-slate-950 tabular-nums mt-0.5">
                            {formatCompact(client.totalBilled)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">DLP Retention</div>
                          <div className="font-extrabold text-indigo-700 tabular-nums mt-0.5">
                            {formatCompact(client.retentionLocked)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-500">Collectible Due</div>
                          <div className="font-extrabold text-emerald-700 tabular-nums mt-0.5">
                            {formatCompact(client.receivableDue)}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Client Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs font-bold">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {client.receivableDue > 0 && (
                          <button
                            type="button"
                            onClick={() => onOpenReceivePaymentForClient(client.clientName, client.receivableDue)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                          >
                            Collect Payment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenSaleForSite(primarySiteId, client.clientName)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                        >
                          + Raise Bill
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenNewProjectModal(client.clientName)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition cursor-pointer"
                        >
                          + New Project
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => openClientDrawer(client.clientName)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 cursor-pointer"
                      >
                        <span>Client Ledger</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 3: SCOPE VARIATIONS & SNAG CHECKLIST                     */}
      {/* ============================================================ */}
      {mainTab === "variations" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-950">
                Scope Variations, Extra Work &amp; Snag Punch-List
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Log client-approved scope changes or site snag tasks and convert billable extra work into an invoice in 1 click.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <ModernSelect
                value={varSiteFilter}
                onChange={(e) => setVarSiteFilter(e.target.value)}
                containerClassName="w-auto"
                className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800"
              >
                <option value="all">All Projects</option>
                {data.sites.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </ModernSelect>
              {(["all", "pending", "done", "billed"] as const).map((stKey) => (
                <button
                  key={stKey}
                  type="button"
                  onClick={() => setVarStatusFilter(stKey)}
                  className={`px-2.5 py-1.5 rounded-xl capitalize transition cursor-pointer ${
                    varStatusFilter === stKey
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {stKey}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateSiteVariation}
            className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs"
          >
            <ModernSelect
              value={varSiteId || String(data.sites[0]?.id || "")}
              onChange={(e) => setVarSiteId(e.target.value)}
              containerClassName="col-span-1 sm:col-span-3"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              {data.sites.length === 0 ? (
                <option value="1">Main Site</option>
              ) : (
                data.sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))
              )}
            </ModernSelect>
            <ModernSelect
              value={varKind}
              onChange={(e) => setVarKind(e.target.value as "extra_work" | "snag_task")}
              searchable={false}
              containerClassName="col-span-1 sm:col-span-2"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="extra_work">Billable Extra Work</option>
              <option value="snag_task">Snag / Punch Item</option>
            </ModernSelect>
            <input
              type="text"
              required
              placeholder={
                varKind === "extra_work"
                  ? "e.g. Extra facade ACP cladding on West elevation"
                  : "e.g. Rectify Basement-2 expansion joint sealant"
              }
              value={varTitle}
              onChange={(e) => setVarTitle(e.target.value)}
              className="col-span-2 sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium"
            />
            {varKind === "extra_work" && (
              <input
                type="number"
                min="0"
                placeholder="Amount ₹"
                value={varAmount}
                onChange={(e) => setVarAmount(e.target.value)}
                className="col-span-1 sm:col-span-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-bold"
              />
            )}
            <button
              type="submit"
              className={`${
                varKind === "extra_work" ? "col-span-1 sm:col-span-2" : "col-span-2 sm:col-span-3"
              } px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold transition cursor-pointer`}
            >
              + Log Item
            </button>
          </form>

          {filteredVariations.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">
              No variations or snag items match your selection.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {filteredVariations.map((v) => (
                <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        v.kind === "extra_work" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {v.kind === "extra_work" ? "Extra Work" : "Snag / Punch"}
                    </span>
                    <span className={`font-bold ${v.status === "done" ? "line-through text-slate-400" : "text-slate-900"}`}>
                      {v.title}
                    </span>
                    <span className="text-slate-400">· {v.siteName} · {v.date}</span>
                    {v.amount > 0 && (
                      <span className="font-extrabold text-slate-950">₹{v.amount.toLocaleString("en-IN")}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-bold">
                    {v.kind === "extra_work" && v.amount > 0 && v.status !== "billed" && (
                      <button
                        type="button"
                        onClick={() => handleBillVariationToClient(v)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        + Bill Client
                      </button>
                    )}
                    {v.status === "billed" ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Billed ✓
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleToggleVariationDone(v.id)}
                        className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                          v.status === "done"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {v.status === "done" ? "✓ Done" : "Mark Done"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteVariation(v.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER PROJECT COMMAND DRAWER (z-[45])                   */}
      {/* ============================================================ */}
      {drawerProject && (() => {
        const { site, fin } = drawerProject;
        const statusMeta = SITE_STATUS_META[site.status];
        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerSiteId(null)} />
            <aside
              aria-label={`Project details for ${site.name}`}
              className="relative z-10 w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              {/* Drawer Top Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 space-y-3 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                        {site.code}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusMeta.badgeCls}`}>
                        {statusMeta.label}
                      </span>
                    </div>
                    <h2 className="font-extrabold text-slate-950 text-lg mt-1.5 truncate">{site.name}</h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-0.5">
                      <button
                        type="button"
                        onClick={() => openClientDrawer(site.clientName)}
                        className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:underline cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>{site.clientName}</span>
                      </button>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{site.location}, {site.city}</span>
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close drawer"
                    onClick={() => setDrawerSiteId(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer shrink-0"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Drawer Quick Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => onOpenSaleForSite(site.id, site.clientName)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>+ Raise RA Bill</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenDprModal(site.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
                    <span>+ Log DPR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSiteFilter(site.id);
                      showToast(`Scoped workspace to "${site.name}"`);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer ${
                      selectedSiteFilter === site.id
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100"
                    }`}
                  >
                    <span>{selectedSiteFilter === site.id ? "Workspace Scoped ✓" : "Scope Dashboard Here"}</span>
                  </button>
                </div>

                {/* Drawer Internal Navigation Tabs */}
                <div className="flex flex-wrap gap-1 pt-1 text-[11px] font-bold">
                  {(
                    [
                      ["overview", "Cost & Progress"],
                      ["billing", `Billing & DLP (${drawerProject.siteSales.length})`],
                      ["team", `Team & DPRs (${drawerProject.siteStaff.length})`],
                      ["variations", `Extras & Snags (${drawerProject.siteVars.length})`],
                      ["edit", "Edit Details"],
                    ] as const
                  ).map(([tKey, tLbl]) => (
                    <button
                      key={tKey}
                      type="button"
                      onClick={() => setDrawerTab(tKey)}
                      className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                        drawerTab === tKey
                          ? "bg-slate-900 text-white"
                          : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {tLbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
                {drawerTab === "overview" && (
                  <>
                    {/* Financial Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Contract Budget</div>
                        <div className="font-extrabold text-slate-950 text-sm mt-0.5">
                          ₹{site.budget.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Actual Cost (Live)</div>
                        <div className={`font-extrabold text-sm mt-0.5 ${drawerProject.isOverBudget ? "text-rose-600" : "text-slate-950"}`}>
                          ₹{fin.liveSpentInr.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Remaining Runway</div>
                        <div className={`font-extrabold text-sm mt-0.5 ${drawerProject.isOverBudget ? "text-rose-600" : "text-emerald-700"}`}>
                          ₹{drawerProject.remainingBudget.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-900 text-white">
                        <div className="text-slate-300 text-[11px]">Net Cash Margin</div>
                        <div className={`font-extrabold text-sm mt-0.5 ${fin.netMarginInr >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                          {fin.netMarginInr >= 0 ? "+" : ""}₹{fin.netMarginInr.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>

                    {/* Direct Cost Composition Split */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-950 text-sm">Live Cost Breakdown</h3>
                        <span className="text-[11px] font-semibold text-slate-500">
                          Materials + Wages + Direct Expenses
                        </span>
                      </div>
                      {(() => {
                        const denom = Math.max(fin.sitePurchasesInr + fin.siteWagesInr + fin.siteExpensesInr, 1);
                        const matPct = Math.round((fin.sitePurchasesInr / denom) * 100);
                        const wagePct = Math.round((fin.siteWagesInr / denom) * 100);
                        const expPct = Math.max(0, 100 - matPct - wagePct);
                        return (
                          <div className="space-y-3">
                            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex">
                              <div className="bg-blue-600 h-full" style={{ width: `${matPct}%` }} title="Material POs" />
                              <div className="bg-emerald-500 h-full" style={{ width: `${wagePct}%` }} title="Staff & Labor Wages" />
                              <div className="bg-amber-500 h-full" style={{ width: `${expPct}%` }} title="Site Expenses" />
                            </div>
                            <div className="grid grid-cols-3 gap-2.5 text-[11px]">
                              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200">
                                <div className="text-blue-800 font-semibold">Material POs ({drawerProject.sitePurchases.length})</div>
                                <div className="font-extrabold text-slate-950 text-sm mt-0.5">
                                  ₹{fin.sitePurchasesInr.toLocaleString("en-IN")}
                                </div>
                              </div>
                              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                                <div className="text-emerald-800 font-semibold">Team Wages ({drawerProject.siteStaff.length})</div>
                                <div className="font-extrabold text-slate-950 text-sm mt-0.5">
                                  ₹{fin.siteWagesInr.toLocaleString("en-IN")}
                                </div>
                              </div>
                              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                                <div className="text-amber-800 font-semibold">Site Expenses ({drawerProject.siteExpenses.length})</div>
                                <div className="font-extrabold text-slate-950 text-sm mt-0.5">
                                  ₹{fin.siteExpensesInr.toLocaleString("en-IN")}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Interactive Execution Milestone Control */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-slate-950 text-sm">Execution Progress Control</h3>
                          <p className="text-[11px] text-slate-500">
                            Lead: <b>{site.managerName}</b> · Adjust slider or tap a milestone
                          </p>
                        </div>
                        <span className="text-lg font-extrabold text-slate-950">{site.progressPercent}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={site.progressPercent}
                        onChange={(e) => handleUpdateSiteProgress(site.id, Number(e.target.value))}
                        className="w-full accent-slate-900 cursor-pointer"
                      />
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                        {[10, 25, 50, 75, 90, 100].map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => handleUpdateSiteProgress(site.id, pct, pct === 100 ? "completed" : undefined)}
                            className={`px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                              site.progressPercent === pct
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Store Stock Health */}
                    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-950 text-sm">
                          Site Material Stock ({drawerProject.siteInventory.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSiteFilter(site.id);
                            setDrawerSiteId(null);
                            setActiveView("inventory");
                          }}
                          className="text-blue-700 font-bold hover:underline cursor-pointer"
                        >
                          Manage Store →
                        </button>
                      </div>
                      {drawerProject.siteInventory.length === 0 ? (
                        <p className="text-slate-400 py-2">No materials allocated directly to this site yet.</p>
                      ) : (
                        <div className="grid sm:grid-cols-2 gap-2">
                          {drawerProject.siteInventory.slice(0, 6).map((inv) => (
                            <div
                              key={inv.id}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">{inv.name}</div>
                                <div className="text-[10px] text-slate-500">Min threshold: {inv.minThreshold} {inv.unit}</div>
                              </div>
                              <span
                                className={`font-extrabold px-2 py-0.5 rounded-lg text-[11px] shrink-0 ${
                                  inv.status === "healthy"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-rose-50 text-rose-700"
                                }`}
                              >
                                {inv.currentStock} {inv.unit}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {drawerTab === "billing" && (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-slate-500 text-[11px]">Billed to Date</div>
                        <div className="font-extrabold text-slate-950 text-sm">
                          ₹{fin.siteBilledInr.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                        <div className="text-emerald-700 text-[11px]">Cash Collected</div>
                        <div className="font-extrabold text-emerald-950 text-sm">
                          ₹{drawerProject.cashCollected.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                        <div className="text-amber-700 text-[11px]">Collectible Due</div>
                        <div className="font-extrabold text-amber-950 text-sm">
                          ₹{drawerProject.receivableDue.toLocaleString("en-IN")}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                        <div className="text-indigo-700 text-[11px]">DLP Retention Held</div>
                        <div className="font-extrabold text-indigo-950 text-sm">
                          ₹{drawerProject.retentionLocked.toLocaleString("en-IN")}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">
                        Client Invoices &amp; RA Bills ({drawerProject.siteSales.length})
                      </span>
                      <div className="flex items-center gap-2">
                        {drawerProject.receivableDue > 0 && (
                          <button
                            type="button"
                            onClick={() => onOpenReceivePaymentForClient(site.clientName, drawerProject.receivableDue)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
                          >
                            Collect Payment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenSaleForSite(site.id, site.clientName)}
                          className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                        >
                          + Raise RA / Tax Bill
                        </button>
                      </div>
                    </div>

                    {drawerProject.siteSales.length === 0 ? (
                      <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 text-slate-400">
                        No client invoices or RA bills raised for this project yet.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {drawerProject.siteSales.map((inv) => {
                          const due = getSaleCollectibleDue(inv);
                          return (
                            <div key={inv.id} className="p-3.5 rounded-2xl border border-slate-200 bg-white space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-mono font-bold text-slate-950">{inv.invoiceNumber}</span>
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                                      {BILL_TYPE_LABEL[inv.billType || "tax_invoice"] || "Invoice"}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                        inv.paymentStatus === "paid"
                                          ? "bg-emerald-50 text-emerald-700"
                                          : inv.paymentStatus === "partial"
                                            ? "bg-blue-50 text-blue-700"
                                            : "bg-amber-50 text-amber-800"
                                      }`}
                                    >
                                      {inv.paymentStatus}
                                    </span>
                                  </div>
                                  {inv.workDescription && (
                                    <p className="text-[11px] text-slate-600 mt-1">{inv.workDescription}</p>
                                  )}
                                  <p className="text-[10px] text-slate-400 mt-1">
                                    Due date: {inv.dueDate}
                                    {(inv.tdsDeducted || 0) > 0 && ` · TDS ₹${(inv.tdsDeducted || 0).toLocaleString("en-IN")}`}
                                    {(inv.retentionHeld || 0) > 0 &&
                                      ` · Retention ₹${(inv.retentionHeld || 0).toLocaleString("en-IN")} (${
                                        inv.retentionReleased ? "Released" : "Held"
                                      })`}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-extrabold text-slate-950 text-sm">
                                    ₹{inv.totalAmount.toLocaleString("en-IN")}
                                  </div>
                                  {due > 0 && (
                                    <div className="text-[10px] font-bold text-amber-700">
                                      Due ₹{due.toLocaleString("en-IN")}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-100 text-[11px] font-bold">
                                <button
                                  type="button"
                                  onClick={() => onViewInvoiceSlip(inv)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>Invoice Slip</span>
                                </button>
                                {(inv.retentionHeld || 0) > 0 && !inv.retentionReleased && (
                                  <button
                                    type="button"
                                    onClick={() => handleReleaseRetention(inv.id)}
                                    className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                  >
                                    Release DLP Retention
                                  </button>
                                )}
                                {inv.paymentStatus !== "paid" && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkSalePaid(inv.id)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                  >
                                    Mark Paid
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {drawerTab === "team" && (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-950 text-sm">
                          Assigned Team &amp; Crews ({drawerProject.siteStaff.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSiteFilter(site.id);
                            setDrawerSiteId(null);
                            setActiveView("staff");
                          }}
                          className="text-blue-700 font-bold hover:underline cursor-pointer"
                        >
                          Mark Attendance →
                        </button>
                      </div>

                      {drawerProject.siteStaff.length === 0 ? (
                        <p className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-center">
                          No staff or labor crews assigned to this site yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {drawerProject.siteStaff.map((st) => {
                            const todaySt = getStaffDayStatus(st, currentDayOfMonth);
                            return (
                              <div
                                key={st.id}
                                className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-950 truncate">{st.name}</div>
                                  <div className="text-[11px] text-slate-500">
                                    {st.trade} · {st.dailyWage ? `₹${st.dailyWage}/day` : `₹${(st.monthlySalary || 0).toLocaleString("en-IN")}/mo`}
                                  </div>
                                </div>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                                    todaySt === "present"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : todaySt === "half_day"
                                        ? "bg-amber-50 text-amber-800"
                                        : todaySt === "absent"
                                          ? "bg-rose-50 text-rose-700"
                                          : "bg-slate-100 text-slate-500"
                                  }`}
                                >
                                  {todaySt.replace("_", " ")}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-slate-200">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-slate-950 text-sm">
                          Daily Progress Reports ({drawerProject.siteDprs.length})
                        </h3>
                        <button
                          type="button"
                          onClick={() => onOpenDprModal(site.id)}
                          className="px-3 py-1 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          + Add DPR
                        </button>
                      </div>
                      {drawerProject.siteDprs.length === 0 ? (
                        <p className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-center">
                          No Daily Progress Reports logged for this project yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {drawerProject.siteDprs.slice(0, 6).map((dpr) => (
                            <div key={dpr.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-slate-900">{dpr.date} · {dpr.engineerName}</span>
                                <span className="text-slate-500">{dpr.laborCount} workers · {dpr.weather}</span>
                              </div>
                              <p className="text-slate-700">{dpr.workCompleted}</p>
                              {dpr.blockers && dpr.blockers.toLowerCase() !== "none" && (
                                <p className="text-[11px] font-semibold text-rose-700">
                                  Blocker: {dpr.blockers}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {drawerTab === "variations" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-slate-950 text-sm">
                        Project Variations &amp; Snags ({drawerProject.siteVars.length})
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setVarSiteId(String(site.id));
                          setVarSiteFilter(String(site.id));
                          setMainTab("variations");
                          setDrawerSiteId(null);
                        }}
                        className="text-blue-700 font-bold hover:underline cursor-pointer"
                      >
                        + Add Variation / Snag →
                      </button>
                    </div>
                    {drawerProject.siteVars.length === 0 ? (
                      <div className="p-8 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                        No extra work variations or snags recorded on this project.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {drawerProject.siteVars.map((v) => (
                          <div
                            key={v.id}
                            className="p-3 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2"
                          >
                            <div>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full mr-2 ${
                                  v.kind === "extra_work" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {v.kind === "extra_work" ? "Extra Work" : "Snag"}
                              </span>
                              <span className={`font-bold ${v.status === "done" ? "line-through text-slate-400" : "text-slate-900"}`}>
                                {v.title}
                              </span>
                              {v.amount > 0 && (
                                <span className="ml-2 font-extrabold text-slate-950">
                                  ₹{v.amount.toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 font-bold text-[11px]">
                              {v.kind === "extra_work" && v.amount > 0 && v.status !== "billed" && (
                                <button
                                  type="button"
                                  onClick={() => handleBillVariationToClient(v)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  + Bill Client
                                </button>
                              )}
                              {v.status === "billed" ? (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">Billed ✓</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleVariationDone(v.id)}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  {v.status === "done" ? "✓ Done" : "Mark Done"}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {drawerTab === "edit" && editDraft && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleUpdateSiteDetails(site.id, editDraft);
                    }}
                    className="space-y-3"
                  >
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                        <input
                          type="text"
                          required
                          value={editDraft.name}
                          onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Site Code *</label>
                        <input
                          type="text"
                          required
                          value={editDraft.code}
                          onChange={(e) => setEditDraft({ ...editDraft, code: e.target.value.toUpperCase() })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Client Name *</label>
                        <input
                          type="text"
                          required
                          value={editDraft.clientName}
                          onChange={(e) => setEditDraft({ ...editDraft, clientName: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Project Manager / Lead</label>
                        <input
                          type="text"
                          value={editDraft.managerName}
                          onChange={(e) => setEditDraft({ ...editDraft, managerName: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Contract Budget (INR) *</label>
                        <input
                          type="number"
                          min="0"
                          required
                          value={editDraft.budget}
                          onChange={(e) => setEditDraft({ ...editDraft, budget: Number(e.target.value) || 0 })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Status</label>
                        <ModernSelect
                          value={editDraft.status}
                          onChange={(e) => setEditDraft({ ...editDraft, status: e.target.value as SiteStatus })}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                        >
                          <option value="planning">Planning</option>
                          <option value="in_progress">In Progress</option>
                          <option value="on_hold">On Hold</option>
                          <option value="completed">Completed</option>
                        </ModernSelect>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-700 mb-1">Site Location / Address</label>
                        <input
                          type="text"
                          value={editDraft.location}
                          onChange={(e) => setEditDraft({ ...editDraft, location: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">City</label>
                        <input
                          type="text"
                          value={editDraft.city}
                          onChange={(e) => setEditDraft({ ...editDraft, city: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="submit"
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 shadow-sm cursor-pointer"
                      >
                        Save Project Changes
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Sticky Footer */}
              <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDrawerSiteId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSiteFilter(site.id);
                    setDrawerSiteId(null);
                    setActiveView("reports");
                    showToast(`Opened Financial & Cost Ledger for "${site.name}"`);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  <span>Open Full Site Ledger</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </aside>
          </div>
        );
      })()}

      {/* ============================================================ */}
      {/* SLIDE-OVER CLIENT ACCOUNT DRAWER (z-[45])                    */}
      {/* ============================================================ */}
      {drawerClient && (() => {
        const primarySiteId = drawerClient.projects[0]?.site.id || data.sites[0]?.id || 1;
        const reminderMsg = [
          `Hello ${drawerClient.clientName} team,`,
          `This is a gentle billing summary for your active projects:`,
          `• Total Billed: Rs.${drawerClient.totalBilled.toLocaleString("en-IN")}`,
          `• Received to Date: Rs.${drawerClient.cashCollected.toLocaleString("en-IN")}`,
          drawerClient.retentionLocked > 0 ? `• DLP Retention Held: Rs.${drawerClient.retentionLocked.toLocaleString("en-IN")}` : "",
          `*Balance Collectible Due: Rs.${drawerClient.receivableDue.toLocaleString("en-IN")}*`,
          `Kindly arrange remittance at your convenience. Thank you.`,
        ]
          .filter(Boolean)
          .join("\n");

        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerClientName(null)} />
            <aside
              aria-label={`Client account details for ${drawerClient.clientName}`}
              className="relative z-10 w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 space-y-3 shrink-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-extrabold text-sm flex items-center justify-center shrink-0">
                      {getClientInitials(drawerClient.clientName)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-extrabold text-slate-950 text-lg truncate">{drawerClient.clientName}</h2>
                      <p className="text-xs text-slate-500">
                        {drawerClient.projects.length} Project{drawerClient.projects.length === 1 ? "" : "s"} ·{" "}
                        {drawerClient.invoices.length} Invoice{drawerClient.invoices.length === 1 ? "" : "s"}
                        {drawerClient.cities.length > 0 ? ` · ${drawerClient.cities.join(", ")}` : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close client drawer"
                    onClick={() => setDrawerClientName(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  {drawerClient.receivableDue > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenReceivePaymentForClient(drawerClient.clientName, drawerClient.receivableDue)
                      }
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Collect Payment
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenSaleForSite(primarySiteId, drawerClient.clientName)}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                  >
                    + Raise RA Bill
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNewProjectModal(drawerClient.clientName)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    + New Project
                  </button>
                  {drawerClient.receivableDue > 0 && (
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(reminderMsg)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp Summary</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 text-[11px]">Contract Book</div>
                    <div className="font-extrabold text-slate-950 text-sm">
                      ₹{drawerClient.contractValue.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 text-[11px]">Total Billed</div>
                    <div className="font-extrabold text-slate-950 text-sm">
                      ₹{drawerClient.totalBilled.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700 text-[11px]">Cash Collected</div>
                    <div className="font-extrabold text-emerald-950 text-sm">
                      ₹{drawerClient.cashCollected.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-amber-700 text-[11px]">Receivable Due</div>
                    <div className="font-extrabold text-amber-950 text-sm">
                      ₹{drawerClient.receivableDue.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                    <div className="text-indigo-700 text-[11px]">DLP Retention</div>
                    <div className="font-extrabold text-indigo-950 text-sm">
                      ₹{drawerClient.retentionLocked.toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 text-[11px]">TDS Deducted</div>
                    <div className="font-extrabold text-slate-950 text-sm">
                      ₹{drawerClient.tdsDeducted.toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                {/* Linked Projects */}
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-950 text-sm">
                    Linked Projects ({drawerClient.projects.length})
                  </h3>
                  {drawerClient.projects.length === 0 ? (
                    <p className="text-slate-400">No projects assigned directly to this client.</p>
                  ) : (
                    <div className="space-y-2">
                      {drawerClient.projects.map((p) => (
                        <button
                          key={p.site.id}
                          type="button"
                          onClick={() => openProjectDrawer(p, "overview")}
                          className="w-full text-left p-3 rounded-xl border border-slate-200 bg-white hover:bg-blue-50/40 hover:border-blue-200 transition flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-950 truncate">{p.site.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {p.site.code} · Budget {formatCompact(p.site.budget)} · {p.site.progressPercent}% complete
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Client Invoice History */}
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-950 text-sm">
                    Client Billing Ledger ({drawerClient.invoices.length})
                  </h3>
                  {drawerClient.invoices.length === 0 ? (
                    <p className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-center">
                      No invoices issued to this client yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {drawerClient.invoices.map((inv) => {
                        const due = getSaleCollectibleDue(inv);
                        return (
                          <div key={inv.id} className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-mono font-bold text-slate-950">
                                  {inv.invoiceNumber} · <span className="font-sans text-slate-600">{inv.siteName}</span>
                                </div>
                                {inv.workDescription && (
                                  <p className="text-[11px] text-slate-500 mt-0.5">{inv.workDescription}</p>
                                )}
                              </div>
                              <div className="text-right shrink-0">
                                <div className="font-extrabold text-slate-950">
                                  ₹{inv.totalAmount.toLocaleString("en-IN")}
                                </div>
                                {due > 0 && (
                                  <div className="text-[10px] font-bold text-amber-700">
                                    Due ₹{due.toLocaleString("en-IN")}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1.5 border-t border-slate-100 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => onViewInvoiceSlip(inv)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
                              >
                                View Slip
                              </button>
                              {(inv.retentionHeld || 0) > 0 && !inv.retentionReleased && (
                                <button
                                  type="button"
                                  onClick={() => handleReleaseRetention(inv.id)}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                >
                                  Release Retention
                                </button>
                              )}
                              {inv.paymentStatus !== "paid" && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkSalePaid(inv.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  Mark Paid
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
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
