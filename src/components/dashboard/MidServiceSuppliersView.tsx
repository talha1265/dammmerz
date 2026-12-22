"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCheck,
  HardHat,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { MockState, UserRole } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface VendorUpdatePatch {
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  category: string;
  city: string;
  rating: number;
}

export interface MidServiceSuppliersViewProps {
  data: MockState;
  userRole: UserRole;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onPrefillNewPurchase: (opts: { vendorName?: string; vendorGstin?: string }) => void;
  onOpenPaySupplier: (poId: number | null) => void;
  onPrefillAddSubcontractor: () => void;
  onPrefillIssueToContractor: (contractorName: string) => void;
  handleUpdateVendor: (vendorId: number, patch: VendorUpdatePatch) => void;
  handleDeleteVendor: (vendorId: number, name: string) => void;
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

export const MidServiceSuppliersView: React.FC<MidServiceSuppliersViewProps> = ({
  data,
  userRole,
  setModalOpen,
  onPrefillNewPurchase,
  onOpenPaySupplier,
  onPrefillAddSubcontractor,
  onPrefillIssueToContractor,
  handleUpdateVendor,
  handleDeleteVendor,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"suppliers" | "contractors" | "compliance">("suppliers");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"spend" | "due" | "rating">("spend");
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  const [drawerVendorId, setDrawerVendorId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<VendorUpdatePatch | null>(null);

  // Enrich each material supplier with live PO & Payable totals
  const enrichedVendors = useMemo(() => {
    return data.vendors.map((v) => {
      const matchedPos = data.purchases.filter(
        (po) => po.vendorName.trim().toLowerCase() === v.name.trim().toLowerCase()
      );
      const poSpend = matchedPos.reduce((acc, po) => acc + po.totalAmount, 0);
      const poDue = matchedPos
        .filter((po) => po.paymentStatus !== "paid")
        .reduce((acc, po) => acc + Math.max(0, po.totalAmount - (po.paidAmount || 0)), 0);
      const firstUnpaidPo = matchedPos.find((po) => po.paymentStatus !== "paid") || null;
      return {
        ...v,
        poCount: matchedPos.length,
        totalSpend: Math.max(v.totalOrdersInr || 0, poSpend),
        pendingDue: poDue,
        firstUnpaidPoId: firstUnpaidPo?.id ?? null,
        matchedPos,
      };
    });
  }, [data.vendors, data.purchases]);

  // Unified Subcontractors & Work Gangs (from contractor_team staff, Material Issue slips, and TDS 194C/194J)
  const subcontractorsList = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        trade: string;
        siteName: string;
        phone: string;
        rateLabel: string;
        misCount: number;
        tdsDeducted: number;
        pan: string;
      }
    >();

    const ensure = (rawName: string) => {
      const clean = (rawName || "Contractor Crew").trim();
      const key = clean.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: clean,
          trade: "Civil / MEP Gang",
          siteName: "Multiple Sites",
          phone: "",
          rateLabel: "Contract / Work Package",
          misCount: 0,
          tdsDeducted: 0,
          pan: "",
        };
        map.set(key, entry);
      }
      return entry;
    };

    for (const st of data.staff) {
      if (st.roleType !== "contractor_team") continue;
      const entry = ensure(st.name);
      entry.trade = st.trade || entry.trade;
      entry.siteName = st.siteName || entry.siteName;
      entry.phone = st.phone || entry.phone;
      if (st.monthlySalary) entry.rateLabel = `₹${st.monthlySalary.toLocaleString("en-IN")}/mo`;
      else if (st.dailyWage) entry.rateLabel = `₹${st.dailyWage.toLocaleString("en-IN")}/day`;
    }

    for (const mis of data.materialIssues || []) {
      if (!mis.contractorOrGang) continue;
      const entry = ensure(mis.contractorOrGang);
      entry.misCount += 1;
      if (entry.siteName === "Multiple Sites" && mis.location) entry.siteName = mis.location;
    }

    for (const tds of data.tdsRecords || []) {
      const entry = ensure(tds.partyName);
      entry.tdsDeducted += tds.tdsAmount;
      if (tds.pan) entry.pan = tds.pan;
    }

