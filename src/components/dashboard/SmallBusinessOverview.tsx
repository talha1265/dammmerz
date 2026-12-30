"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Factory,
  HardHat,
  Mic,
  Package,
  Pencil,
  Plus,
  Printer,
  Receipt,
  ShieldAlert,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Users,
  Volume2,
  VolumeX,
  Warehouse,
  Wifi,
  WifiOff,
  Wrench,
} from "lucide-react";
import { MockState, UserRole, getBranchMeta, getShopSaleCreditDue } from "@/lib/data/mock-db";
import { buildUnifiedBillsList, getBillStatusBadgeClasses } from "@/lib/dashboard/billing-helpers";
import { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { DashboardAnalyticsCharts } from "@/components/dashboard/DashboardAnalyticsCharts";

export interface SmallBusinessOverviewProps {
  data: MockState;
  userRole: UserRole;
  isMfgFocused: boolean;
  totalSalesInr: number;
  totalPurchasesInr: number;
  totalInventoryValuationInr: number;
  totalDebtorsReceivablesInr: number;
  totalCreditorsPayablesInr: number;
  totalExpensesInr?: number;
  pendingApprovalsCount: number;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setSalesTab: React.Dispatch<React.SetStateAction<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  setSelectedInvoiceForBill?: React.Dispatch<React.SetStateAction<MockState["sales"][0] | null>>;
  setSelectedShopBillForPrint?: React.Dispatch<React.SetStateAction<MockState["shopSales"][0] | null>>;
  handleMarkSalePaid?: (saleId: number) => void;
  handleMarkShopSalePaid?: (saleId: number) => void;
  onOpenEditBill?: (bill: { kind: "pos" | "invoice"; id: number }) => void;
  handleLoadSampleTemplate: () => void;
  handleClearAllData: () => void;
  hasDemoData?: boolean;
  handleApprovalAction: (id: number, decision: "approve" | "reject") => void;
  handleQuickCashOrUdhar: (payload: {
    partyName: string;
    amount: number;
    entryType: "cash" | "upi" | "udhar" | "expense";
  }) => void;
  onOpenCreateShop: () => void;
  activeBranchLabel?: string | null;
  onClearBranchFilter?: () => void;
  onOpenReceiveCustomerPayment?: () => void;
  showToast: (msg: string) => void;
}

export const SmallBusinessOverview: React.FC<SmallBusinessOverviewProps> = memo(({
  data,
  userRole,
  isMfgFocused,
  totalSalesInr,
  totalPurchasesInr,
  totalInventoryValuationInr,
  totalDebtorsReceivablesInr,
  totalCreditorsPayablesInr,
  totalExpensesInr = 0,
  pendingApprovalsCount,
  setActiveView,
  setSalesTab,
  setModalOpen,
  setSelectedInvoiceForBill,
  setSelectedShopBillForPrint,
  handleMarkSalePaid,
  handleMarkShopSalePaid,
  onOpenEditBill,
  handleLoadSampleTemplate,
  handleClearAllData,
  hasDemoData = false,
  handleApprovalAction,
  handleQuickCashOrUdhar,
  onOpenCreateShop,
  activeBranchLabel,
  onClearBranchFilter,
  onOpenReceiveCustomerPayment,
  showToast,
}) => {
  const [isOnline, setIsOnline] = useState(true);
  const [soundboxOn, setSoundboxOn] = useState(true);
  const [greeting, setGreeting] = useState("Namaste");
  const [quickParty, setQuickParty] = useState("");
  const [quickAmount, setQuickAmount] = useState("");
  const [quickType, setQuickType] = useState<"cash" | "upi" | "udhar" | "expense">("upi");
  const [recentBillFilter, setRecentBillFilter] = useState<"all" | "partial" | "udhar" | "paid">("all");
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [chartLens, setChartLens] = useState<"all" | "money" | "stock">("all");
  const quickAmountRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const savedMute = localStorage.getItem("dammerz_soundbox");
    if (savedMute === "off") setSoundboxOn(false);

    const hr = new Date().getHours();
    if (hr < 12) setGreeting("Good Morning");
    else if (hr < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      showToast(text);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-IN";
      u.rate = 0.95;
      window.speechSynthesis.speak(u);
    } catch { }
  };

  const toggleSoundbox = () => {
    const next = !soundboxOn;
    setSoundboxOn(next);
    try {
      localStorage.setItem("dammerz_soundbox", next ? "on" : "off");
    } catch { }
    if (next) {
      speakText("Soundbox chalu hai");
      showToast("Voice Soundbox ON ✓");
    } else {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      showToast("Voice Soundbox Muted");
    }
  };

  const isProductAccount = data.businessProfile?.accountType === "product_based";
  const shopSales = data.shopSales || [];
  const posTotalInr = isProductAccount ? shopSales.reduce((acc, s) => acc + s.totalAmount, 0) : 0;
  const totalKamaiInr = totalSalesInr + posTotalInr;
  const netSurplusInr = totalKamaiInr - totalPurchasesInr - totalExpensesInr;

  const posCreditTotal = isProductAccount
    ? shopSales.reduce((a, b) => a + getShopSaleCreditDue(b), 0)
    : 0;
  const totalReceivableInr = totalDebtorsReceivablesInr + posCreditTotal;
  const collectedInr = Math.max(0, totalKamaiInr - totalReceivableInr);
  const collectionPct = totalKamaiInr > 0 ? Math.round((collectedInr / totalKamaiInr) * 100) : 100;

  const lowItems = data.inventory.filter((i) => i.currentStock <= i.minThreshold || i.status !== "healthy");
  const outItems = data.inventory.filter((i) => i.currentStock <= 0);
  const branches = data.shops || [];
  const warehouses = data.warehouses || [];
  const activeOrders = (data.customerOrders || []).filter((o) => o.orderStatus !== "cancelled");
  const pendingQueue = data.approvalQueue.filter((q) => q.status === "pending");

  const todayIsoKey = new Date().toISOString().split("T")[0];
  const staffTotal = data.staff.length;
  const staffPresentCount = data.staff.filter((s) => {
    const st = s.attendanceLog?.[todayIsoKey];
    return st === "present" || st === "half_day";
  }).length;

  const totalBillsCount = shopSales.length + data.sales.length;

  const allBillsHistory = useMemo(
    () => buildUnifiedBillsList(shopSales, data.sales),
    [shopSales, data.sales]
  );

  const recentSavedEntries = allBillsHistory.slice(0, 3);
  const filteredRecentBills = useMemo(
    () =>
      allBillsHistory
        .filter((b) => (recentBillFilter === "all" ? true : b.status === recentBillFilter))
        .slice(0, 6),
    [allBillsHistory, recentBillFilter]
  );

  // 1-Tap Repeat Customer Chips (so user doesn't have to type common names)
  const quickPartySuggestions = useMemo(() => {
    const names = new Set<string>();
    const skip = /^(walk-?in|counter sale|trade party|cash customer)/i;
    data.sales.forEach((s) => {
      const n = (s.clientName || "").trim();
      if (n && !skip.test(n)) names.add(n);
    });
    (data.customerOrders || []).forEach((o) => {
      const n = (o.customerName || "").trim();
      if (n && !skip.test(n)) names.add(n);
    });
    shopSales.forEach((b) => {
      const n = (b.customerName || "").trim();
      if (n && !skip.test(n)) names.add(n);
    });
    return Array.from(names).slice(0, 5);
  }, [data.sales, data.customerOrders, shopSales]);

  const handleListenSummary = () => {
    const summary = `Namaste! Total sales ${totalKamaiInr} rupaye hai. Parties se lena hai ${totalReceivableInr} rupaye. Stock mein kul ${data.inventory.length} items hain aur ${lowItems.length} items kam hain.`;
    speakText(summary);
    showToast("Reading business summary aloud...");
  };

  const handleMicForQuickEntry = () => {
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRec) {
      showToast("Voice typing is unavailable in this browser — tap a party + ₹ button below.");
      return;
    }
    try {
      const rec = new SpeechRec() as {
        lang: string;
        onstart?: () => void;
        onend?: () => void;
        onerror?: () => void;
        onresult?: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        start: () => void;
      };
      rec.lang = "en-IN";
      rec.onstart = () => setIsListeningVoice(true);
      rec.onend = () => setIsListeningVoice(false);
      rec.onerror = () => setIsListeningVoice(false);
      rec.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript || "";
        const numMatch = spoken.match(/(\d[\d,]*)/);
        if (numMatch) {
          setQuickAmount(numMatch[1].replace(/,/g, ""));
        }
        const cleanWords = spoken
          .replace(/\d[\d,]*/g, "")
          .replace(/\b(rupees?|rs|ka|ko|udhar|cash|upi|mila|diya)\b/gi, "")
          .trim();
        if (cleanWords) setQuickParty(cleanWords);
        if (/\b(udhar|baki|credit)\b/i.test(spoken)) setQuickType("udhar");
        else if (/\bcash\b/i.test(spoken)) setQuickType("cash");
        showToast(`Voice captured: "${spoken}"`);
      };
      rec.start();
    } catch { }
  };

  const handleQuickEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(quickAmount) || 0;
    if (amt <= 0) {
      showToast("Tap a +₹ button or enter amount first.");
      quickAmountRef.current?.focus();
      return;
    }
    const party =
      quickParty.trim() ||
      (quickType === "udhar"
        ? isProductAccount
          ? "Trade Party"
          : "Site Client"
        : quickType === "expense"
          ? isProductAccount
            ? "Shop Expense"
            : "Site Expense"
          : isProductAccount
            ? "Counter Sale"
            : "Client Payment");
    handleQuickCashOrUdhar({
      partyName: party,
      amount: amt,
      entryType: quickType,
    });
    if (soundboxOn) {
      speakText(
        quickType === "udhar"
          ? `${party} ke naam ${amt} rupaye udhar likh diya`
          : quickType === "expense"
            ? `${amt} rupaye ${party} kharch likh diya`
            : `${amt} rupaye ${quickType === "upi" ? "UPI" : "cash"} jama ho gaye`
      );
    }
    setQuickParty("");
    setQuickAmount("");
  };

  const waDailySummaryHref = `https://wa.me/?text=${encodeURIComponent(
    `📊 *${data.businessProfile?.companyName || "Business"} — Daily Hisab*\n` +
      `• Total Sales (Bikri): ₹${totalKamaiInr.toLocaleString("en-IN")}\n` +
      `• Received (Jama): ₹${collectedInr.toLocaleString("en-IN")} (${collectionPct}%)\n` +
      `• To Collect (Udhar): ₹${totalReceivableInr.toLocaleString("en-IN")}\n` +
      `• Low Stock: ${lowItems.length} items\n` +
      `• Net Profit (Bachat): ₹${netSurplusInr.toLocaleString("en-IN")}`
  )}`;

  const hasAlerts = lowItems.length > 0 || pendingQueue.length > 0 || totalReceivableInr > 0;

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-6xl mx-auto min-w-0">
      {/* Empty Workspace Helper */}
      {userRole === "owner" &&
        data.inventory.length === 0 &&
        data.sales.length === 0 &&
        activeOrders.length === 0 &&
        branches.length === 0 &&
        data.sites.length === 0 && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">See How Everything Works with Sample Data</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Load sample items, bills, and customer balances in 1 click (you can clear anytime).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleTemplate}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
            >
              + Load Demo Data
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

      {/* 1. CALM, BRIGHT WELCOME CARD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
            <span>
              {greeting}, <b className="text-slate-800">{data.businessProfile?.ownerName || "Owner"}</b>
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
              <span>{isOnline ? "Saved & Synced" : "Saved Offline"}</span>
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
            {data.businessProfile?.companyName || "My Business Dashboard"}
          </h1>
          <p className="text-xs text-slate-500">
            Simple Accounts (Hisab), Stock Control (Maal), &amp; Customer Credit (Udhar)
          </p>
          {activeBranchLabel && (
            <div className="pt-1">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-[11px] font-bold text-indigo-800">
                <span>Filtered to: {activeBranchLabel}</span>
                {onClearBranchFilter && (
                  <button
                    type="button"
                    onClick={onClearBranchFilter}
                    className="text-indigo-600 hover:text-indigo-950 underline"
                  >
                    Show All
                  </button>
                )}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleListenSummary}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition active:scale-95"
          >
            <Volume2 className="w-4 h-4 text-blue-600 shrink-0" />
            <span>Listen (Suno)</span>
          </button>

          <button
            type="button"
            onClick={toggleSoundbox}
            title={soundboxOn ? "Mute voice confirmation" : "Turn on voice confirmation"}
            className={`inline-flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition active:scale-95 ${
              soundboxOn
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-slate-50 border-slate-200 text-slate-400"
            }`}
          >
            {soundboxOn ? <Volume2 className="w-4 h-4 shrink-0" /> : <VolumeX className="w-4 h-4 shrink-0" />}
            <span className="sm:hidden">{soundboxOn ? "Sound On" : "Muted"}</span>
          </button>

          <a
            href={waDailySummaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition active:scale-95"
          >
            <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Share Hisab</span>
          </a>

          <button
            type="button"
            onClick={() => setModalOpen(isProductAccount ? "pos_bill" : "sale")}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition active:scale-95"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">Make Bill</span>
          </button>
        </div>
      </div>

      {/* 2. TODAY'S SIMPLE REMINDERS (SWIPEABLE ON MOBILE) */}
      {hasAlerts && (
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 pb-0.5 sm:pb-0">
          <span className="hidden sm:inline text-xs font-bold text-slate-500 mr-1">To Check Today:</span>
          {lowItems.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveView("inventory")}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-xs font-bold transition active:scale-95"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>{lowItems.length} Low Stock →</span>
            </button>
          )}
          {pendingQueue.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveView("approvals")}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-900 border border-blue-200 text-xs font-bold transition active:scale-95"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>{pendingQueue.length} Staff Updates →</span>
            </button>
          )}
          {totalReceivableInr > 0 && (
            <button
              type="button"
              onClick={() => {
                setSalesTab("customers");
                setActiveView("sales");
              }}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold transition tabular-nums active:scale-95"
            >
              <Users className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>₹{totalReceivableInr.toLocaleString("en-IN")} Udhar →</span>
            </button>
          )}
        </div>
      )}

      {/* 3. FOUR BIG CLEAR NUMBER CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 min-w-0">
        <div
          onClick={() => {
            setSalesTab("all");
            setActiveView("sales");
          }}
          className="min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 border-t-4 border-t-emerald-500 hover:border-emerald-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] shadow-xs cursor-pointer transition-all space-y-1.5 sm:space-y-2"
        >
          <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">Total Sales (Bikri)</p>
          <p className="text-lg sm:text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums truncate">
            ₹{totalKamaiInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10.5px] sm:text-xs text-emerald-700 font-semibold flex items-center justify-between gap-1">
            <span className="truncate">{totalBillsCount} Bills ({collectionPct}%)</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </p>
        </div>

        <div
          onClick={() => {
            setSalesTab("customers");
            setActiveView("sales");
          }}
          className="min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 border-t-4 border-t-amber-500 hover:border-amber-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] shadow-xs cursor-pointer transition-all space-y-1.5 sm:space-y-2"
        >
          <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">To Collect (Udhar)</p>
          <p className="text-lg sm:text-3xl font-extrabold text-amber-700 tracking-tight tabular-nums truncate">
            ₹{totalReceivableInr.toLocaleString("en-IN")}
          </p>
          <div className="flex items-center justify-between gap-1">
            <p className="text-[10.5px] sm:text-xs text-slate-500 font-medium truncate tabular-nums">
              Pay: ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
            </p>
            {totalReceivableInr > 0 && onOpenReceiveCustomerPayment && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenReceiveCustomerPayment();
                }}
                className="shrink-0 px-1.5 sm:px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold transition"
              >
                + Jama
              </button>
            )}
          </div>
        </div>

        <div
          onClick={() => setActiveView("inventory")}
          className="min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 border-t-4 border-t-blue-500 hover:border-blue-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] shadow-xs cursor-pointer transition-all space-y-1.5 sm:space-y-2"
        >
          <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">
            {isProductAccount ? "Stock Value (Maal)" : "Site Stock Value"}
          </p>
          <p className="text-lg sm:text-3xl font-extrabold text-slate-950 tracking-tight tabular-nums truncate">
            ₹{totalInventoryValuationInr.toLocaleString("en-IN")}
          </p>
          <p className={`text-[10.5px] sm:text-xs font-semibold truncate ${outItems.length > 0 ? "text-red-600" : "text-slate-500"}`}>
            {data.inventory.length} Items • {lowItems.length} Low
          </p>
        </div>

        <div
          onClick={() => setActiveView(pendingApprovalsCount > 0 ? "approvals" : "reports")}
          className="min-w-0 bg-white p-3.5 sm:p-5 rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] shadow-xs cursor-pointer transition-all space-y-1.5 sm:space-y-2"
        >
          <p className="text-[11px] sm:text-xs font-semibold text-slate-500 truncate">Net Profit (Bachat)</p>
          <p
            className={`text-lg sm:text-3xl font-extrabold tracking-tight tabular-nums truncate ${
              netSurplusInr >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            ₹{netSurplusInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10.5px] sm:text-xs text-slate-500 font-medium truncate">
            {totalExpensesInr > 0
              ? `After ₹${totalExpensesInr.toLocaleString("en-IN")} Kharch`
              : staffTotal > 0
                ? `${staffPresentCount}/${staffTotal} Present`
                : "Open Hisab →"}
          </p>
        </div>
      </div>

      {/* 4. FIVE CLEAN ACTION BUTTONS (SOFT ICONS, PLAIN LABELS) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setModalOpen(isProductAccount ? "pos_bill" : "sale")}
          className="min-w-0 p-3 sm:p-4 rounded-2xl bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/30 active:scale-95 transition text-left flex items-center gap-2.5 sm:gap-3.5 shadow-xs"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">Make Bill</p>
            <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">Bill Banao</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModalOpen("sale")}
          className="min-w-0 p-3 sm:p-4 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 active:scale-95 transition text-left flex items-center gap-2.5 sm:gap-3.5 shadow-xs"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">Add Credit</p>
            <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">Udhar Likho</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveView("inventory")}
          className="min-w-0 p-3 sm:p-4 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:bg-blue-50/30 transition text-left flex items-center gap-2.5 sm:gap-3.5 shadow-xs"
        >
          <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-xs sm:text-sm truncate">
              {isProductAccount ? "Products & Stock" : "Check Stock"}
            </p>
            <p className="text-[10.5px] sm:text-xs text-slate-500 truncate">
              {isProductAccount ? "Catalog (+ / -)" : "Maal (+ / -)"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModalOpen(isProductAccount ? "production" : "dpr")}
          className="p-4 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition text-left flex items-center gap-3.5 shadow-xs"
        >
          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            {isProductAccount ? <Factory className="w-5 h-5" /> : <ClipboardList className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm truncate">
              {isProductAccount ? "Raw → Ready" : "Daily Work"}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {isProductAccount ? "Bana / Production" : "Work DPR"}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setModalOpen("purchase")}
          className="col-span-2 sm:col-span-1 p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-400 hover:bg-slate-50 transition text-left flex items-center gap-3.5 shadow-xs"
        >
          <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 text-sm truncate">Buy Stock</p>
            <p className="text-xs text-slate-500 truncate">Maal Kharid</p>
          </div>
        </button>
      </div>

      {/* 5. EASY QUICK ENTRY (JALDI PAISA LIKHO) */}
      <form
        onSubmit={handleQuickEntrySubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick Cash / Credit Entry (Jaldi Paisa Likho)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tap customer name, pick ₹ amount, and click Save — no long form needed
            </p>
          </div>

          <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold gap-0.5">
            <button
              type="button"
              onClick={() => setQuickType("upi")}
              className={`px-3 py-2 rounded-lg transition ${quickType === "upi" ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600"}`}
            >
              UPI Received
            </button>
            <button
              type="button"
              onClick={() => setQuickType("cash")}
              className={`px-3 py-2 rounded-lg transition ${quickType === "cash" ? "bg-emerald-700 text-white shadow-xs" : "text-slate-600"}`}
            >
              Cash Received
            </button>
            <button
              type="button"
              onClick={() => setQuickType("udhar")}
              className={`px-3 py-2 rounded-lg transition ${quickType === "udhar" ? "bg-amber-500 text-white shadow-xs" : "text-slate-600"}`}
            >
              Credit (Udhar)
            </button>
            <button
              type="button"
              onClick={() => setQuickType("expense")}
              className={`px-3 py-2 rounded-lg transition ${quickType === "expense" ? "bg-rose-600 text-white shadow-xs" : "text-slate-600"}`}
            >
              Expense (Kharch)
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-12 gap-3 text-sm">
          <div className="sm:col-span-5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleMicForQuickEntry}
              title="Speak customer & amount"
              className={`p-3 rounded-xl border shrink-0 transition ${
                isListeningVoice
                  ? "bg-red-600 text-white border-red-600 animate-pulse"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={quickParty}
              onChange={(e) => setQuickParty(e.target.value)}
              placeholder={
                quickType === "udhar"
                  ? "Customer / Party Name..."
                  : quickType === "expense"
                    ? "Expense note (Rent, Tempo, Bijli...)"
                    : "Customer Name (optional)..."
              }
              className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="sm:col-span-4 relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-base">₹</span>
            <input
              ref={quickAmountRef}
              type="number"
              min="1"
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              placeholder="Amount..."
              className="w-full pl-8 pr-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50/50 text-base font-bold text-slate-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className={`w-full h-full min-h-[46px] px-4 rounded-xl text-white font-bold text-sm transition ${
                quickType === "udhar"
                  ? "bg-amber-500 hover:bg-amber-600"
                  : quickType === "expense"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              {quickType === "udhar"
                ? "✓ Save Udhar"
                : quickType === "expense"
                  ? "✓ Save Kharch"
                  : "✓ Save Cash / UPI"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-semibold text-slate-400 mr-1">Add ₹:</span>
            {[100, 500, 1000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setQuickAmount(String((Number(quickAmount) || 0) + amt))}
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-800 font-semibold transition tabular-nums"
              >
                +₹{amt.toLocaleString("en-IN")}
              </button>
            ))}
            {quickAmount && (
              <button
                type="button"
                onClick={() => setQuickAmount("")}
                className="px-2.5 py-1.5 rounded-full text-red-600 hover:bg-red-50 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {quickType === "expense" ? (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="font-semibold text-slate-400 mr-0.5">Type:</span>
              {["Rent", "Transport", "Electricity", "Salary & Tea", "Other"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setQuickParty(tag);
                    quickAmountRef.current?.focus();
                  }}
                  className={`px-2.5 py-1 rounded-full border font-medium transition ${
                    quickParty === tag
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white hover:bg-rose-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          ) : (
            quickPartySuggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="font-semibold text-slate-400 mr-0.5">Parties:</span>
                {quickPartySuggestions.slice(0, 4).map((pName) => (
                  <button
                    key={pName}
                    type="button"
                    onClick={() => {
                      setQuickParty(pName);
                      quickAmountRef.current?.focus();
                    }}
                    className={`px-2.5 py-1 rounded-full border font-medium transition truncate max-w-[140px] ${
                      quickParty === pName
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {pName}
                  </button>
                ))}
              </div>
            )
          )}
        </div>

        {recentSavedEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-semibold">Last Saved:</span>
            {recentSavedEntries.map((entry) => (
              <button
                key={entry.key}
                type="button"
                onClick={() => {
                  if (entry.kind === "pos" && setSelectedShopBillForPrint) {
                    setSelectedShopBillForPrint(entry.raw);
                  } else if (entry.kind === "invoice" && setSelectedInvoiceForBill) {
                    setSelectedInvoiceForBill(entry.raw);
                  } else {
                    setSalesTab("all");
                    setActiveView("sales");
                  }
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium"
              >
                <span className={`text-[9px] font-bold px-1 rounded ${entry.kind === "pos" ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-700"}`}>
                  {entry.kind === "pos" ? "POS" : "BILL"}
                </span>
                <span className="max-w-[120px] truncate">{entry.party}</span>
                <b className="text-slate-950 tabular-nums">₹{entry.total.toLocaleString("en-IN")}</b>
                {entry.status === "partial" && (
                  <span className="text-[10px] font-bold text-amber-700">Due ₹{entry.due.toLocaleString("en-IN")}</span>
                )}
                {entry.status === "udhar" && (
                  <span className="text-[10px] font-bold text-rose-700">Udhar</span>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setSalesTab("all");
                setActiveView("sales");
              }}
              className="ml-auto text-[11px] font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
            >
              See all {totalBillsCount} bills →
            </button>
          </div>
        )}
      </form>

      {/* 5B. UNIFIED RECENT BILLS & HISTORY CARD (BOTH POS + CUSTOMER/CREDIT BILLS) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-950 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <span>Recent Bills &amp; History</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {allBillsHistory.length}
              </span>
            </h2>
            <p className="text-[11px] text-slate-500 mt-0.5">
              All Counter POS &amp; Customer / Credit bills in one place with date, paid &amp; udhar balance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: "all", label: "All" },
                { key: "partial", label: "Partial" },
                { key: "udhar", label: "Udhar" },
                { key: "paid", label: "Paid" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRecentBillFilter(f.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition ${
                  recentBillFilter === f.key
                    ? f.key === "partial"
                      ? "bg-amber-500 text-white border-amber-500"
                      : f.key === "udhar"
                        ? "bg-rose-600 text-white border-rose-600"
                        : f.key === "paid"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRecentBills.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-xs text-slate-500 font-medium">
              {allBillsHistory.length === 0
                ? "No bills created yet. Create a bill with full paid, partial (Paid + Udhar), or credit."
                : `No ${recentBillFilter} bills right now.`}
            </p>
            {allBillsHistory.length === 0 && (
              <button
                type="button"
                onClick={() => setModalOpen(isProductAccount ? "pos_bill" : "sale")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Bill</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecentBills.map((b) => (
              <div
                key={b.key}
                className="p-3.5 sm:px-5 sm:py-3.5 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded uppercase ${
                        b.kind === "pos"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {b.kind === "pos" ? "POS Bill" : "Customer Bill"}
                    </span>
                    <span className="font-mono font-bold text-slate-700">{b.billNo}</span>
                    {b.date && <span className="text-slate-500 font-semibold">• {b.date}</span>}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-bold text-sm text-slate-950 truncate">{b.party}</span>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getBillStatusBadgeClasses(b.status)}`}
                    >
                      {b.status === "paid" ? "Paid" : b.status === "partial" ? "Partial" : "Udhar"}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{b.summary}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="sm:text-right">
                    <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                      ₹{b.total.toLocaleString("en-IN")}
                    </div>
                    {b.status === "partial" && (
                      <div className="text-[10.5px] font-bold whitespace-nowrap">
                        <span className="text-emerald-700">
                          Paid ₹{b.paid.toLocaleString("en-IN")}
                          {b.partialPaidDate ? ` (${b.partialPaidDate})` : ""}
                        </span>{" "}
                        · <span className="text-amber-800">Due ₹{b.due.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    {b.status === "udhar" && (
                      <div className="text-[10.5px] font-bold text-rose-700 whitespace-nowrap">
                        Due ₹{b.due.toLocaleString("en-IN")}
                      </div>
                    )}
                    {b.status === "paid" && (
                      <div className="text-[10.5px] font-semibold text-emerald-700 whitespace-nowrap">
                        {b.modeLabel}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {b.due > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (b.kind === "pos" && handleMarkShopSalePaid) handleMarkShopSalePaid(b.id);
                          else if (b.kind === "invoice" && handleMarkSalePaid) handleMarkSalePaid(b.id);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 transition whitespace-nowrap inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Paid</span>
                      </button>
                    )}
                    {onOpenEditBill && (
                      <button
                        type="button"
                        title="Payment History / Edit Bill"
                        onClick={() => onOpenEditBill({ kind: b.kind, id: b.id })}
                        className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="View / Print / WhatsApp"
                      onClick={() => {
                        if (b.kind === "pos" && setSelectedShopBillForPrint) {
                          setSelectedShopBillForPrint(b.raw);
                        } else if (b.kind === "invoice" && setSelectedInvoiceForBill) {
                          setSelectedInvoiceForBill(b.raw);
                        } else {
                          setSalesTab("all");
                          setActiveView("sales");
                        }
                      }}
                      className="p-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 transition"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 sm:px-5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 font-medium">
            Showing {filteredRecentBills.length} of {allBillsHistory.length} total bills
          </span>
          <button
            type="button"
            onClick={() => {
              setSalesTab("all");
              setActiveView("sales");
            }}
            className="font-bold text-slate-900 hover:text-emerald-700 inline-flex items-center gap-1 transition"
          >
            <span>View All Bill History</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 6. CLEAN BUSINESS CHARTS WITH SIMPLE FOCUS PILLS */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>Business Charts (Aasan Graphs)</span>
          </h2>
          <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 text-xs font-bold">
            <button
              type="button"
              onClick={() => setChartLens("all")}
              className={`px-3 py-1.5 rounded-lg transition ${
                chartLens === "all" ? "bg-slate-900 text-white" : "text-slate-600"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setChartLens("money")}
              className={`px-3 py-1.5 rounded-lg transition ${
                chartLens === "money" ? "bg-emerald-600 text-white" : "text-slate-600"
              }`}
            >
              Money &amp; Udhar
            </button>
            <button
              type="button"
              onClick={() => setChartLens("stock")}
              className={`px-3 py-1.5 rounded-lg transition ${
                chartLens === "stock" ? "bg-blue-600 text-white" : "text-slate-600"
              }`}
            >
              Stock &amp; Branches
            </button>
          </div>
        </div>

        <DashboardAnalyticsCharts
          data={data}
          isSimpleMode={true}
          totalSalesInr={totalSalesInr}
          totalPurchasesInr={totalPurchasesInr}
          totalDebtorsReceivablesInr={totalDebtorsReceivablesInr}
          totalCreditorsPayablesInr={totalCreditorsPayablesInr}
          totalExpensesInr={totalExpensesInr}
          setActiveView={setActiveView}
          setSalesTab={setSalesTab}
          focusLens={chartLens}
        />
      </div>

      {/* 7. CLEAN BOTTOM ACTION CARDS: LOW STOCK + STAFF & UNITS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 min-w-0">
        <div className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Low Stock to Order ({lowItems.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {lowItems.length > 0 && (
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `📦 *Order List (${data.businessProfile?.companyName || "Business"})*\n` +
                      lowItems.map((i) => `• ${i.name}: ${i.currentStock} ${i.unit} bacha hai`).join("\n")
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] sm:text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 whitespace-nowrap"
                >
                  WhatsApp List
                </a>
              )}
              <button
                type="button"
                onClick={() => setActiveView("inventory")}
                className="text-[11px] sm:text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
              >
                Open Stock →
              </button>
            </div>
          </div>

          {lowItems.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
              All stock is sufficient (sab maal thik hai).
            </div>
          ) : (
            <div className="space-y-2.5 min-w-0">
              {lowItems.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  onClick={() => setActiveView("inventory")}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-2.5 cursor-pointer hover:bg-amber-50/40 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.warehouseName || item.siteName}</p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 tabular-nums whitespace-nowrap ${
                      item.currentStock <= 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.currentStock} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {pendingQueue.length > 0
                ? `Staff Entries to Approve (${pendingQueue.length})`
                : isProductAccount
                  ? `Branches & Godowns (${branches.length + warehouses.length})`
                  : `Your Sites (${data.sites.length})`}
            </h3>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {warehouses.length > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                  {warehouses.length} Godown
                </span>
              )}
              <button
                type="button"
                onClick={() => (isProductAccount ? onOpenCreateShop() : setModalOpen("site"))}
                className="text-[11px] sm:text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isProductAccount ? "Add Branch" : "Add Site"}</span>
              </button>
            </div>
          </div>

          {pendingQueue.length > 0 ? (
            <div className="space-y-2.5 min-w-0">
              {pendingQueue.slice(0, 3).map((q) => (
                <div
                  key={q.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 break-words sm:truncate">{q.summary}</p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{q.submitterName}</p>
                  </div>
                  {userRole === "owner" && (
                    <div className="flex items-center justify-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleApprovalAction(q.id, "approve")}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 active:scale-95 transition"
                      >
                        ✓ Ok
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprovalAction(q.id, "reject")}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 active:scale-95 transition"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : isProductAccount ? (
            branches.length === 0 ? (
              <div className="py-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
                No shops or manufacturing units added yet.
              </div>
            ) : (
              <div className="space-y-2">
                {branches.slice(0, 4).map((shp) => {
                  const meta = getBranchMeta(shp.branchType);
                  return (
                    <div
                      key={shp.id}
                      onClick={() => setActiveView("shops")}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white cursor-pointer transition flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                          {shp.branchType === "manufacturing_unit" ? (
                            <Factory className="w-4 h-4 text-indigo-600" />
                          ) : shp.branchType === "workshop_assembly" ? (
                            <Wrench className="w-4 h-4 text-indigo-600" />
                          ) : shp.branchType === "wholesale_depot" ? (
                            <Warehouse className="w-4 h-4 text-amber-600" />
                          ) : (
                            <Store className="w-4 h-4 text-emerald-600" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{shp.name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {meta.shortLabel} • {shp.city}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  );
                })}
              </div>
            )
          ) : data.sites.length === 0 ? (
            <div className="py-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
              No project sites added yet.
            </div>
          ) : (
            <div className="space-y-2">
              {data.sites.slice(0, 4).map((site) => (
                <div
                  key={site.id}
                  onClick={() => setActiveView("sites")}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white cursor-pointer transition flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      <HardHat className="w-4 h-4 text-blue-600" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{site.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {site.city} • {site.progressPercent}% Done
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
