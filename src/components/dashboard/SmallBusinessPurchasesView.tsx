"use client";

import React, { memo, useDeferredValue, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileText,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  Volume2,
  Wallet,
} from "lucide-react";
import { formatLedgerDate, type MockState, type UserRole } from "@/lib/data/mock-db";
import {
  getEffectivePurchaseLines,
  getPurchaseCategoryStats,
  speakSimpleSummary,
} from "@/lib/dashboard/purchase-stock-helpers";
import type { DashboardModalKey, DashboardViewKey } from "@/components/dashboard/DashboardModals";

export interface SmallBusinessPurchasesViewProps {
  data: MockState;
  branchScopedPurchases: MockState["purchases"];
  isSimpleMode: boolean;
  isProductBased: boolean;
  userRole: UserRole;
  totalPurchasesInr: number;
  totalCreditorsPayablesInr: number;
  exportPurchasesCSV: () => void;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  setSelectedPoForPayId: React.Dispatch<React.SetStateAction<number | null>>;
  setSelectedPoForBill: React.Dispatch<React.SetStateAction<MockState["purchases"][0] | null>>;
  setGrnForm: React.Dispatch<
    React.SetStateAction<{
      poNumber: string;
      vendorName: string;
      destination: string;
      itemName: string;
      quantity: string;
      unit: string;
      invoiceNo: string;
      qcStatus: "passed" | "rejected" | "conditional";
    }>
  >;
  handleUpdatePurchaseDelivery: (poId: number, nextStatus: "ordered" | "in_transit" | "delivered") => void;
  handleMarkPurchasePaid: (poId: number) => void;
  handleDeletePurchase: (poId: number, poNumber: string) => void;
  onOpenNewPurchase: () => void;
}

