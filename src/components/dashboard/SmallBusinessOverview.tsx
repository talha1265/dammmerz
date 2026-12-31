"use client";

import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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
  Wallet,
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
  setSalesTab: React.Dispatch<
    React.SetStateAction<"all" | "orders" | "invoices" | "pos" | "customers" | "estimates">
  >;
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
  const [greeting, setGreeting] = useState("Welcome");
  const [quickParty, setQuickParty] = useState("");
  const [quickAmount, setQuickAmount] = useState("");
  const [quickType, setQuickType] = useState<"cash" | "upi" | "udhar" | "expense">("upi");
  const [recentBillFilter, setRecentBillFilter] = useState<"all" | "partial" | "udhar" | "paid">("all");
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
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
      u.rate = 0.94;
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
      speakText("Voice alert is on");
      showToast("Voice Alert ON ✓");
    } else {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      showToast("Voice Alert Muted");
    }
  };

  const isProductAccount = data.businessProfile?.accountType === "product_based";
  const shopSales = data.shopSales || [];
  const posTotalInr = isProductAccount ? shopSales.reduce((acc, s) => acc + s.totalAmount, 0) : 0;
  const totalKamaiInr = totalSalesInr + posTotalInr;
  const netSurplusInr = totalKamaiInr - totalPurchasesInr - totalExpensesInr;
  const profitMarginPct = totalKamaiInr > 0 ? Math.round((netSurplusInr / totalKamaiInr) * 100) : 0;

  const posCreditTotal = isProductAccount
    ? shopSales.reduce((a, b) => a + getShopSaleCreditDue(b), 0)
    : 0;
  const totalReceivableInr = totalDebtorsReceivablesInr + posCreditTotal;
  const collectedInr = Math.max(0, totalKamaiInr - totalReceivableInr);
  const collectionPct = totalKamaiInr > 0 ? Math.round((collectedInr / totalKamaiInr) * 100) : 100;

  const lowItems = data.inventory.filter((i) => i.currentStock <= i.minThreshold || i.status !== "healthy");
  const outItems = data.inventory.filter((i) => i.currentStock <= 0);
  const healthyItemsCount = Math.max(0, data.inventory.length - lowItems.length);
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
        .slice(0, 5),
    [allBillsHistory, recentBillFilter]
  );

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
    const summary = `Namaste! Total bikri ${totalKamaiInr} rupaye hai. Customers se lena hai ${totalReceivableInr} rupaye. Shop mein ${data.inventory.length} items hain aur ${lowItems.length} items kam hain.`;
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
      showToast("Voice typing is not supported here — tap the buttons below.");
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
          .replace(/\b(rupees?|rs|ka|ko|udhar|credit|cash|upi|expense|paid|got)\b/gi, "")
          .trim();
        if (cleanWords) setQuickParty(cleanWords);
        if (/\b(udhar|baki|credit|due)\b/i.test(spoken)) setQuickType("udhar");
        else if (/\b(kharch|expense|spent)\b/i.test(spoken)) setQuickType("expense");
        else if (/\bcash\b/i.test(spoken)) setQuickType("cash");
        showToast(`Heard: "${spoken}"`);
      };
      rec.start();
    } catch { }
  };

  const handleQuickEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(quickAmount) || 0;
    if (amt <= 0) {
      showToast("Enter an amount or tap a +₹ button first.");
      quickAmountRef.current?.focus();
      return;
    }
    const party =
      quickParty.trim() ||
      (quickType === "udhar"
        ? isProductAccount
          ? "Customer Credit"
          : "Party Credit"
        : quickType === "expense"
          ? "Shop Expense"
          : "Cash Sale");
    handleQuickCashOrUdhar({
      partyName: party,
      amount: amt,
      entryType: quickType,
    });
    if (soundboxOn) {
      speakText(
        quickType === "udhar"
          ? `Saved ${amt} rupees credit for ${party}`
          : quickType === "expense"
            ? `Saved ${amt} rupees expense for ${party}`
            : `Received ${amt} rupees via ${quickType === "upi" ? "UPI" : "Cash"}`
      );
    }
    setQuickParty("");
    setQuickAmount("");
  };

  const waDailySummaryHref = `https://wa.me/?text=${encodeURIComponent(
    `📊 *${data.businessProfile?.companyName || "My Shop"} — Today's Summary*\n` +
      `• Total Sales: ₹${totalKamaiInr.toLocaleString("en-IN")}\n` +
      `• Money Received: ₹${collectedInr.toLocaleString("en-IN")}\n` +
      `• Customer Pending: ₹${totalReceivableInr.toLocaleString("en-IN")}\n` +
      `• Low Stock Items: ${lowItems.length}\n` +
      `• Net Profit: ₹${netSurplusInr.toLocaleString("en-IN")}`
  )}`;

  const actionTiles = [
    {
      key: "bill",
      icon: <Receipt className="w-5 h-5" />,
      tileBg: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
      title: "New Bill",
      sub: "Naya Bill",
      onClick: () => setModalOpen(isProductAccount ? "pos_bill" : "sale"),
    },
    {
      key: "udhar",
      icon: <Users className="w-5 h-5" />,
      tileBg: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80",
      title: "Udhar Khata",
      sub: "Lena / Dena",
      onClick: () => {
        setSalesTab("customers");
        setActiveView("sales");
      },
    },
    {
      key: "stock",
      icon: <Package className="w-5 h-5" />,
      tileBg: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80",
      title: "Check Stock",
      sub: "Maal (+ / -)",
      onClick: () => setActiveView("inventory"),
    },
    {
      key: "buy",
      icon: <ShoppingCart className="w-5 h-5" />,
      tileBg: "bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-200/80",
      title: "Buy Stock",
      sub: "Maal Kharid",
      onClick: () => setActiveView("purchases"),
    },
    {
      key: "staff",
      icon: <HardHat className="w-5 h-5" />,
      tileBg: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200/80",
      title: "Staff & Hajri",
      sub: "Pay / Theka",
      onClick: () => setActiveView("staff"),
    },
    {
      key: "gst",
      icon: <BarChart3 className="w-5 h-5" />,
      tileBg: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200/80",
      title: "GST & Profit",
      sub: "Hisab / CSV",
      onClick: () => setActiveView("reports"),
    },
  ];

  const isMoneyIn = quickType === "upi" || quickType === "cash";

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-5xl mx-auto min-w-0">
      {/* Empty Workspace Helper */}
      {userRole === "owner" &&
        data.inventory.length === 0 &&
        data.sales.length === 0 &&
        activeOrders.length === 0 &&
        branches.length === 0 &&
        data.sites.length === 0 && (
          <div className="rounded-3xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-700 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-950">
                  Explore with Ready Sample Data
                </h3>
                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                  Load sample products, bills, and customer dues in 1 click (clear anytime).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLoadSampleTemplate}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold transition shadow-sm active:scale-95"
            >
              + Load Sample Data
            </button>
          </div>
        )}

      {/* Mobile Clear Demo Data Banner */}
      {userRole === "owner" && hasDemoData && (
        <div className="md:hidden rounded-2xl border border-amber-200/90 bg-amber-50/90 p-3.5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-amber-950">Sample Demo Data Active</p>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Clear sample records anytime before starting your own work.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearAllData}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-rose-200 text-rose-700 text-xs font-bold hover:bg-rose-50 active:scale-95 transition shadow-2xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Data</span>
          </button>
        </div>
      )}

      {/* 1. CLEAN LIGHT EXECUTIVE HERO CARD */}
      <div className="relative min-w-0 w-full overflow-hidden bg-gradient-to-br from-white via-white to-emerald-50/40 rounded-3xl border border-slate-200/90 p-4 sm:p-6 text-slate-900 shadow-[0_6px_24px_rgba(15,23,42,0.05)] space-y-4">
        {/* Top Row: Shop Identity + Suno Voice Pill */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white font-display font-extrabold text-lg flex items-center justify-center shadow-sm shrink-0">
              {(data.businessProfile?.companyName || "M").trim().charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-500">{greeting}</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-bold shrink-0">
                  {isOnline ? <Wifi className="w-2.5 h-2.5" /> : <WifiOff className="w-2.5 h-2.5 text-amber-600" />}
                  <span>{isOnline ? "Saved" : "Offline"}</span>
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 truncate leading-tight mt-0.5">
                {data.businessProfile?.companyName || "My Business Home"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleListenSummary}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200/80 text-xs font-bold active:scale-95 transition"
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Suno</span>
            </button>
            <button
              type="button"
              onClick={toggleSoundbox}
              aria-label="Toggle Voice Alert"
              title={soundboxOn ? "Mute voice alert" : "Turn on voice alert"}
              className={`p-2 rounded-xl border transition active:scale-95 ${
                soundboxOn
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-slate-50 border-slate-200 text-slate-400"
              }`}
            >
              {soundboxOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Active Filter Pill (if scoped) */}
        {activeBranchLabel && (
          <div className="flex items-center">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold max-w-full">
              <span className="truncate">Filtered: {activeBranchLabel}</span>
              {onClearBranchFilter && (
                <button type="button" onClick={onClearBranchFilter} className="underline text-indigo-700 shrink-0">
                  Show All
                </button>
              )}
            </span>
          </div>
        )}

        {/* Clean Light 3-Column Vitals Strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-200/80 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-center">
          <div className="py-2.5 px-2 min-w-0">
            <p className="font-display text-sm sm:text-base font-extrabold text-emerald-700 tabular-nums leading-none">
              {collectionPct}%
            </p>
            <p className="text-[10.5px] text-slate-500 font-semibold mt-1 truncate">
              Bills Jama
            </p>
          </div>
          <div className="py-2.5 px-2 min-w-0">
            <p className="font-display text-sm sm:text-base font-extrabold text-slate-900 tabular-nums leading-none">
              {healthyItemsCount}/{data.inventory.length}
            </p>
            <p className="text-[10.5px] text-slate-500 font-semibold mt-1 truncate">
              Stock Thik
            </p>
          </div>
          <div className="py-2.5 px-2 min-w-0">
            <p className="font-display text-sm sm:text-base font-extrabold text-indigo-700 tabular-nums leading-none">
              {staffTotal > 0 ? `${staffPresentCount}/${staffTotal}` : totalBillsCount}
            </p>
            <p className="text-[10.5px] text-slate-500 font-semibold mt-1 truncate">
              {staffTotal > 0 ? "Staff Hajri" : "Total Bills"}
            </p>
          </div>
        </div>

        {/* 2 Crisp Single-Line Primary Buttons */}
        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => setModalOpen(isProductAccount ? "pos_bill" : "sale")}
            className="min-h-[46px] sm:px-5 px-3 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(5,150,105,0.22)] active:scale-[0.98] transition"
          >
            <Plus className="w-4 h-4 stroke-[2.5] shrink-0" />
            <span className="truncate">New Bill (Bikri)</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("purchase")}
            className="min-h-[46px] sm:px-5 px-3 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-[0.98] transition"
          >
            <ShoppingCart className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">Buy Stock (Kharid)</span>
          </button>
          <a
            href={waDailySummaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[46px] rounded-2xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 ml-auto transition"
          >
            <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Share on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* 2. EDITORIAL FINTECH KPI CARDS (ENGLISH + HINGLISH) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        {/* Card 1: Total Sales */}
        <div
          onClick={() => {
            setSalesTab("all");
            setActiveView("sales");
          }}
          className="group min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.07)] hover:border-emerald-300/80 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] sm:text-xs font-semibold text-slate-500 truncate">
              Total Sales (Bikri)
            </span>
            <span className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200/70 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight tabular-nums truncate">
            ₹{totalKamaiInr.toLocaleString("en-IN")}
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{ width: `${Math.max(4, Math.min(100, collectionPct))}%` }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
            />
          </div>
          <p className="text-[11px] font-semibold text-emerald-700 truncate">
            {totalBillsCount} Bills • {collectionPct}% Jama
          </p>
        </div>

        {/* Card 2: Customer Pending Money */}
        <div
          onClick={() => {
            setSalesTab("customers");
            setActiveView("sales");
          }}
          className="group min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.07)] hover:border-amber-300/80 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] sm:text-xs font-semibold text-slate-500 truncate">
              Lena Hai (Udhar)
            </span>
            <span className="w-7 h-7 rounded-xl bg-amber-50 text-amber-600 ring-1 ring-inset ring-amber-200/70 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-xl sm:text-2xl font-extrabold text-amber-700 tracking-tight tabular-nums truncate">
            ₹{totalReceivableInr.toLocaleString("en-IN")}
          </p>
          <div className="w-full h-1.5 rounded-full bg-amber-100/80 overflow-hidden">
            <div
              style={{
                width: `${
                  totalReceivableInr + totalCreditorsPayablesInr > 0
                    ? Math.max(8, Math.round((totalReceivableInr / (totalReceivableInr + totalCreditorsPayablesInr)) * 100))
                    : 0
                }%`,
              }}
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
            />
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500 truncate tabular-nums">
              Dena: ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
            </span>
            {totalReceivableInr > 0 && onOpenReceiveCustomerPayment && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenReceiveCustomerPayment();
                }}
                className="shrink-0 px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-emerald-700 text-[10px] font-extrabold transition"
              >
                + Jama
              </button>
            )}
          </div>
        </div>

        {/* Card 3: Stock Value */}
        <div
          onClick={() => setActiveView("inventory")}
          className="group min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.07)] hover:border-sky-300/80 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] sm:text-xs font-semibold text-slate-500 truncate">
              {isProductAccount ? "Stock (Maal)" : "Site Stock"}
            </span>
            <span className="w-7 h-7 rounded-xl bg-sky-50 text-sky-600 ring-1 ring-inset ring-sky-200/70 flex items-center justify-center shrink-0">
              <Package className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight tabular-nums truncate">
            ₹{totalInventoryValuationInr.toLocaleString("en-IN")}
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
            {data.inventory.length > 0 && (
              <>
                <div
                  style={{ width: `${Math.round((healthyItemsCount / data.inventory.length) * 100)}%` }}
                  className="h-full bg-sky-500 transition-all duration-500"
                />
                <div
                  style={{ width: `${Math.round((lowItems.length / data.inventory.length) * 100)}%` }}
                  className="h-full bg-amber-400 transition-all duration-500"
                />
              </>
            )}
          </div>
          <p className={`text-[11px] font-semibold truncate ${lowItems.length > 0 ? "text-amber-700" : "text-slate-500"}`}>
            {data.inventory.length} Items • {lowItems.length > 0 ? `${lowItems.length} Kam` : outItems.length > 0 ? `${outItems.length} Khatam` : "Sab Thik ✓"}
          </p>
        </div>

        {/* Card 4: Net Profit */}
        <div
          onClick={() => setActiveView("reports")}
          className="group min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.07)] hover:border-indigo-300/80 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer transition-all space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] sm:text-xs font-semibold text-slate-500 truncate">
              Profit (Bachat)
            </span>
            <span className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-200/70 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="flex items-baseline gap-1.5 min-w-0">
            <p
              className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums truncate ${
                netSurplusInr >= 0 ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              ₹{netSurplusInr.toLocaleString("en-IN")}
            </p>
            {totalKamaiInr > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 tabular-nums ${
                  netSurplusInr >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                }`}
              >
                {profitMarginPct}%
              </span>
            )}
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              style={{ width: `${Math.max(4, Math.min(100, Math.abs(profitMarginPct)))}%` }}
              className={`h-full rounded-full transition-all duration-500 ${
                netSurplusInr >= 0 ? "bg-indigo-500" : "bg-rose-500"
              }`}
            />
          </div>
          <p className="text-[11px] font-semibold text-indigo-700 flex items-center justify-between gap-1">
            <span className="truncate">GST &amp; Hisab</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 group-hover:translate-x-0.5 transition" />
          </p>
        </div>
      </div>

      {/* 3. PRECISION 1-TAP SHORTCUT LAUNCHPAD */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight">
            Quick Menu (Jaldi Kaam)
          </h2>
          <a
            href={waDailySummaryHref}
            target="_blank"
            rel="noopener noreferrer"
            className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Share on WhatsApp</span>
          </a>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {actionTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              onClick={tile.onClick}
              className="group min-w-0 p-3 rounded-2xl border border-slate-200/75 bg-slate-50/40 hover:bg-white hover:border-slate-300 hover:shadow-[0_6px_20px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 flex flex-col items-center text-center gap-2 active:scale-95 transition-all"
            >
              <div className={`w-11 h-11 rounded-2xl ${tile.tileBg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}>
                {tile.icon}
              </div>
              <div className="min-w-0 w-full">
                <p className="text-xs font-bold text-slate-900 truncate">{tile.title}</p>
                <p className="text-[10px] font-medium text-slate-500 truncate mt-0.5">{tile.sub}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 4. SLEEK SEGMENTED QUICK MONEY ENTRY */}
      <form
        onSubmit={handleQuickEntrySubmit}
        className="min-w-0 w-full overflow-hidden bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-6 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950">
              Quick Money Entry (Jaldi Paisa Likho)
            </h2>
            <p className="text-[11px] text-slate-500">
              Paisa Jama, Udhar, ya Kharch — 2 tap mein save karein
            </p>
          </div>
          {staffTotal > 0 && (
            <button
              type="button"
              onClick={() => setActiveView("staff")}
              className="self-start sm:self-auto px-3 py-1.5 rounded-full bg-violet-50 border border-violet-200/80 text-violet-800 text-[11px] font-bold hover:bg-violet-100 transition"
            >
              Staff Hajri: {staffPresentCount}/{staffTotal}
            </button>
          )}
        </div>

        {/* Sleek Segmented Track */}
        <div className="grid grid-cols-3 p-1.5 rounded-2xl bg-slate-100/90 border border-slate-200/70 gap-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              if (!isMoneyIn) setQuickType("upi");
            }}
            className={`py-2.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              isMoneyIn
                ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200/70"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">Jama (Got)</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickType("udhar")}
            className={`py-2.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              quickType === "udhar"
                ? "bg-white text-amber-700 shadow-sm ring-1 ring-amber-200/70"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
            <span className="truncate">Udhar (Credit)</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickType("expense")}
            className={`py-2.5 px-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
              quickType === "expense"
                ? "bg-white text-rose-700 shadow-sm ring-1 ring-rose-200/70"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span className="truncate">Kharch (Spend)</span>
          </button>
        </div>

        {isMoneyIn && (
          <div className="inline-grid grid-cols-2 p-1 rounded-xl bg-slate-100/80 border border-slate-200/60 gap-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setQuickType("upi")}
              className={`px-3.5 py-1.5 rounded-lg transition ${
                quickType === "upi"
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              UPI / Online
            </button>
            <button
              type="button"
              onClick={() => setQuickType("cash")}
              className={`px-3.5 py-1.5 rounded-lg transition ${
                quickType === "cash"
                  ? "bg-slate-950 text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Cash (Nakad)
            </button>
          </div>
        )}

        <div className="grid sm:grid-cols-12 gap-2.5">
          <div className="sm:col-span-5 flex items-center gap-2">
            <button
              type="button"
              onClick={handleMicForQuickEntry}
              title="Speak name & amount"
              className={`p-3 rounded-2xl border shrink-0 transition active:scale-95 ${
                isListeningVoice
                  ? "bg-rose-600 text-white border-rose-600 animate-pulse"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Mic className="w-5 h-5" />
            </button>
            <input
              type="text"
              value={quickParty}
              onChange={(e) => setQuickParty(e.target.value)}
              placeholder={
                quickType === "udhar"
                  ? "Customer / Party naam..."
                  : quickType === "expense"
                    ? "Kharch wajah (Rent, Auto, Chai)..."
                    : "Customer naam (optional)..."
              }
              className="w-full px-3.5 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-400 transition"
            />
          </div>

          <div className="sm:col-span-4 relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-extrabold text-base">₹</span>
            <input
              ref={quickAmountRef}
              type="number"
              min="1"
              value={quickAmount}
              onChange={(e) => setQuickAmount(e.target.value)}
              placeholder="0"
              className="w-full pl-9 pr-3.5 py-3 rounded-2xl border border-slate-200 bg-slate-50/70 text-lg font-extrabold text-slate-950 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-500 tabular-nums transition"
            />
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              className={`w-full min-h-[48px] px-4 rounded-2xl text-white font-bold text-sm shadow-sm active:scale-95 transition ${
                quickType === "udhar"
                  ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/20"
                  : quickType === "expense"
                    ? "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20"
                    : "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20"
              }`}
            >
              ✓ Save Entry
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[100, 500, 1000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setQuickAmount(String((Number(quickAmount) || 0) + amt))}
                className="px-3 py-1 rounded-full bg-slate-100/80 hover:bg-emerald-50 border border-slate-200/80 text-slate-800 font-bold transition tabular-nums"
              >
                +₹{amt.toLocaleString("en-IN")}
              </button>
            ))}
            {quickAmount && (
              <button
                type="button"
                onClick={() => setQuickAmount("")}
                className="px-2.5 py-1 rounded-full text-rose-600 hover:bg-rose-50 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {quickType === "expense" ? (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {["Rent", "Transport", "Electricity", "Tea & Snacks", "Other"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setQuickParty(tag);
                    quickAmountRef.current?.focus();
                  }}
                  className={`px-2.5 py-1 rounded-full border font-semibold transition ${
                    quickParty === tag
                      ? "bg-rose-600 text-white border-rose-600"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          ) : (
            quickPartySuggestions.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {quickPartySuggestions.slice(0, 4).map((pName) => (
                  <button
                    key={pName}
                    type="button"
                    onClick={() => {
                      setQuickParty(pName);
                      quickAmountRef.current?.focus();
                    }}
                    className={`px-2.5 py-1 rounded-full border font-semibold transition truncate max-w-[140px] ${
                      quickParty === pName
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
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
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-slate-100 text-xs">
            <span className="text-slate-400 font-semibold">Recent:</span>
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 font-medium"
              >
                <span className="max-w-[110px] truncate">{entry.party}</span>
                <b className="text-slate-950 tabular-nums">₹{entry.total.toLocaleString("en-IN")}</b>
                {entry.due > 0 && (
                  <span className="text-[10px] font-bold text-amber-700">
                    Due ₹{entry.due.toLocaleString("en-IN")}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </form>

      {/* 5. IMPORTANT ALERTS ONLY WHEN PRESENT */}
      {(lowItems.length > 0 || pendingQueue.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 min-w-0">
          {lowItems.length > 0 && (
            <div className="min-w-0 w-full overflow-hidden bg-white rounded-3xl border border-amber-200/90 p-4 sm:p-5 shadow-[0_2px_12px_rgba(245,158,11,0.06)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4 h-4" />
                  </span>
                  <span>Low Stock to Buy ({lowItems.length}) · Kam Maal</span>
                </h3>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `📦 *Order List (${data.businessProfile?.companyName || "Shop"})*\n` +
                        lowItems.map((i) => `• ${i.name}: only ${i.currentStock} ${i.unit} left`).join("\n")
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 whitespace-nowrap shadow-2xs"
                  >
                    WhatsApp List
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveView("inventory")}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 whitespace-nowrap"
                  >
                    Open →
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {lowItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setActiveView("inventory")}
                    className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 hover:bg-white flex items-center justify-between gap-2 cursor-pointer transition"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-950 truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.warehouseName || item.siteName}</p>
                    </div>
                    <span
                      className={`text-xs font-extrabold px-2.5 py-1 rounded-xl shrink-0 tabular-nums ${
                        item.currentStock <= 0 ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.currentStock} {item.unit}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pendingQueue.length > 0 && (
            <div className="min-w-0 w-full overflow-hidden bg-white rounded-3xl border border-blue-200/90 p-4 sm:p-5 shadow-[0_2px_12px_rgba(37,99,235,0.06)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-slate-950 flex items-center gap-2">
                  <span className="w-7 h-7 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <ShieldAlert className="w-4 h-4" />
                  </span>
                  <span>Staff Entries to Approve ({pendingQueue.length})</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveView("approvals")}
                  className="text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 whitespace-nowrap"
                >
                  Review All →
                </button>
              </div>
              <div className="space-y-2">
                {pendingQueue.slice(0, 3).map((q) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-950 break-words">{q.summary}</p>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">{q.submitterName}</p>
                    </div>
                    {userRole === "owner" && (
                      <div className="flex items-center justify-end gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleApprovalAction(q.id, "approve")}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 active:scale-95 transition"
                        >
                          ✓ Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApprovalAction(q.id, "reject")}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 text-rose-600 text-xs font-bold hover:bg-rose-50 active:scale-95 transition"
                        >
                          ✕
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. RECENT BILLS & CREDIT */}
      <div className="min-w-0 w-full bg-white rounded-3xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-950 flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-600" />
              <span>Recent Bills &amp; Credit</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                {allBillsHistory.length}
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { key: "all", label: "All" },
                { key: "partial", label: "Half Paid" },
                { key: "udhar", label: "Unpaid" },
                { key: "paid", label: "Paid" },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setRecentBillFilter(f.key)}
                className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  recentBillFilter === f.key
                    ? f.key === "partial"
                      ? "bg-amber-500 text-white border-amber-500"
                      : f.key === "udhar"
                        ? "bg-rose-600 text-white border-rose-600"
                        : f.key === "paid"
                          ? "bg-emerald-600 text-white border-emerald-600"
                          : "bg-slate-950 text-white border-slate-950"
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
                ? "No bills created yet. Tap 'New Bill' above to create your first bill."
                : `No ${recentBillFilter === "udhar" ? "unpaid" : recentBillFilter === "partial" ? "half-paid" : recentBillFilter} bills right now.`}
            </p>
            {allBillsHistory.length === 0 && (
              <button
                type="button"
                onClick={() => setModalOpen(isProductAccount ? "pos_bill" : "sale")}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Bill</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredRecentBills.map((b) => (
              <div
                key={b.key}
                className="p-3.5 sm:px-5 sm:py-4 hover:bg-slate-50/70 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span className="font-mono font-bold text-slate-700">{b.billNo}</span>
                    {b.date && <span className="text-slate-400 font-semibold">• {b.date}</span>}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getBillStatusBadgeClasses(b.status)}`}
                    >
                      {b.status === "paid" ? "Paid" : b.status === "partial" ? "Half Paid" : "Unpaid"}
                    </span>
                  </div>
                  <p className="font-bold text-sm text-slate-950 truncate mt-1">{b.party}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{b.summary}</p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="sm:text-right">
                    <div className="text-base font-extrabold text-slate-950 tabular-nums">
                      ₹{b.total.toLocaleString("en-IN")}
                    </div>
                    {b.due > 0 && (
                      <div className="text-[11px] font-bold text-rose-700 tabular-nums">
                        Due ₹{b.due.toLocaleString("en-IN")}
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
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 active:scale-95 transition inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Paid</span>
                      </button>
                    )}
                    {onOpenEditBill && (
                      <button
                        type="button"
                        title="Edit / Part Payment"
                        onClick={() => onOpenEditBill({ kind: b.kind, id: b.id })}
                        className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      title="Print / WhatsApp Slip"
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
                      className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 sm:px-5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-500 font-medium">
            {allBillsHistory.length} total bills
          </span>
          <button
            type="button"
            onClick={() => {
              setSalesTab("all");
              setActiveView("sales");
            }}
            className="font-bold text-slate-900 hover:text-emerald-700 inline-flex items-center gap-1"
          >
            <span>View All Bills</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 7. OPTIONAL COLLAPSIBLE GRAPHS */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
        <button
          type="button"
          onClick={() => setShowCharts((v) => !v)}
          className="w-full flex items-center justify-between gap-2 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-950 truncate">
                Sales &amp; Stock Graphs (Aasan Charts)
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                Yahan tap karke chart dekhein ya chhupayein
              </p>
            </div>
          </div>
          <span className="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0">
            {showCharts ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
        </button>

        {showCharts && (
          <div className="space-y-4 pt-3 border-t border-slate-100">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs font-bold">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "money", label: "Money & Due" },
                  { key: "stock", label: "Stock" },
                ] as const
              ).map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setChartLens(t.key)}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    chartLens === t.key ? "bg-slate-900 text-white" : "text-slate-600"
                  }`}
                >
                  {t.label}
                </button>
              ))}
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
        )}
      </div>

      {/* 8. SHOPS / GODOWNS OR SITES */}
      <div className="min-w-0 w-full overflow-hidden bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-950">
            {isProductAccount
              ? `Shops & Godowns (${branches.length + warehouses.length})`
              : `Your Sites (${data.sites.length})`}
          </h3>
          <button
            type="button"
            onClick={() => (isProductAccount ? onOpenCreateShop() : setModalOpen("site"))}
            className="text-xs font-bold text-blue-700 hover:underline inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isProductAccount ? "Add Shop" : "Add Site"}</span>
          </button>
        </div>

        {isProductAccount ? (
          branches.length === 0 ? (
            <div className="py-5 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500">
              No extra shops or workshops added yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {branches.slice(0, 4).map((shp) => {
                const meta = getBranchMeta(shp.branchType);
                return (
                  <div
                    key={shp.id}
                    onClick={() => setActiveView("shops")}
                    className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:shadow-xs cursor-pointer transition flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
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
          <div className="py-5 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-xs text-slate-500">
            No project sites added yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.sites.slice(0, 4).map((site) => (
              <div
                key={site.id}
                onClick={() => setActiveView("sites")}
                className="p-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:shadow-xs cursor-pointer transition flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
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
  );
});
SmallBusinessOverview.displayName = "SmallBusinessOverview";
