"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileText,
  Landmark,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { MockState, UserRole, getSaleCollectibleDue } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface TenderUpdatePatch {
  title: string;
  tenderNumber: string;
  authority: string;
  estimatedValue: number;
  emdAmount: number;
  deadline: string;
  status: MockState["tenders"][number]["status"];
}

export interface MidServiceTendersViewProps {
  data: MockState;
  userRole: UserRole;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onPrefillQuoteFromTender: (tender: MockState["tenders"][number]) => void;
  onPrefillBillFromTender: (opts: { clientName?: string; siteId?: string; workDesc?: string }) => void;
  onOpenCustomerPayment: (cust: { name: string; dueAmount?: number }) => void;
  setSelectedInvoiceForBill: React.Dispatch<React.SetStateAction<MockState["sales"][0] | null>>;
  handleUpdateTenderStatus: (tenderId: number, status: MockState["tenders"][number]["status"]) => void;
  handleUpdateTender: (tenderId: number, patch: TenderUpdatePatch) => void;
  handleConvertTenderToSite: (tender: MockState["tenders"][number]) => void;
  handleDeleteTender: (tenderId: number, title: string) => void;
  showToast: (msg: string) => void;
}

const TENDER_STAGE_META: Record<
  MockState["tenders"][number]["status"],
  { label: string; cls: string; order: number }
> = {
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-700 border-slate-200", order: 1 },
  submitted: { label: "Submitted", cls: "bg-blue-50 text-blue-700 border-blue-200", order: 2 },
  technical_eval: { label: "Tech Eval", cls: "bg-indigo-50 text-indigo-700 border-indigo-200", order: 3 },
  awarded: { label: "Awarded", cls: "bg-emerald-50 text-emerald-700 border-emerald-200", order: 0 },
  rejected: { label: "Rejected", cls: "bg-rose-50 text-rose-700 border-rose-200", order: 4 },
};

function formatCompact(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)} L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

function getDeadlineDaysLeft(deadlineStr?: string): number | null {
  if (!deadlineStr) return null;
  const target = new Date(`${deadlineStr}T00:00:00`).getTime();
  if (Number.isNaN(target)) return null;
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.floor((target - todayMid) / (1000 * 60 * 60 * 24));
}