export const SmallBusinessPurchasesView: React.FC<SmallBusinessPurchasesViewProps> = memo(({
  data,
  branchScopedPurchases,
  isSimpleMode,
  isProductBased,
  userRole,
  totalPurchasesInr,
  totalCreditorsPayablesInr,
  exportPurchasesCSV,
  setModalOpen,
  setActiveView,
  setSelectedPoForPayId,
  setSelectedPoForBill,
  setGrnForm,
  handleUpdatePurchaseDelivery,
  handleMarkPurchasePaid,
  handleDeletePurchase,
  onOpenNewPurchase,
}) => {
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "received" | "pending_stock" | "unpaid">("all");
  const [sortBy, setSortBy] = useState<"newest_date" | "unpaid_first" | "highest">("newest_date");

  const categoryStats = useMemo(
    () => getPurchaseCategoryStats(branchScopedPurchases, data.inventory),
    [branchScopedPurchases, data.inventory]
  );

  const pendingStockUnits = useMemo(() => {
    let total = 0;
    for (const po of branchScopedPurchases) {
      if (po.deliveryStatus === "delivered" || po.restocked) continue;
      const lines = getEffectivePurchaseLines(po, data.inventory);
      total += lines.reduce((a, b) => a + b.quantity, 0);
    }
    return total;
  }, [branchScopedPurchases, data.inventory]);

  const pendingStockPos = useMemo(
    () => branchScopedPurchases.filter((p) => p.deliveryStatus !== "delivered").length,
    [branchScopedPurchases]
  );

  const filteredPurchases = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const list = branchScopedPurchases.filter((po) => {
      if (statusFilter === "received" && po.deliveryStatus !== "delivered") return false;
      if (statusFilter === "pending_stock" && po.deliveryStatus === "delivered") return false;
      if (statusFilter === "unpaid" && po.paymentStatus === "paid") return false;

      if (catFilter !== "all") {
        const lines = getEffectivePurchaseLines(po, data.inventory);
        const matchesLine = lines.some((l) => (l.category || "General Store") === catFilter);
        const matchesHeader = (po.category || "") === catFilter;
        if (!matchesLine && !matchesHeader) return false;
      }

      if (!q) return true;
      return (
        po.poNumber.toLowerCase().includes(q) ||
        po.vendorName.toLowerCase().includes(q) ||
        po.itemsSummary.toLowerCase().includes(q) ||
        (po.category || "").toLowerCase().includes(q) ||
        (po.purchaseDate || "").toLowerCase().includes(q) ||
        po.siteName.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "unpaid_first") {
        const dueA = a.paymentStatus === "paid" ? 0 : Math.max(0, a.totalAmount - (a.paidAmount || 0));
        const dueB = b.paymentStatus === "paid" ? 0 : Math.max(0, b.totalAmount - (b.paidAmount || 0));
        if ((dueA > 0) !== (dueB > 0)) return dueA > 0 ? -1 : 1;
        if (dueA !== dueB) return dueB - dueA;
      }
      if (sortBy === "highest") return b.totalAmount - a.totalAmount;
      return (b.purchaseDate || "").localeCompare(a.purchaseDate || "") || b.id - a.id;
    });
  }, [branchScopedPurchases, data.inventory, deferredSearch, catFilter, statusFilter, sortBy]);

  return (
    <div className="space-y-4 sm:space-y-5 w-full max-w-7xl mx-auto min-w-0">
      <div className="space-y-3 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
              {isSimpleMode ? "Maal Kharid (Purchases)" : "Purchases & Vendor Purchase Orders"}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isSimpleMode
                ? "Maal kharido, alag rate wale lot alag rakho, aur stock apne aap update karo."
                : "Buy items by category — delivered purchases automatically update Stock Management & activity logs."}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={onOpenNewPurchase}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold shadow-xs hover:bg-emerald-700 active:scale-95 transition"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">{isSimpleMode ? "Maal Kharid" : "New Purchase"}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView("inventory")}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold shadow-xs hover:bg-slate-50 active:scale-95 transition"
            >
              <Package className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{isSimpleMode ? "Stock Dekho" : "Open Stock"}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Quick Utilities Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              const baki = Math.max(0, totalCreditorsPayablesInr);
              speakSimpleSummary(
                `Kul maal kharid ${totalPurchasesInr} rupaye. Dena hai ${baki} rupaye. ${pendingStockPos} order abhi aane wale hain.`
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 whitespace-nowrap shrink-0 transition"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Suno</span>
          </button>
          {totalCreditorsPayablesInr > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelectedPoForPayId(null);
                setModalOpen("supplier_payment");
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 whitespace-nowrap shrink-0 transition"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isSimpleMode ? "Pay Supplier" : "Part Payment"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("stock_return")}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
            <span>{isSimpleMode ? "Return (Wapsi)" : "Supplier Return"}</span>
          </button>
          <button
            type="button"
            onClick={exportPurchasesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 whitespace-nowrap shrink-0 transition"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Simple Visual Workflow Guide (Clickable Shortcuts) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-bold">
        <button
          type="button"
          onClick={onOpenNewPurchase}
          className="p-2.5 rounded-xl bg-emerald-600 text-white text-left hover:bg-emerald-700 transition"
        >
          <div>1. Maal Kharid</div>
          <div className="text-[10px] opacity-85 font-normal">Naya maal likho</div>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("inventory")}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-left hover:border-emerald-300 transition"
        >
          <div>2. Stock &amp; Rate Lot</div>
          <div className="text-[10px] text-slate-500 font-normal">Alag rate alag dikhega</div>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("sales")}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-left hover:border-blue-300 transition"
        >
          <div>3. Bill Banao (Becho)</div>
          <div className="text-[10px] text-slate-500 font-normal">Stock apne aap ghatta</div>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("reports")}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-left hover:border-indigo-300 transition"
        >
          <div>4. Hisab / Munafa</div>
          <div className="text-[10px] text-slate-500 font-normal">Kitna kamaya dekho</div>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-semibold text-slate-500">Total Purchases</span>
          <p className="text-base sm:text-xl font-extrabold text-slate-950 mt-0.5 tabular-nums truncate">
            ₹{totalPurchasesInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[10px] text-slate-500 mt-0.5">{branchScopedPurchases.length} orders</p>
        </div>
        <div className="bg-emerald-50/70 p-3.5 sm:p-4 rounded-2xl border border-emerald-200 shadow-xs">
          <span className="text-[11px] font-semibold text-emerald-800">Paid to Suppliers</span>
          <p className="text-base sm:text-xl font-extrabold text-emerald-700 mt-0.5 tabular-nums truncate">
            ₹{Math.max(0, totalPurchasesInr - totalCreditorsPayablesInr).toLocaleString("en-IN")}
          </p>
        </div>
        <div
          onClick={() => setStatusFilter(statusFilter === "unpaid" ? "all" : "unpaid")}
          className="bg-rose-50/70 p-3.5 sm:p-4 rounded-2xl border border-rose-200 shadow-xs cursor-pointer hover:border-rose-300 transition"
        >
          <span className="text-[11px] font-semibold text-rose-900">
            {isSimpleMode ? "Pending Pay (Dena Hai)" : "Pending Payable"}
          </span>
          <p className="text-base sm:text-xl font-extrabold text-rose-700 mt-0.5 tabular-nums truncate">
            ₹{totalCreditorsPayablesInr.toLocaleString("en-IN")}
          </p>
        </div>
        <div
          onClick={() => setStatusFilter(statusFilter === "pending_stock" ? "all" : "pending_stock")}
          className="bg-amber-50/70 p-3.5 sm:p-4 rounded-2xl border border-amber-200 shadow-xs cursor-pointer hover:border-amber-300 transition"
        >
          <span className="text-[11px] font-semibold text-amber-900">Pending Stock (On Order)</span>
          <p className="text-base sm:text-xl font-extrabold text-amber-800 mt-0.5 tabular-nums truncate">
            {pendingStockPos} PO{pendingStockPos === 1 ? "" : "s"}
          </p>
          <p className="text-[10px] text-amber-800/80 mt-0.5">
            {pendingStockUnits > 0 ? `+${pendingStockUnits} units awaiting delivery` : "All stock synced ✓"}
          </p>
        </div>
      </div>

      {/* Category Spend Pills */}
      {categoryStats.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2.5 min-w-0 w-full overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider">
              Filter by Stock Category
            </span>
            {catFilter !== "all" && (
              <button
                type="button"
                onClick={() => setCatFilter("all")}
                className="text-[11px] font-bold text-indigo-600 hover:underline"
              >
                Show All Categories
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setCatFilter("all")}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition ${
                catFilter === "all"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All ({branchScopedPurchases.length})
            </button>
            {categoryStats.map((cs) => (
              <button
                key={cs.category}
                type="button"
                onClick={() => setCatFilter(catFilter === cs.category ? "all" : cs.category)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition flex items-center gap-1.5 ${
                  catFilter === cs.category
                    ? "bg-emerald-700 text-white border-emerald-700"
                    : "bg-white text-slate-800 border-slate-200 hover:bg-emerald-50"
                }`}
              >
                <span>{cs.category}</span>
                <span className={catFilter === cs.category ? "opacity-85" : "text-slate-500"}>
                  ₹{cs.spend.toLocaleString("en-IN")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search + Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0 w-full">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search PO #, supplier, item, or category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold min-w-0">
          {(
            [
              { key: "all", label: "All" },
              { key: "received", label: "In Stock ✓" },
              { key: "pending_stock", label: "On Order" },
              { key: "unpaid", label: "Unpaid" },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`px-2.5 py-1.5 rounded-lg border transition ${
                statusFilter === f.key
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {f.label}
            </button>
          ))}
          <select
            aria-label="Sort purchases"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "newest_date" | "unpaid_first" | "highest")}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-bold min-w-0 max-w-full flex-1 sm:flex-initial"
          >
            <option value="newest_date">Newest Date First</option>
            <option value="unpaid_first">Unpaid First</option>
            <option value="highest">Highest Amount</option>
          </select>
        </div>
      </div>

      {/* Purchase List */}
      {filteredPurchases.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center space-y-3">
          <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-900 text-base">
            {branchScopedPurchases.length === 0 ? "No Purchases Recorded Yet" : "No purchases match your filters"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Click <b>Buy Stock</b> to purchase one or multiple items by category — Stock Management stays synced automatically.
          </p>
          <button
            type="button"
            onClick={onOpenNewPurchase}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            + Buy Stock Now
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3 min-w-0">
            {filteredPurchases.map((po) => {
              const lines = getEffectivePurchaseLines(po, data.inventory);
              const matchedGrn = (data.goodsReceiptNotes || []).find(
                (g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase()
              );
              return (
                <div key={po.id} className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-3 min-w-0 w-full overflow-hidden">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono font-bold text-slate-900 text-xs">{po.poNumber}</span>
                        {po.purchaseDate && (
                          <span className="text-[10px] text-slate-600 font-semibold">
                            • {formatLedgerDate(po.purchaseDate)}
                          </span>
                        )}
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {po.category || lines[0]?.category || "General Store"}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-950 text-sm mt-1 truncate">{po.vendorName}</h4>
                      <p className="text-[11px] text-slate-500 truncate">{po.siteName}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-base font-extrabold text-slate-950 tabular-nums">
                        ₹{po.totalAmount.toLocaleString("en-IN")}
                      </p>
                      {po.paymentStatus === "paid" ? (
                        <span className="text-[10px] font-bold text-emerald-700">Paid ✓</span>
                      ) : (
                        <span className="text-[10px] font-bold text-amber-700">
                          Due ₹{Math.max(0, po.totalAmount - (po.paidAmount || 0)).toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stock Connection Status Pill */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                    {po.restocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        Added to Stock ({lines.length || 1})
                      </span>
                    ) : po.deliveryStatus === "delivered" ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        Delivered (Unlinked)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        <Clock className="w-3 h-3" />
                        {po.deliveryStatus === "in_transit" ? "In Transit — Not in Stock Yet" : "Ordered — Not in Stock Yet"}
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-700 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 break-words">
                    {po.itemsSummary}
                  </p>

                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    {po.deliveryStatus !== "delivered" && (
                      <button
                        type="button"
                        onClick={() => handleUpdatePurchaseDelivery(po.id, "delivered")}
                        className="px-2.5 py-2 rounded-xl bg-emerald-600 text-white"
                      >
                        Receive &amp; Add to Stock
                      </button>
                    )}
                    {!isSimpleMode && !matchedGrn && (
                      <button
                        type="button"
                        onClick={() => {
                          setGrnForm((prev) => ({
                            ...prev,
                            poNumber: po.poNumber,
                            vendorName: po.vendorName,
                            destination: po.siteName,
                            itemName: po.itemsSummary,
                            qcStatus: "passed",
                          }));
                          setModalOpen("grn");
                        }}
                        className="px-2.5 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200"
                      >
                        + Log GRN
                      </button>
                    )}
                    {po.paymentStatus !== "paid" && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPoForPayId(po.id);
                            setModalOpen("supplier_payment");
                          }}
                          className="px-2.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200"
                        >
                          Part Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMarkPurchasePaid(po.id)}
                          className="px-2.5 py-2 rounded-xl bg-emerald-600 text-white"
                        >
                          Mark Paid
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedPoForBill(po)}
                      className="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 inline-flex items-center gap-1 ml-auto"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Slip</span>
                    </button>
                    {userRole === "owner" && (
                      <button
                        type="button"
                        onClick={() => handleDeletePurchase(po.id, po.poNumber)}
                        className="p-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3.5">PO # / Date</th>
                  <th className="px-4 py-3.5">Supplier / Category</th>
                  <th className="px-4 py-3.5">Items Purchased</th>
                  <th className="px-4 py-3.5">{isProductBased ? "Shop / Godown" : "Site"}</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Stock Sync</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredPurchases.map((po) => {
                  const lines = getEffectivePurchaseLines(po, data.inventory);
                  const matchedGrn = (data.goodsReceiptNotes || []).find(
                    (g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase()
                  );
                  return (
                    <tr key={po.id} className="hover:bg-slate-50/70 transition">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono font-bold text-slate-900">{po.poNumber}</div>
                        {po.purchaseDate && (
                          <div className="text-[10px] font-semibold text-slate-500">
                            {formatLedgerDate(po.purchaseDate)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-950">{po.vendorName}</div>
                        <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          {po.category || lines[0]?.category || "General Store"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[260px]">
                        <div className="text-slate-700 truncate">{po.itemsSummary}</div>
                        {lines.length > 1 && (
                          <span className="text-[10px] font-bold text-emerald-700">
                            {lines.length} items stock se jude
                          </span>
                        )}
                        {lines.some((l) => l.rateAction === "separate_batch") && (
                          <span className="ml-1.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            Alag Rate Lot
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{po.siteName}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-extrabold text-slate-950 tabular-nums">
                          ₹{po.totalAmount.toLocaleString("en-IN")}
                        </div>
                        {po.paymentStatus !== "paid" ? (
                          <div className="text-[10px] font-semibold text-amber-700 mt-0.5">
                            Paid ₹{(po.paidAmount || 0).toLocaleString("en-IN")} • Due ₹
                            {Math.max(0, po.totalAmount - (po.paidAmount || 0)).toLocaleString("en-IN")}
                            {po.lastPaymentDate && (
                              <span className="block text-[9.5px] text-slate-500">
                                Last Paid: {formatLedgerDate(po.lastPaymentDate)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="text-[10px] font-bold text-emerald-700">
                            Paid ✓
                            {po.lastPaymentDate && (
                              <span className="block text-[9.5px] font-normal text-slate-500">
                                {formatLedgerDate(po.lastPaymentDate)}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {po.restocked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            In Stock ✓
                          </span>
                        ) : po.deliveryStatus === "delivered" ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            Delivered
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            {po.deliveryStatus === "in_transit" ? "In Transit" : "On Order"}
                          </span>
                        )}
                        {!isSimpleMode && matchedGrn && (
                          <div className="mt-1">
                            <span className="text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              QC {matchedGrn.qcStatus} ({matchedGrn.grnNo})
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {po.deliveryStatus !== "delivered" && (
                            <button
                              type="button"
                              onClick={() => handleUpdatePurchaseDelivery(po.id, "delivered")}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition"
                            >
                              {isSimpleMode ? "Aa Gaya → Stock Jodo" : "Receive Stock"}
                            </button>
                          )}
                          {!isSimpleMode && !matchedGrn && (
                            <button
                              type="button"
                              onClick={() => {
                                setGrnForm((prev) => ({
                                  ...prev,
                                  poNumber: po.poNumber,
                                  vendorName: po.vendorName,
                                  destination: po.siteName,
                                  itemName: po.itemsSummary,
                                  qcStatus: "passed",
                                }));
                                setModalOpen("grn");
                              }}
                              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold hover:bg-indigo-100"
                            >
                              <ClipboardCheck className="w-3 h-3" />
                              <span>GRN</span>
                            </button>
                          )}
                          {po.paymentStatus !== "paid" && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPoForPayId(po.id);
                                  setModalOpen("supplier_payment");
                                }}
                                className="px-2 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 font-semibold hover:bg-amber-100"
                              >
                                Part Pay
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMarkPurchasePaid(po.id)}
                                className="px-2 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                              >
                                Paid
                              </button>
                            </>
                          )}
                          <button
                            onClick={() => setSelectedPoForBill(po)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200"
                            title="View PO Slip"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
                          {userRole === "owner" && (
                            <button
                              type="button"
                              title="Delete PO"
                              onClick={() => handleDeletePurchase(po.id, po.poNumber)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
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

      {(data.stockReturns || []).filter((r) => r.returnType === "purchase_return").length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-600" />
            <span>
              {isSimpleMode ? "Returned to Suppliers (Maal Wapsi)" : "Supplier Purchase Returns Log"}
            </span>
          </h3>
          <div className="divide-y divide-slate-100 text-xs">
            {(data.stockReturns || [])
              .filter((r) => r.returnType === "purchase_return")
              .map((ret) => (
                <div key={ret.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-800">{ret.returnNumber}</span>
                    <span className="mx-2 text-slate-300">•</span>
                    <span className="font-bold text-slate-900">{ret.partyName}</span>
                    <span className="block text-[11px] text-slate-500">
                      {ret.itemName} ({ret.quantity} {ret.unit}) — {ret.reason}
                    </span>
                  </div>
                  <div className="text-right font-extrabold text-amber-800 tabular-nums">
                    ₹{ret.refundAmount.toLocaleString("en-IN")}
                    <span className="block text-[10px] text-slate-400 font-normal">
                      {formatLedgerDate(ret.date)}
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
});