    const q = searchQuery.trim().toLowerCase();
    return Array.from(map.values()).filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.trade.toLowerCase().includes(q) ||
        c.siteName.toLowerCase().includes(q) ||
        c.pan.toLowerCase().includes(q)
    );
  }, [data.staff, data.materialIssues, data.tdsRecords, searchQuery]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const v of data.vendors) {
      if (v.category) set.add(v.category);
    }
    return Array.from(set);
  }, [data.vendors]);

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedVendors.filter((v) => {
      if (categoryFilter !== "all" && v.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.contactPerson.toLowerCase().includes(q) ||
        v.gstin.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "due") return b.pendingDue - a.pendingDue;
      if (sortBy === "rating") return b.rating - a.rating;
      return b.totalSpend - a.totalSpend;
    });
  }, [enrichedVendors, categoryFilter, searchQuery, sortBy]);

  const stats = useMemo(() => {
    const totalDue = enrichedVendors.reduce((acc, v) => acc + v.pendingDue, 0);
    const totalSpend = enrichedVendors.reduce((acc, v) => acc + v.totalSpend, 0);
    const totalTds = (data.tdsRecords || []).reduce((acc, t) => acc + t.tdsAmount, 0);
    const missingGstin = data.vendors.filter((v) => !v.gstin || v.gstin.length < 15).length;
    return { totalDue, totalSpend, totalTds, missingGstin };
  }, [enrichedVendors, data.tdsRecords, data.vendors]);

  const drawerVendor = useMemo(
    () => (drawerVendorId === null ? null : enrichedVendors.find((v) => v.id === drawerVendorId) || null),
    [drawerVendorId, enrichedVendors]
  );

  useEffect(() => {
    if (drawerVendorId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerVendorId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerVendorId]);

  const openVendorDrawer = (v: (typeof enrichedVendors)[number]) => {
    setDrawerVendorId(v.id);
    setEditDraft({
      name: v.name,
      contactPerson: v.contactPerson,
      phone: v.phone,
      email: v.email,
      gstin: v.gstin,
      category: v.category,
      city: v.city,
      rating: v.rating,
    });
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 mb-2">
            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Material Suppliers, Subcontractor Gangs &amp; Tax Compliance</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Suppliers &amp; Contractors</h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage material vendors (cement, steel, RMC, electrical), trade subcontractors, GSTIN/PAN verification, and quick repeat POs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={onPrefillAddSubcontractor}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 cursor-pointer"
          >
            <HardHat className="w-3.5 h-3.5" />
            <span>+ Add Subcontractor</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("vendor")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Material Vendor</span>
          </button>
        </div>
      </div>

      {/* Collapsible 3-Step Supplier & Contractor Guide */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Verify Vendor GSTIN</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Ensure 18% GST ITC claim eligibility</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("compliance")}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              Check IDs
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Raise Material POs</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Order directly with prefilled GSTIN</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillNewPurchase({})}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] hover:bg-blue-100 shrink-0 cursor-pointer"
            >
              + New PO
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Manage Site Gangs</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Track material issues &amp; 194C TDS</p>
            </div>
            <button
              type="button"
              onClick={() => setSubTab("contractors")}
              className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[11px] hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              View Crews
            </button>
          </div>
        </div>
      )}

      {/* 4-Card KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setSubTab("suppliers")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Material Suppliers</span>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">{data.vendors.length}</p>
          <p className="text-[11px] text-slate-500 truncate">Total PO Spend {formatCompact(stats.totalSpend)}</p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("contractors")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-amber-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Subcontractors &amp; Gangs</span>
          <p className="text-xl font-extrabold text-amber-800 tabular-nums">{subcontractorsList.length}</p>
          <p className="text-[11px] text-slate-500 truncate">Trade crews &amp; 194C contractors</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenPaySupplier(null)}
          className="text-left bg-white p-4 rounded-2xl border border-rose-200/90 shadow-xs space-y-1 hover:border-rose-400 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-rose-800">Vendor Payables Due</span>
          <p className={`text-xl font-extrabold tabular-nums ${stats.totalDue > 0 ? "text-rose-700" : "text-emerald-700"}`}>
            {formatCompact(stats.totalDue)}
          </p>
          <p className="text-[11px] text-slate-500 truncate">Click to settle vendor bill →</p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("compliance")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-indigo-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Tax IDs &amp; TDS 194C</span>
          <p className="text-xl font-extrabold text-indigo-700 tabular-nums">{formatCompact(stats.totalTds)}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {stats.missingGstin > 0 ? `${stats.missingGstin} missing GSTIN` : "All vendor GSTINs recorded"}
          </p>
        </button>
      </div>

      {/* Navigation Tabs + Search */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(
              [
                ["suppliers", `1. Material Suppliers (${data.vendors.length})`],
                ["contractors", `2. Subcontractors & Gangs (${subcontractorsList.length})`],
                ["compliance", `3. GSTIN & PAN Compliance`],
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
              placeholder="Search name, GSTIN, trade, city..."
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

        {subTab === "suppliers" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-slate-400 font-semibold">Category:</span>
              <ModernSelect
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                containerClassName="w-auto"
                className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </ModernSelect>
            </div>
            <ModernSelect
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              searchable={false}
              containerClassName="w-auto"
              className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-800 font-semibold"
            >
              <option value="spend">Sort: Highest Order Volume</option>
              <option value="due">Sort: Pending Payable First</option>
              <option value="rating">Sort: Highest Rating</option>
            </ModernSelect>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: MATERIAL SUPPLIERS                                    */}
      {/* ============================================================ */}
      {subTab === "suppliers" && (
        <>
          {filteredVendors.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {data.vendors.length === 0 ? "No Material Vendors Added Yet" : "No Vendors Match Filter"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Register cement mills, steel traders, RMC plants, electrical &amp; plumbing suppliers for quick POs.
              </p>
              <button
                type="button"
                onClick={() => setModalOpen("vendor")}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                + Register First Vendor
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVendors.map((v) => {
                const digits = v.phone.replace(/\D/g, "");
                const waDigits = digits.length === 10 ? `91${digits}` : digits;
                const waMsg = encodeURIComponent(
                  `Hello ${v.contactPerson || v.name},\nRequesting updated rate & availability for materials from ${data.businessProfile?.companyName || "Dammerz"}.`
                );

                return (
                  <div
                    key={v.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-slate-300 transition flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => openVendorDrawer(v)}
                            className="font-bold text-slate-950 text-base hover:text-blue-700 text-left truncate block cursor-pointer"
                          >
                            {v.name}
                          </button>
                          <p className="text-xs text-blue-700 font-semibold mt-0.5">{v.category}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-[11px] font-bold text-amber-700 px-2 py-0.5 rounded bg-amber-50 border border-amber-200">
                            ★ {v.rating}
                          </span>
                          <button
                            type="button"
                            onClick={() => openVendorDrawer(v)}
                            className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                            title="Inspect & Edit Vendor"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50 grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">POs</span>
                          <b className="text-slate-950">{v.poCount}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Volume</span>
                          <b className="text-slate-900">{formatCompact(v.totalSpend)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Due</span>
                          <b className={v.pendingDue > 0 ? "text-rose-700" : "text-emerald-700"}>
                            {formatCompact(v.pendingDue)}
                          </b>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1 text-xs text-slate-600">
                        <p className="flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span><b>{v.contactPerson}</b> · {v.city}</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{v.phone}</span>
                        </p>
                        <p className="font-mono text-[11px] text-slate-400">GSTIN: {v.gstin || "Not provided"}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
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
                      {digits && (
                        <a
                          href={`tel:${digits}`}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
                          title="Call Vendor"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                        </a>
                      )}
                      {waDigits && (
                        <a
                          href={`https://wa.me/${waDigits}?text=${waMsg}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                          title="Send WhatsApp Inquiry"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 2: SUBCONTRACTORS & WORK GANGS                           */}
      {/* ============================================================ */}
      {subTab === "contractors" && (
        <div className="space-y-4">
          {subcontractorsList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <Users className="w-10 h-10 text-amber-500 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">No Subcontractors or Trade Gangs Added</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Register civil mason gangs, MEP subcontractors, or interior teams to track material issues and 194C TDS.
              </p>
              <button
                type="button"
                onClick={onPrefillAddSubcontractor}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                + Add First Subcontractor
              </button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subcontractorsList.map((c) => {
                const digits = c.phone.replace(/\D/g, "");
                return (
                  <div key={c.name} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-950 text-sm truncate">{c.name}</h3>
                        <p className="text-xs text-amber-800 font-semibold">{c.trade}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>{c.siteName}</span>
                        </p>
                      </div>
                      {c.pan && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                          PAN: {c.pan}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Rate</span>
                        <b className="text-slate-900 text-[11px]">{c.rateLabel}</b>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">MIS Slips</span>
                        <b className="text-slate-950">{c.misCount}</b>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 block">TDS 194C</span>
                        <b className="text-indigo-700">{formatCompact(c.tdsDeducted)}</b>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => onPrefillIssueToContractor(c.name)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <FileCheck className="w-3.5 h-3.5" />
                        <span>Issue Material (MIS)</span>
                      </button>
                      {digits && (
                        <a
                          href={`tel:${digits}`}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1"
                        >
                          <Phone className="w-3.5 h-3.5 text-blue-600" />
                          <span>Call</span>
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
      {/* TAB 3: GSTIN & PAN COMPLIANCE CHECK                          */}
      {/* ============================================================ */}
      {subTab === "compliance" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Vendor GSTIN Verification for Input Tax Credit (ITC)</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Ensure all B2B suppliers carry valid 15-character GSTINs so 18% GST input credit claims reconcile cleanly.
              </p>
            </div>
          </div>

          {/* Mobile GSTIN Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {enrichedVendors.map((v) => {
              const validLen = (v.gstin || "").trim().length === 15;
              return (
                <div key={v.id} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-950 truncate">{v.name}</div>
                      <div className="text-[11px] text-slate-500">{v.category}</div>
                    </div>
                    {validLen ? (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>GSTIN Ready</span>
                      </span>
                    ) : (
                      <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Verify GSTIN</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-700 truncate">{v.gstin || "—"}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {v.gstin && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(v.gstin);
                            showToast(`Copied GSTIN ${v.gstin}`);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-700"
                          title="Copy GSTIN"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openVendorDrawer(v)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-xs"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
              <tr>
                <th className="px-5 py-3.5">Vendor Name</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">GSTIN</th>
                <th className="px-5 py-3.5">ITC Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {enrichedVendors.map((v) => {
                const validLen = (v.gstin || "").trim().length === 15;
                return (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-bold text-slate-950">{v.name}</td>
                    <td className="px-5 py-3.5 text-slate-600">{v.category}</td>
                    <td className="px-5 py-3.5 font-mono text-slate-800">{v.gstin || "—"}</td>
                    <td className="px-5 py-3.5">
                      {validLen ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>GSTIN Ready</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          <span>Verify GSTIN</span>
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-1.5">
                      {v.gstin && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(v.gstin);
                            showToast(`Copied GSTIN ${v.gstin}`);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                          title="Copy GSTIN"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openVendorDrawer(v)}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[11px] hover:bg-slate-800 cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER SUPPLIER INSPECTOR & EDITOR DRAWER (z-[45])       */}
      {/* ============================================================ */}
      {drawerVendor && editDraft && (
        <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
          <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerVendorId(null)} />
          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-extrabold text-slate-950 text-base">{drawerVendor.name}</h2>
                <p className="text-xs text-slate-500">
                  {drawerVendor.category} · {drawerVendor.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerVendorId(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 text-xs">
              <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 block">PO Orders</span>
                  <b className="text-slate-950 text-sm">{drawerVendor.poCount}</b>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Total Spend</span>
                  <b className="text-slate-950 text-sm">{formatCompact(drawerVendor.totalSpend)}</b>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Pending Due</span>
                  <b className={`text-sm ${drawerVendor.pendingDue > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                    {formatCompact(drawerVendor.pendingDue)}
                  </b>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 font-bold">
                <button
                  type="button"
                  onClick={() => onPrefillNewPurchase({ vendorName: drawerVendor.name, vendorGstin: drawerVendor.gstin })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>+ Raise PO</span>
                </button>
                {drawerVendor.firstUnpaidPoId !== null && (
                  <button
                    type="button"
                    onClick={() => onOpenPaySupplier(drawerVendor.firstUnpaidPoId)}
                    className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Pay Pending Bill
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdateVendor(drawerVendor.id, editDraft);
                }}
                className="space-y-3"
              >
                <h3 className="font-bold text-slate-950 text-sm">Edit Vendor Details</h3>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor Name *</label>
                  <input
                    type="text"
                    required
                    value={editDraft.name}
                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Contact Person</label>
                    <input
                      type="text"
                      value={editDraft.contactPerson}
                      onChange={(e) => setEditDraft({ ...editDraft, contactPerson: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                    <input
                      type="text"
                      value={editDraft.phone}
                      onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={editDraft.email}
                      onChange={(e) => setEditDraft({ ...editDraft, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">GSTIN</label>
                    <input
                      type="text"
                      value={editDraft.gstin}
                      onChange={(e) => setEditDraft({ ...editDraft, gstin: e.target.value.toUpperCase() })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Category</label>
                    <input
                      type="text"
                      value={editDraft.category}
                      onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={editDraft.city}
                      onChange={(e) => setEditDraft({ ...editDraft, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Rating</label>
                    <input
                      type="number"
                      step="0.1"
                      min="1"
                      max="5"
                      value={editDraft.rating}
                      onChange={(e) => setEditDraft({ ...editDraft, rating: Number(e.target.value) || 4.5 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                  {userRole === "owner" ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteVendor(drawerVendor.id, drawerVendor.name);
                        setDrawerVendorId(null);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 font-bold hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Save Vendor</span>
                  </button>
                </div>
              </form>

              {drawerVendor.matchedPos.length > 0 && (
                <div className="pt-4 border-t border-slate-200 space-y-2">
                  <h3 className="font-bold text-slate-950 text-sm">Recent Purchase Orders ({drawerVendor.matchedPos.length})</h3>
                  {drawerVendor.matchedPos.slice(0, 5).map((po) => (
                    <div key={po.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-slate-900">{po.poNumber}</span>
                        <p className="text-[11px] text-slate-500 truncate">{po.itemsSummary}</p>
                      </div>
                      <span className="font-bold text-slate-950 shrink-0">₹{po.totalAmount.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
