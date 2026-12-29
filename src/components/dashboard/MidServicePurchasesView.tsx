"use client";

import React, { memo, useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  Download,
  HardHat,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { formatLedgerDate, MockState, UserRole } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface MidServicePurchasesViewProps {
  data: MockState;
  scopedPurchases: MockState["purchases"];
  userRole: UserRole;
  activeSiteName: string | null;
  onClearSiteFilter: () => void;
  totalPurchasesInr: number;
  totalCreditorsPayablesInr: number;
  exportPurchasesCSV: () => void;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onPrefillNewPurchase: (opts: { vendorName?: string; vendorGstin?: string; siteId?: string }) => void;
  onOpenPaySupplier: (poId: number | null) => void;
  onPrefillGrnFromPo: (po: MockState["purchases"][0]) => void;
  handleUpdatePurchaseDelivery: (poId: number, status: "ordered" | "in_transit" | "delivered") => void;
  handleMarkPurchasePaid: (poId: number) => void;
  handleDeletePurchase: (poId: number, poNumber: string) => void;
  setSelectedPoForBill: React.Dispatch<React.SetStateAction<MockState["purchases"][0] | null>>;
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

export const MidServicePurchasesView: React.FC<MidServicePurchasesViewProps> = memo(({
  data,
  scopedPurchases,
  userRole,
  activeSiteName,
  onClearSiteFilter,
  totalPurchasesInr,
  totalCreditorsPayablesInr,
  exportPurchasesCSV,
  setModalOpen,
  onPrefillNewPurchase,
  onOpenPaySupplier,
  onPrefillGrnFromPo,
  handleUpdatePurchaseDelivery,
  handleMarkPurchasePaid,
  handleDeletePurchase,
  setSelectedPoForBill,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"orders" | "vendors" | "returns">("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [statusFilter, setStatusFilter] = useState<
    "all" | "unpaid" | "pending_delivery" | "awaiting_grn" | "settled"
  >("all");
  const [sortBy, setSortBy] = useState<"unpaid_first" | "delivery_first" | "highest" | "newest">("unpaid_first");
  const [showFlowGuide, setShowFlowGuide] = useState(true);
  const [inspectorPoId, setInspectorPoId] = useState<number | null>(null);

  const grns = data.goodsReceiptNotes || [];
  const purchaseReturns = (data.stockReturns || []).filter((r) => r.returnType === "purchase_return");

  const stats = useMemo(() => {
    let unpaidCount = 0;
    let pendingDeliveryCount = 0;
    let awaitingGrnCount = 0;
    for (const po of scopedPurchases) {
      if (po.paymentStatus !== "paid") unpaidCount += 1;
      if (po.deliveryStatus !== "delivered") pendingDeliveryCount += 1;
      const hasGrn = grns.some((g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase());
      if (!hasGrn) awaitingGrnCount += 1;
    }
    const paidTotal = Math.max(0, totalPurchasesInr - totalCreditorsPayablesInr);
    return {
      unpaidCount,
      pendingDeliveryCount,
      awaitingGrnCount,
      paidTotal,
    };
  }, [scopedPurchases, grns, totalPurchasesInr, totalCreditorsPayablesInr]);

  const filteredPos = useMemo(() => {
    const q = deferredSearchQuery.trim().toLowerCase();
    const list = scopedPurchases.filter((po) => {
      const hasGrn = grns.some((g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase());
      if (statusFilter === "unpaid" && po.paymentStatus === "paid") return false;
      if (statusFilter === "pending_delivery" && po.deliveryStatus === "delivered") return false;
      if (statusFilter === "awaiting_grn" && hasGrn) return false;
      if (statusFilter === "settled" && (po.paymentStatus !== "paid" || po.deliveryStatus !== "delivered")) {
        return false;
      }
      if (!q) return true;
      return (
        po.poNumber.toLowerCase().includes(q) ||
        po.vendorName.toLowerCase().includes(q) ||
        (po.vendorGstin || "").toLowerCase().includes(q) ||
        po.itemsSummary.toLowerCase().includes(q) ||
        po.siteName.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const remA = a.paymentStatus === "paid" ? 0 : Math.max(0, a.totalAmount - (a.paidAmount || 0));
      const remB = b.paymentStatus === "paid" ? 0 : Math.max(0, b.totalAmount - (b.paidAmount || 0));
      if (sortBy === "unpaid_first") {
        if ((remA > 0) !== (remB > 0)) return remA > 0 ? -1 : 1;
        return remB - remA;
      }
      if (sortBy === "delivery_first") {
        const dA = a.deliveryStatus === "delivered" ? 1 : 0;
        const dB = b.deliveryStatus === "delivered" ? 1 : 0;
        if (dA !== dB) return dA - dB;
        return b.id - a.id;
      }
      if (sortBy === "highest") return b.totalAmount - a.totalAmount;
      return (b.purchaseDate || "").localeCompare(a.purchaseDate || "") || b.id - a.id;
    });
  }, [scopedPurchases, grns, statusFilter, deferredSearchQuery, sortBy]);

  // Vendor Payables Summary grouped across POs + Master Vendor Directory
  const vendorSummaryList = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        gstin: string;
        phone: string;
        contactPerson: string;
        category: string;
        poCount: number;
        totalSpend: number;
        paidAmount: number;
        pendingDue: number;
        firstUnpaidPoId: number | null;
      }
    >();

    const ensure = (rawName: string) => {
      const clean = (rawName || "Approved Vendor").trim();
      const key = clean.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: clean,
          gstin: "",
          phone: "",
          contactPerson: "",
          category: "Material Supplier",
          poCount: 0,
          totalSpend: 0,
          paidAmount: 0,
          pendingDue: 0,
          firstUnpaidPoId: null,
        };
        map.set(key, entry);
      }
      return entry;
    };

    for (const v of data.vendors) {
      const entry = ensure(v.name);
      if (v.gstin) entry.gstin = v.gstin;
      if (v.phone) entry.phone = v.phone;
      if (v.contactPerson) entry.contactPerson = v.contactPerson;
      if (v.category) entry.category = v.category;
    }

    for (const po of scopedPurchases) {
      const entry = ensure(po.vendorName);
      if (!entry.gstin && po.vendorGstin) entry.gstin = po.vendorGstin;
      const paid = po.paymentStatus === "paid" ? po.totalAmount : po.paidAmount || 0;
      const due = po.paymentStatus === "paid" ? 0 : Math.max(0, po.totalAmount - (po.paidAmount || 0));
      entry.poCount += 1;
      entry.totalSpend += po.totalAmount;
      entry.paidAmount += paid;
      entry.pendingDue += due;
      if (due > 0 && entry.firstUnpaidPoId === null) {
        entry.firstUnpaidPoId = po.id;
      }
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values())
      .filter((v) => v.poCount > 0 || v.phone || v.gstin)
      .filter(
        (v) =>
          !q ||
          v.name.toLowerCase().includes(q) ||
          v.gstin.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q)
      )
      .sort((a, b) => b.pendingDue - a.pendingDue || b.totalSpend - a.totalSpend);
  }, [data.vendors, scopedPurchases, searchQuery]);

  const inspectorPo = useMemo(
    () => (inspectorPoId === null ? null : data.purchases.find((p) => p.id === inspectorPoId) || null),
    [inspectorPoId, data.purchases]
  );

  useEffect(() => {
    if (inspectorPoId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectorPoId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectorPoId]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-2">
            <ShoppingCart className="w-3.5 h-3.5 text-amber-600" />
            <span>Material Procurement, POs &amp; Vendor Payables</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Purchases &amp; Vendor Bills</h1>
          <p className="text-xs text-slate-500 mt-1">
            Issue purchase orders to suppliers, verify deliveries with 3-way GRN QC, and settle vendor installments cleanly.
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
            onClick={exportPurchasesCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Export CSV</span>
          </button>
          {totalCreditorsPayablesInr > 0 && (
            <button
              type="button"
              onClick={() => onOpenPaySupplier(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 cursor-pointer"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Pay Vendor</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setModalOpen("stock_return")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
            <span>Supplier Return</span>
          </button>
          <button
            type="button"
            onClick={() => onPrefillNewPurchase({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Purchase Order</span>
          </button>
        </div>
      </div>

      {/* Collapsible 3-Step Procurement Guide */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Raise Vendor PO</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Send order to supplier for site or yard</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillNewPurchase({})}
              className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[11px] hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              + New PO
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Verify Delivery (GRN QC)</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Match PO against actual storehouse receipt</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubTab("orders");
                setStatusFilter("awaiting_grn");
              }}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] hover:bg-indigo-100 shrink-0 cursor-pointer"
            >
              {stats.awaitingGrnCount} Pending
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Pay Supplier Bill</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Record part installments or full settlement</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenPaySupplier(null)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              Pay Now
            </button>
          </div>
        </div>
      )}

      {/* 4-Card Interactive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setSubTab("orders");
            setStatusFilter("all");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Total Procurement</span>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">{formatCompact(totalPurchasesInr)}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {scopedPurchases.length} POs · ₹{totalPurchasesInr.toLocaleString("en-IN")}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("orders");
            setStatusFilter("settled");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs space-y-1 hover:border-emerald-400 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-emerald-800">Paid to Vendors</span>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums">{formatCompact(stats.paidTotal)}</p>
          <p className="text-[11px] text-emerald-700/80 truncate">
            {scopedPurchases.filter((p) => p.paymentStatus === "paid").length} fully settled bills
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("orders");
            setStatusFilter("unpaid");
          }}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs space-y-1 cursor-pointer ${
            totalCreditorsPayablesInr > 0 ? "border-rose-200 hover:border-rose-400" : "border-slate-200"
          }`}
        >
          <span className="text-[11px] font-semibold text-rose-800">Pending Vendor Payable</span>
          <p className={`text-xl font-extrabold tabular-nums ${totalCreditorsPayablesInr > 0 ? "text-rose-700" : "text-emerald-700"}`}>
            {formatCompact(totalCreditorsPayablesInr)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {stats.unpaidCount} bills awaiting payment
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("orders");
            setStatusFilter(stats.pendingDeliveryCount > 0 ? "pending_delivery" : "awaiting_grn");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-indigo-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Deliveries &amp; 3-Way QC</span>
          <p className="text-xl font-extrabold text-indigo-700 tabular-nums">
            {stats.pendingDeliveryCount} <span className="text-xs font-bold text-slate-400">Open Delivery</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {stats.awaitingGrnCount} POs awaiting GRN QC
          </p>
        </button>
      </div>

      {/* Sub-Tabs & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(
              [
                ["orders", `1. Purchase Orders & Bills (${scopedPurchases.length})`],
                ["vendors", `2. Vendor Payables (${vendorSummaryList.length})`],
                ["returns", `3. Returns & Debit Notes (${purchaseReturns.length})`],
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
              placeholder="Search PO #, vendor, GSTIN, items..."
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

        {subTab === "orders" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", "All Orders"],
                  ["unpaid", `Unpaid / Part-Paid (${stats.unpaidCount})`],
                  ["pending_delivery", `Pending Delivery (${stats.pendingDeliveryCount})`],
                  ["awaiting_grn", `Awaiting GRN (${stats.awaitingGrnCount})`],
                  ["settled", "Delivered & Paid"],
                ] as const
              ).map(([sKey, sLbl]) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setStatusFilter(sKey)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    statusFilter === sKey
                      ? sKey === "unpaid"
                        ? "bg-rose-600 text-white"
                        : "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {sLbl}
                </button>
              ))}
            </div>

            <ModernSelect
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              searchable={false}
              containerClassName="w-auto"
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
            >
              <option value="unpaid_first">Sort: Unpaid Balance First</option>
              <option value="delivery_first">Sort: Open Delivery First</option>
              <option value="highest">Sort: Highest Amount</option>
              <option value="newest">Sort: Newest First</option>
            </ModernSelect>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: PURCHASE ORDERS & VENDOR BILLS                        */}
      {/* ============================================================ */}
      {subTab === "orders" && (
        <>
          {filteredPos.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {scopedPurchases.length === 0 ? "No Purchase Orders Created Yet" : "No Purchase Orders Match Filter"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Create vendor purchase orders for project materials, track deliveries into storehouses, and record payments.
              </p>
              <button
                type="button"
                onClick={() => (scopedPurchases.length === 0 ? onPrefillNewPurchase({}) : setStatusFilter("all"))}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                {scopedPurchases.length === 0 ? "+ Create First Purchase Order" : "Show All Purchase Orders"}
              </button>
            </div>
          ) : (
            <>
              {/* Mobile PO Cards */}
              <div className="md:hidden space-y-3">
                {filteredPos.map((po) => {
                  const paid = po.paymentStatus === "paid" ? po.totalAmount : po.paidAmount || 0;
                  const due = po.paymentStatus === "paid" ? 0 : Math.max(0, po.totalAmount - paid);
                  const matchedGrn = grns.find((g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase());
                  return (
                    <div key={po.id} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-2.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => setInspectorPoId(po.id)}
                            className="font-mono font-bold text-slate-950 hover:text-blue-700 cursor-pointer"
                          >
                            {po.poNumber}
                          </button>
                          {po.purchaseDate && (
                            <span className="ml-1.5 text-[10px] font-semibold text-slate-500">
                              • {formatLedgerDate(po.purchaseDate)}
                            </span>
                          )}
                          <h3 className="font-bold text-slate-950 text-sm mt-0.5">{po.vendorName}</h3>
                          <p className="text-[11px] text-slate-500">{po.siteName}</p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                            po.deliveryStatus === "delivered"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : po.deliveryStatus === "in_transit"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {po.deliveryStatus.replace("_", " ")}
                        </span>
                      </div>

                      <p className="text-slate-700 bg-slate-50 px-2.5 py-2 rounded-xl">{po.itemsSummary}</p>

                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Pending Due</span>
                          <b className={`text-base ${due > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                            ₹{due.toLocaleString("en-IN")}
                          </b>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Total Order Value</span>
                          <b className="text-slate-950">₹{po.totalAmount.toLocaleString("en-IN")}</b>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1.5 font-bold">
                        <div className="flex items-center gap-1.5">
                          {due > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenPaySupplier(po.id)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] cursor-pointer"
                            >
                              Pay Bill
                            </button>
                          )}
                          {!matchedGrn && (
                            <button
                              type="button"
                              onClick={() => onPrefillGrnFromPo(po)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] cursor-pointer"
                            >
                              Log GRN
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setInspectorPoId(po.id)}
                          className="text-blue-700 hover:underline text-[11px] cursor-pointer"
                        >
                          Inspect →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop PO Table */}
              <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">PO # &amp; Site / Store</th>
                      <th className="px-5 py-3.5">Vendor &amp; Materials</th>
                      <th className="px-5 py-3.5">Delivery &amp; 3-Way QC</th>
                      <th className="px-5 py-3.5">Bill &amp; Payment Progress</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredPos.map((po) => {
                      const matchedGrn = grns.find((g) => g.poNumber.toLowerCase() === po.poNumber.toLowerCase());
                      const paid = po.paymentStatus === "paid" ? po.totalAmount : po.paidAmount || 0;
                      const due = po.paymentStatus === "paid" ? 0 : Math.max(0, po.totalAmount - paid);
                      const paidPct = po.totalAmount > 0 ? Math.min(100, Math.round((paid / po.totalAmount) * 100)) : 0;

                      return (
                        <tr key={po.id} className="hover:bg-slate-50/75 transition">
                          <td className="px-5 py-3.5">
                            <button
                              type="button"
                              onClick={() => setInspectorPoId(po.id)}
                              className="font-mono font-bold text-slate-950 hover:text-blue-700 cursor-pointer"
                            >
                              {po.poNumber}
                            </button>
                            {po.purchaseDate && (
                              <div className="text-[10px] font-semibold text-slate-500 mt-0.5">
                                {formatLedgerDate(po.purchaseDate)}
                              </div>
                            )}
                            <div className="text-[11px] text-slate-500 mt-0.5">{po.siteName}</div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="font-bold text-slate-950">{po.vendorName}</div>
                            <div className="text-[11px] text-slate-600 max-w-[260px] truncate">{po.itemsSummary}</div>
                            {po.vendorGstin && (
                              <div className="text-[10px] font-mono text-slate-400">GSTIN: {po.vendorGstin}</div>
                            )}
                          </td>

                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize border ${
                                po.deliveryStatus === "delivered"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : po.deliveryStatus === "in_transit"
                                    ? "bg-amber-50 text-amber-800 border-amber-200"
                                    : "bg-blue-50 text-blue-700 border-blue-200"
                              }`}
                            >
                              {po.deliveryStatus.replace("_", " ")}
                            </span>
                            <div className="mt-1">
                              {matchedGrn ? (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                                    matchedGrn.qcStatus === "passed"
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-amber-50 text-amber-800 border-amber-200"
                                  }`}
                                >
                                  QC {matchedGrn.qcStatus} ({matchedGrn.grnNo})
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-slate-400">Awaiting GRN QC</span>
                              )}
                            </div>
                          </td>

                          <td className="px-5 py-3.5 min-w-[180px]">
                            <div className="flex items-baseline justify-between gap-2 tabular-nums">
                              <span className="font-extrabold text-slate-950">
                                ₹{po.totalAmount.toLocaleString("en-IN")}
                              </span>
                              <span className={`text-[10px] font-bold ${due > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                                {due > 0 ? `Due ₹${due.toLocaleString("en-IN")}` : "Settled ✓"}
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${due === 0 ? "bg-emerald-500" : "bg-amber-500"}`}
                                style={{ width: `${paidPct}%` }}
                              />
                            </div>
                            {paid > 0 && due > 0 && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Paid ₹{paid.toLocaleString("en-IN")} ({paidPct}%)
                              </div>
                            )}
                          </td>

                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5 text-[11px] font-bold">
                              {po.deliveryStatus === "ordered" && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePurchaseDelivery(po.id, "in_transit")}
                                  className="px-2 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                                >
                                  In Transit
                                </button>
                              )}
                              {po.deliveryStatus !== "delivered" && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdatePurchaseDelivery(po.id, "delivered")}
                                  className="px-2 py-1.5 rounded-xl bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                                >
                                  Delivered
                                </button>
                              )}
                              {!matchedGrn && (
                                <button
                                  type="button"
                                  onClick={() => onPrefillGrnFromPo(po)}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                  title="Log Inward Goods Receipt Note"
                                >
                                  <ClipboardCheck className="w-3 h-3" />
                                  <span>GRN</span>
                                </button>
                              )}
                              {due > 0 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onOpenPaySupplier(po.id)}
                                    className="px-2 py-1.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                                  >
                                    Installment
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleMarkPurchasePaid(po.id)}
                                    className="px-2 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                  >
                                    Paid
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedPoForBill(po)}
                                className="p-1.5 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 cursor-pointer"
                                title="Print PO Slip"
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
      {/* TAB 2: VENDOR PAYABLES SUMMARY                               */}
      {/* ============================================================ */}
      {subTab === "vendors" && (
        <div className="space-y-4">
          {vendorSummaryList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">No Vendor Ledgers Yet</h3>
              <p className="text-xs text-slate-500 mt-1">
                Vendors from your approved supplier directory and purchase orders appear here with live balances.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {vendorSummaryList.map((v) => {
                const telDigits = v.phone.replace(/\D/g, "");
                return (
                  <div
                    key={v.name}
                    className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between gap-3 ${
                      v.pendingDue > 0 ? "border-rose-200" : "border-slate-200"
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-950 text-sm truncate">{v.name}</h3>
                          <p className="text-[11px] text-slate-500 truncate">
                            {v.category} {v.gstin ? `· ${v.gstin}` : ""}
                          </p>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${
                            v.pendingDue > 0
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                          }`}
                        >
                          {v.pendingDue > 0 ? "Payable Due" : "Cleared"}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">POs ({v.poCount})</span>
                          <b className="text-slate-950">{formatCompact(v.totalSpend)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Paid</span>
                          <b className="text-emerald-700">{formatCompact(v.paidAmount)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Balance</span>
                          <b className={v.pendingDue > 0 ? "text-rose-700" : "text-slate-600"}>
                            {formatCompact(v.pendingDue)}
                          </b>
                        </div>
                      </div>

                      {(v.contactPerson || v.phone) && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          <span>{v.contactPerson ? `${v.contactPerson} · ` : ""}{v.phone || "—"}</span>
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => onPrefillNewPurchase({ vendorName: v.name, vendorGstin: v.gstin })}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                      >
                        + Raise PO
                      </button>
                      {v.pendingDue > 0 && v.firstUnpaidPoId !== null && (
                        <button
                          type="button"
                          onClick={() => onOpenPaySupplier(v.firstUnpaidPoId)}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Pay Due
                        </button>
                      )}
                      {telDigits && (
                        <a
                          href={`tel:${telDigits}`}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                          title="Call Vendor"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: SUPPLIER RETURNS & DEBIT NOTES                        */}
      {/* ============================================================ */}
      {subTab === "returns" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Supplier Purchase Returns &amp; Debit Notes</h3>
              <p className="text-xs text-slate-500">
                Track rejected or excess materials returned to vendors and bill adjustments credited back.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("stock_return")}
              className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              + Log Supplier Return
            </button>
          </div>

          {purchaseReturns.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
              No supplier returns logged. Use &ldquo;+ Log Supplier Return&rdquo; if rejected goods are sent back.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {purchaseReturns.map((ret) => (
                <div key={ret.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-bold text-slate-800 mr-2">{ret.returnNumber}</span>
                    <span className="font-bold text-slate-950">{ret.partyName}</span>
                    <span className="text-slate-500 ml-2">
                      · -{ret.quantity} {ret.unit} {ret.itemName} ({ret.reason})
                    </span>
                  </div>
                  <span className="font-bold text-amber-700 tabular-nums">
                    Debit Note ₹{ret.refundAmount.toLocaleString("en-IN")} · {ret.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER PO & VENDOR BILL INSPECTOR DRAWER (z-[45])        */}
      {/* ============================================================ */}
      {inspectorPo && (() => {
        const matchedGrn = grns.find((g) => g.poNumber.toLowerCase() === inspectorPo.poNumber.toLowerCase());
        const paid = inspectorPo.paymentStatus === "paid" ? inspectorPo.totalAmount : inspectorPo.paidAmount || 0;
        const due = inspectorPo.paymentStatus === "paid" ? 0 : Math.max(0, inspectorPo.totalAmount - paid);
        const paidPct =
          inspectorPo.totalAmount > 0 ? Math.min(100, Math.round((paid / inspectorPo.totalAmount) * 100)) : 0;
        const poShareText = `Purchase Order ${inspectorPo.poNumber}\nVendor: ${inspectorPo.vendorName}\nDelivery Location: ${inspectorPo.siteName}\nItems: ${inspectorPo.itemsSummary}\nOrder Value: ₹${inspectorPo.totalAmount.toLocaleString("en-IN")}\nDelivery Status: ${inspectorPo.deliveryStatus.replace("_", " ").toUpperCase()}`;

        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setInspectorPoId(null)} />
            <aside
              aria-label={`Purchase order details for ${inspectorPo.poNumber}`}
              className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono font-extrabold text-slate-950 text-base">{inspectorPo.poNumber}</span>
                  <h2 className="font-bold text-slate-900 text-sm mt-0.5">{inspectorPo.vendorName}</h2>
                  <p className="text-xs text-slate-500">
                    {inspectorPo.siteName} {inspectorPo.vendorGstin ? `· GSTIN: ${inspectorPo.vendorGstin}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorPoId(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Items Ordered</span>
                  <p className="font-bold text-slate-950 text-sm">{inspectorPo.itemsSummary}</p>
                </div>

                {/* Delivery Stage Control */}
                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 space-y-2.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Delivery Stage</span>
                  <div className="grid grid-cols-3 gap-1.5 font-bold">
                    {(["ordered", "in_transit", "delivered"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleUpdatePurchaseDelivery(inspectorPo.id, st)}
                        className={`py-2 px-2 rounded-xl capitalize border cursor-pointer ${
                          inspectorPo.deliveryStatus === st
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {st.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3-Way GRN QC Card */}
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-indigo-800 block">3-Way GRN Match</span>
                    {matchedGrn ? (
                      <p className="font-bold text-slate-900 mt-0.5">
                        {matchedGrn.grnNo} · QC {matchedGrn.qcStatus.toUpperCase()} ({matchedGrn.date})
                      </p>
                    ) : (
                      <p className="text-slate-600 mt-0.5">No GRN logged for this PO yet.</p>
                    )}
                  </div>
                  {!matchedGrn && (
                    <button
                      type="button"
                      onClick={() => onPrefillGrnFromPo(inspectorPo)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shrink-0 cursor-pointer"
                    >
                      + Log GRN
                    </button>
                  )}
                </div>

                {/* Payment Progress */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Order Total</span>
                    <b className="text-slate-950">₹{inspectorPo.totalAmount.toLocaleString("en-IN")}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid So Far ({paidPct}%)</span>
                    <b className="text-emerald-700">₹{paid.toLocaleString("en-IN")}</b>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${due === 0 ? "bg-emerald-500" : "bg-amber-500"}`}
                      style={{ width: `${paidPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm pt-1">
                    <span className="font-extrabold text-slate-950">Remaining Payable</span>
                    <b className={due > 0 ? "text-rose-700" : "text-emerald-700"}>
                      ₹{due.toLocaleString("en-IN")}
                    </b>
                  </div>
                </div>

                <div className="space-y-2 pt-1 font-bold">
                  {due > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPaySupplier(inspectorPo.id)}
                        className="py-2.5 px-3 rounded-xl bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Pay Installment
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkPurchasePaid(inspectorPo.id)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Mark Fully Paid
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedPoForBill(inspectorPo)}
                      className="py-2 px-3 rounded-xl bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>PO Slip</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(poShareText);
                        showToast(`Copied ${inspectorPo.poNumber} summary!`);
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(poShareText)}`}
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
                        handleDeletePurchase(inspectorPo.id, inspectorPo.poNumber);
                        setInspectorPoId(null);
                      }}
                      className="w-full py-2 px-3 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 inline-flex items-center justify-center gap-1.5 cursor-pointer mt-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete PO</span>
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
});