export const MidServiceTendersView: React.FC<MidServiceTendersViewProps> = ({
  data,
  userRole,
  setModalOpen,
  onPrefillQuoteFromTender,
  onPrefillBillFromTender,
  onOpenCustomerPayment,
  setSelectedInvoiceForBill,
  handleUpdateTenderStatus,
  handleUpdateTender,
  handleConvertTenderToSite,
  handleDeleteTender,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"tenders" | "bills" | "emd">("tenders");
  const [searchQuery, setSearchQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<"all" | MockState["tenders"][number]["status"]>("all");
  const [sortBy, setSortBy] = useState<"deadline" | "value" | "stage">("deadline");
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  const [drawerTenderId, setDrawerTenderId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<TenderUpdatePatch | null>(null);

  const stats = useMemo(() => {
    let pipelineValue = 0;
    let awardedValue = 0;
    let activeEmdLocked = 0;
    let refundableEmd = 0;
    let urgentDeadlines = 0;
    let awardedCount = 0;

    for (const t of data.tenders) {
      if (t.status === "awarded") {
        awardedValue += t.estimatedValue;
        awardedCount += 1;
        activeEmdLocked += t.emdAmount;
      } else if (t.status === "rejected") {
        refundableEmd += t.emdAmount;
      } else {
        pipelineValue += t.estimatedValue;
        if (t.status === "submitted" || t.status === "technical_eval") {
          activeEmdLocked += t.emdAmount;
        }
        const days = getDeadlineDaysLeft(t.deadline);
        if (days !== null && days <= 7) urgentDeadlines += 1;
      }
    }

    return {
      pipelineValue,
      awardedValue,
      awardedCount,
      activeEmdLocked,
      refundableEmd,
      urgentDeadlines,
    };
  }, [data.tenders]);

  const filteredTenders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.tenders.filter((t) => {
      if (stageFilter !== "all" && t.status !== stageFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.tenderNumber.toLowerCase().includes(q) ||
        t.authority.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "value") return b.estimatedValue - a.estimatedValue;
      if (sortBy === "stage") {
        return TENDER_STAGE_META[a.status].order - TENDER_STAGE_META[b.status].order;
      }
      const dA = getDeadlineDaysLeft(a.deadline) ?? 9999;
      const dB = getDeadlineDaysLeft(b.deadline) ?? 9999;
      return dA - dB;
    });
  }, [data.tenders, stageFilter, searchQuery, sortBy]);

  // Link sites that came from tenders or match authority/code, plus contract RA/Milestone bills
  const contractBillingList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.sales.filter((s) => {
      if (!q) return true;
      return (
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.siteName.toLowerCase().includes(q) ||
        (s.workDescription || "").toLowerCase().includes(q)
      );
    });
  }, [data.sales, searchQuery]);

  const drawerTender = useMemo(
    () => (drawerTenderId === null ? null : data.tenders.find((t) => t.id === drawerTenderId) || null),
    [drawerTenderId, data.tenders]
  );

  useEffect(() => {
    if (drawerTenderId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerTenderId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerTenderId]);

  const openTenderDrawer = (t: MockState["tenders"][number]) => {
    setDrawerTenderId(t.id);
    setEditDraft({
      title: t.title,
      tenderNumber: t.tenderNumber,
      authority: t.authority,
      estimatedValue: t.estimatedValue,
      emdAmount: t.emdAmount,
      deadline: t.deadline,
      status: t.status,
    });
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200 mb-2">
            <Landmark className="w-3.5 h-3.5 text-blue-600" />
            <span>Government &amp; Private Bids, EMD Tracking &amp; Contract Billing</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Tenders, Bids &amp; Contract Bills</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track active tenders (CPWD, NHAI, PWD, private EPC), monitor locked Earnest Money (EMD), convert wins to sites, and raise RA bills.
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
            onClick={() => onPrefillBillFromTender({})}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>+ Raise Contract / RA Bill</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("tender")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Track New Tender</span>
          </button>
        </div>
      </div>

      {/* Collapsible 3-Step Tender-to-Bill Guide */}
      {showFlowGuide && (
        <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>Track Bid &amp; EMD</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Log authority, deadline &amp; earnest deposit</p>
            </div>
            <button
              type="button"
              onClick={() => setModalOpen("tender")}
              className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 font-bold text-[11px] hover:bg-blue-100 shrink-0 cursor-pointer"
            >
              + Add Bid
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>Award -&gt; Active Project</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Convert won tenders into live site budgets</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSubTab("tenders");
                setStageFilter("awarded");
              }}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              {stats.awardedCount} Awarded
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>Raise Contract RA Bills</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">Invoice milestones with GST &amp; Retention</p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillBillFromTender({})}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] hover:bg-indigo-100 shrink-0 cursor-pointer"
            >
              + RA Bill
            </button>
          </div>
        </div>
      )}

      {/* 4-Card KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setSubTab("tenders");
            setStageFilter("all");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-blue-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Active Bid Pipeline</span>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">{formatCompact(stats.pipelineValue)}</p>
          <p className="text-[11px] text-slate-500 truncate">
            {data.tenders.length} tracked tenders · Draft &amp; Submitted
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab("tenders");
            setStageFilter("awarded");
          }}
          className="text-left bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs space-y-1 hover:border-emerald-400 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-emerald-800">Awarded Contracts</span>
          <p className="text-xl font-extrabold text-emerald-700 tabular-nums">{formatCompact(stats.awardedValue)}</p>
          <p className="text-[11px] text-emerald-700/80 truncate">{stats.awardedCount} tenders won</p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("emd")}
          className="text-left bg-white p-4 rounded-2xl border border-amber-200/90 shadow-xs space-y-1 hover:border-amber-400 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-amber-900">Active EMD Locked</span>
          <p className="text-xl font-extrabold text-amber-800 tabular-nums">{formatCompact(stats.activeEmdLocked)}</p>
          <p className="text-[11px] text-amber-800/80 truncate">
            {stats.refundableEmd > 0 ? `Refundable: ${formatCompact(stats.refundableEmd)}` : "Click to inspect EMD ledger"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("bills")}
          className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-indigo-300 cursor-pointer"
        >
          <span className="text-[11px] font-semibold text-slate-500">Deadlines &amp; Contract Bills</span>
          <p className={`text-xl font-extrabold tabular-nums ${stats.urgentDeadlines > 0 ? "text-rose-700" : "text-indigo-700"}`}>
            {stats.urgentDeadlines} <span className="text-xs font-bold text-slate-400">Due &lt;= 7d</span>
          </p>
          <p className="text-[11px] text-slate-500 truncate">{data.sales.length} client &amp; RA bills logged</p>
        </button>
      </div>

      {/* Navigation Sub-Tabs + Search + Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
            {(
              [
                ["tenders", `1. Active Tenders (${data.tenders.length})`],
                ["bills", `2. Tender & Contract Bills (${data.sales.length})`],
                ["emd", `3. EMD & Guarantees (${data.tenders.length})`],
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
              placeholder="Search tender #, authority, title..."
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

        {subTab === "tenders" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `All (${data.tenders.length})`],
                  ["draft", "Draft"],
                  ["submitted", "Submitted"],
                  ["technical_eval", "Tech Eval"],
                  ["awarded", "Awarded"],
                  ["rejected", "Rejected"],
                ] as const
              ).map(([sKey, sLbl]) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setStageFilter(sKey)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                    stageFilter === sKey ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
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
              <option value="deadline">Sort: Deadline Soonest</option>
              <option value="value">Sort: Highest Tender Value</option>
              <option value="stage">Sort: Awarded &amp; Pipeline First</option>
            </ModernSelect>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* TAB 1: ACTIVE TENDERS & EMD BIDS                             */}
      {/* ============================================================ */}
      {subTab === "tenders" && (
        <>
          {filteredTenders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
              <FileText className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 text-base">
                {data.tenders.length === 0 ? "No Tenders Tracked Yet" : "No Tenders Match Current Filter"}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Add CPWD, NHAI, PWD, or private project tenders with EMD amounts and submission deadlines.
              </p>
              <button
                type="button"
                onClick={() => (data.tenders.length === 0 ? setModalOpen("tender") : setStageFilter("all"))}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                {data.tenders.length === 0 ? "+ Track First Tender" : "Show All Tenders"}
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredTenders.map((tender) => {
                const daysLeft = getDeadlineDaysLeft(tender.deadline);
                const stageMeta = TENDER_STAGE_META[tender.status];
                const linkedSite = data.sites.find(
                  (s) =>
                    s.name.toLowerCase() === tender.title.toLowerCase() ||
                    s.code.toLowerCase() === tender.tenderNumber.slice(0, 12).toLowerCase()
                );

                return (
                  <div
                    key={tender.id}
                    className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-blue-300 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] font-mono font-bold text-slate-700 px-2 py-0.5 rounded bg-slate-100">
                              {tender.tenderNumber}
                            </span>
                            {tender.status !== "awarded" && tender.status !== "rejected" && daysLeft !== null && (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  daysLeft < 0
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : daysLeft <= 7
                                      ? "bg-amber-50 text-amber-800 border-amber-200"
                                      : "bg-slate-50 text-slate-600 border-slate-200"
                                }`}
                              >
                                {daysLeft < 0
                                  ? `Expired ${Math.abs(daysLeft)}d ago`
                                  : daysLeft === 0
                                    ? "Due Today"
                                    : `${daysLeft}d left`}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openTenderDrawer(tender)}
                            className="font-bold text-slate-950 text-base mt-2 hover:text-blue-700 text-left block cursor-pointer"
                          >
                            {tender.title}
                          </button>
                          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 font-medium">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{tender.authority}</span>
                          </p>
                        </div>

                        <ModernSelect
                          value={tender.status}
                          onChange={(e) =>
                            handleUpdateTenderStatus(tender.id, e.target.value as MockState["tenders"][number]["status"])
                          }
                          searchable={false}
                          containerClassName="w-auto shrink-0"
                          className={`text-[11px] px-2.5 py-1 rounded-full font-bold border capitalize ${stageMeta.cls}`}
                        >
                          <option value="draft">Draft</option>
                          <option value="submitted">Submitted</option>
                          <option value="technical_eval">Tech Eval</option>
                          <option value="awarded">Awarded</option>
                          <option value="rejected">Rejected</option>
                        </ModernSelect>
                      </div>

                      <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Contract Value</span>
                          <b className="text-slate-950 text-sm">{formatCompact(tender.estimatedValue)}</b>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">EMD Deposit</span>
                          <b className="text-amber-800 text-sm">{formatCompact(tender.emdAmount)}</b>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block">Deadline</span>
                          <b className="text-slate-800 font-mono text-[11px]">{tender.deadline}</b>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {linkedSite ? (
                          <button
                            type="button"
                            onClick={() =>
                              onPrefillBillFromTender({
                                clientName: tender.authority,
                                siteId: String(linkedSite.id),
                                workDesc: `RA Bill — ${tender.title}`,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                          >
                            + Raise RA Bill
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleConvertTenderToSite(tender)}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            + Convert to Site
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPrefillQuoteFromTender(tender)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer"
                        >
                          + Bid Quote
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openTenderDrawer(tender)}
                          className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          title="Inspect & Edit Tender"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {userRole === "owner" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteTender(tender.id, tender.title)}
                            className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete Tender"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* TAB 2: TENDER & CONTRACT RA BILLS                            */}
      {/* ============================================================ */}
      {subTab === "bills" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Tender Progress Bills (RA Bills, Milestones &amp; Retention)
              </h3>
              <p className="text-[11px] text-slate-500">
                Track billed work certifications, 18% GST, client TDS cuts, and collectible balances per project.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onPrefillBillFromTender({})}
              className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              + New Contract / RA Bill
            </button>
          </div>
          {contractBillingList.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No contract or RA bills logged yet. Convert an awarded tender or click &ldquo;+ New Contract / RA Bill&rdquo;.
            </div>
          ) : (
            <>
            {/* Mobile Contract Billing Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {contractBillingList.map((sale) => {
                const due = getSaleCollectibleDue(sale);
                return (
                  <div key={sale.id} className="p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-xs font-extrabold text-slate-950">{sale.invoiceNumber}</span>
                          {sale.billType && (
                            <span className="text-[10px] uppercase font-bold text-indigo-700">{sale.billType.replace("_", " ")}</span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-slate-900 truncate mt-0.5">{sale.clientName}</div>
                        <div className="text-[11px] text-slate-500 truncate">{sale.siteName}</div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                          sale.paymentStatus === "paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {sale.paymentStatus}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-1.5">
                      <span className="text-slate-600">Gross: <b className="text-slate-900 tabular-nums">₹{sale.totalAmount.toLocaleString("en-IN")}</b></span>
                      <span className="text-slate-600">Due: <b className={`tabular-nums ${due > 0 ? "text-amber-700" : "text-emerald-700"}`}>₹{due.toLocaleString("en-IN")}</b></span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {due > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenCustomerPayment({ name: sale.clientName, dueAmount: due })}
                          className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                        >
                          Collect
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedInvoiceForBill(sale)}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                  <tr>
                    <th className="px-5 py-3.5">Bill #</th>
                    <th className="px-5 py-3.5">Authority / Client &amp; Project</th>
                    <th className="px-5 py-3.5 text-right">Gross (Incl. GST)</th>
                    <th className="px-5 py-3.5 text-right">Net Collectible Due</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {contractBillingList.map((sale) => {
                    const due = getSaleCollectibleDue(sale);
                    return (
                      <tr key={sale.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono font-bold text-slate-950">
                          <div>{sale.invoiceNumber}</div>
                          {sale.billType && (
                            <span className="text-[10px] uppercase text-indigo-700">{sale.billType.replace("_", " ")}</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-slate-900">{sale.clientName}</div>
                          <div className="text-[11px] text-slate-500">{sale.siteName}</div>
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold tabular-nums">
                          ₹{sale.totalAmount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-5 py-3.5 text-right font-extrabold tabular-nums">
                          <span className={due > 0 ? "text-amber-700" : "text-emerald-700"}>
                            ₹{due.toLocaleString("en-IN")}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize border ${
                              sale.paymentStatus === "paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {sale.paymentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {due > 0 && (
                              <button
                                type="button"
                                onClick={() => onOpenCustomerPayment({ name: sale.clientName, dueAmount: due })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700 cursor-pointer"
                              >
                                Collect
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceForBill(sale)}
                              className="p-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 cursor-pointer"
                              title="Print Invoice"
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
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: EMD & GUARANTEE LEDGER                                */}
      {/* ============================================================ */}
      {subTab === "emd" && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Earnest Money Deposit (EMD) &amp; Bid Security Register</h3>
              <p className="text-[11px] text-slate-500">
                Active Locked: <b>₹{stats.activeEmdLocked.toLocaleString("en-IN")}</b> · Refundable (Rejected Bids):{" "}
                <b className="text-emerald-700">₹{stats.refundableEmd.toLocaleString("en-IN")}</b>
              </p>
            </div>
          </div>
          {filteredTenders.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No tender EMD entries to display.</div>
          ) : (
            <>
            {/* Mobile EMD Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredTenders.map((t) => (
                <div key={t.id} className="p-3.5 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-slate-900">{t.tenderNumber}</div>
                      <div className="font-bold text-sm text-slate-950 truncate">{t.authority}</div>
                      <div className="text-[11px] text-slate-500 truncate">{t.title}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-slate-950 tabular-nums">
                        ₹{t.emdAmount.toLocaleString("en-IN")}
                      </div>
                      <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold border ${TENDER_STAGE_META[t.status].cls}`}>
                        {TENDER_STAGE_META[t.status].label}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {t.status === "rejected"
                      ? "Eligible for Refund Release"
                      : t.status === "awarded"
                        ? "Convert to Performance BG"
                        : "Held Under Bid Evaluation"}
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                <tr>
                  <th className="px-5 py-3.5">Tender #</th>
                  <th className="px-5 py-3.5">Authority &amp; Project</th>
                  <th className="px-5 py-3.5 text-right">EMD Amount</th>
                  <th className="px-5 py-3.5">Bid Stage</th>
                  <th className="px-5 py-3.5">EMD Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredTenders.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono font-bold text-slate-900">{t.tenderNumber}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-slate-900">{t.authority}</div>
                      <div className="text-[11px] text-slate-500">{t.title}</div>
                    </td>
                    <td className="px-5 py-3.5 text-right font-extrabold text-slate-950 tabular-nums">
                      ₹{t.emdAmount.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${TENDER_STAGE_META[t.status].cls}`}>
                        {TENDER_STAGE_META[t.status].label}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[11px] font-semibold">
                      {t.status === "rejected"
                        ? "Eligible for Refund Release"
                        : t.status === "awarded"
                          ? "Convert to Performance BG"
                          : "Held Under Bid Evaluation"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER TENDER INSPECTOR & EDITOR DRAWER (z-[45])         */}
      {/* ============================================================ */}
      {drawerTender && editDraft && (
        <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
          <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerTenderId(null)} />
          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono font-bold text-blue-700">{drawerTender.tenderNumber}</span>
                <h2 className="font-extrabold text-slate-950 text-base mt-0.5">{drawerTender.title}</h2>
                <p className="text-xs text-slate-500">{drawerTender.authority}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerTenderId(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
              <div className="flex flex-wrap gap-1.5 font-bold">
                <button
                  type="button"
                  onClick={() => handleConvertTenderToSite(drawerTender)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                >
                  + Convert to Active Site
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const summary = `Tender ${drawerTender.tenderNumber}\nTitle: ${drawerTender.title}\nAuthority: ${drawerTender.authority}\nEstimated Value: ₹${drawerTender.estimatedValue.toLocaleString("en-IN")}\nEMD: ₹${drawerTender.emdAmount.toLocaleString("en-IN")}\nDeadline: ${drawerTender.deadline}`;
                    navigator.clipboard?.writeText(summary);
                    showToast("Copied tender brief!");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Brief</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleUpdateTender(drawerTender.id, editDraft);
                }}
                className="space-y-3"
              >
                <h3 className="font-bold text-slate-950 text-sm">Edit Tender Specifications</h3>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Tender Title *</label>
                  <input
                    type="text"
                    required
                    value={editDraft.title}
                    onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Tender / NIT # *</label>
                    <input
                      type="text"
                      required
                      value={editDraft.tenderNumber}
                      onChange={(e) => setEditDraft({ ...editDraft, tenderNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Authority / Client</label>
                    <input
                      type="text"
                      value={editDraft.authority}
                      onChange={(e) => setEditDraft({ ...editDraft, authority: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Estimated Value (INR)</label>
                    <input
                      type="number"
                      min="0"
                      value={editDraft.estimatedValue}
                      onChange={(e) => setEditDraft({ ...editDraft, estimatedValue: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">EMD Amount (INR)</label>
                    <input
                      type="number"
                      min="0"
                      value={editDraft.emdAmount}
                      onChange={(e) => setEditDraft({ ...editDraft, emdAmount: Number(e.target.value) || 0 })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Deadline</label>
                    <input
                      type="date"
                      value={editDraft.deadline}
                      onChange={(e) => setEditDraft({ ...editDraft, deadline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Stage</label>
                    <ModernSelect
                      value={editDraft.status}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, status: e.target.value as TenderUpdatePatch["status"] })
                      }
                      searchable={false}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                    >
                      <option value="draft">Draft</option>
                      <option value="submitted">Submitted</option>
                      <option value="technical_eval">Tech Eval</option>
                      <option value="awarded">Awarded</option>
                      <option value="rejected">Rejected</option>
                    </ModernSelect>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2">
                  {userRole === "owner" ? (
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteTender(drawerTender.id, drawerTender.title);
                        setDrawerTenderId(null);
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
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
