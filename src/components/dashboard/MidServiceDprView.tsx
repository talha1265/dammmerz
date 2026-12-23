"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  HardHat,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Table2,
  Trash2,
  TrendingUp,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { MockState, UserRole } from "@/lib/data/mock-db";
import { DashboardViewKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface DprEditPatch {
  date: string;
  weather: string;
  laborCount: number;
  machineryActive: string;
  workCompleted: string;
  blockers: string;
  engineerName: string;
  approvalStatus: "approved" | "pending";
}

export interface MidServiceDprViewProps {
  data: MockState;
  userRole: UserRole;
  todayIsoDate: string;
  currentDayOfMonth: number;
  activeSite: MockState["sites"][number] | null;
  onClearSiteFilter: () => void;
  getStaffDayStatus: (
    st: MockState["staff"][0],
    day: number
  ) => "present" | "half_day" | "absent" | "unmarked" | "future";
  onOpenDprModal: (siteId?: number) => void;
  handleApproveDpr: (reportId: number) => void;
  handleUpdateDpr: (reportId: number, patch: DprEditPatch) => void;
  handleDeleteDpr: (reportId: number) => void;
  handleUpdateSiteProgress: (
    siteId: number,
    nextProgress: number,
    nextStatus?: MockState["sites"][number]["status"]
  ) => void;
  onConvertBlockerToSnag: (siteId: number, siteName: string, blockerText: string) => void;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  showToast: (msg: string) => void;
}

const WEATHER_PRESETS = [
  "Clear / 28°C",
  "Sunny / Hot (36°C)",
  "Cloudy / Humid",
  "Light Rain / Wet",
  "Heavy Rain / Halted",
  "Night Shift",
] as const;

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays)).toISOString().split("T")[0];
}

function hasActiveBlocker(blockers?: string): boolean {
  const trimmed = (blockers || "").trim().toLowerCase();
  return Boolean(trimmed && trimmed !== "none" && trimmed !== "nil" && trimmed !== "no");
}

function formatDprWhatsAppText(report: MockState["dailyReports"][number], companyName?: string): string {
  return [
    `*${companyName || "Site"} — Daily Progress Report (${report.siteName})*`,
    `• Date: ${report.date} (${report.weather})`,
    `• Workforce Present: ${report.laborCount} Workers`,
    report.machineryActive && report.machineryActive !== "None"
      ? `• Machinery & Equipment: ${report.machineryActive}`
      : "",
    `• Work Completed: ${report.workCompleted}`,
    hasActiveBlocker(report.blockers) ? `• Blockers / Action Needed: ${report.blockers}` : "• Site Status: Clear (No Blockers)",
    `• Logged By: ${report.engineerName}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export const MidServiceDprView: React.FC<MidServiceDprViewProps> = ({
  data,
  userRole,
  todayIsoDate,
  currentDayOfMonth,
  activeSite,
  onClearSiteFilter,
  getStaffDayStatus,
  onOpenDprModal,
  handleApproveDpr,
  handleUpdateDpr,
  handleDeleteDpr,
  handleUpdateSiteProgress,
  onConvertBlockerToSnag,
  setActiveView,
  showToast,
}) => {
  const [viewMode, setViewMode] = useState<"feed" | "table">("feed");
  const [searchQuery, setSearchQuery] = useState("");
  const [siteFilter, setSiteFilter] = useState<string>(activeSite ? String(activeSite.id) : "all");
  const [dateScope, setDateScope] = useState<"all" | "today" | "yesterday" | "custom">("all");
  const [customDate, setCustomDate] = useState(todayIsoDate);
  const [riskFilter, setRiskFilter] = useState<"all" | "blockers" | "pending">("all");

  // Slide-over Inspector & Editor Drawer state
  const [drawerReportId, setDrawerReportId] = useState<number | null>(null);
  const [drawerMode, setDrawerMode] = useState<"view" | "edit">("view");
  const [editDraft, setEditDraft] = useState<DprEditPatch | null>(null);

  const yesterdayIsoDate = useMemo(() => shiftIsoDate(todayIsoDate, -1), [todayIsoDate]);

  useEffect(() => {
    setSiteFilter(activeSite ? String(activeSite.id) : "all");
  }, [activeSite]);

  const effectiveSiteFilter =
    siteFilter === "all" || data.sites.some((s) => String(s.id) === siteFilter) ? siteFilter : "all";

  // Site Readiness for Today
  const activeSitesStatus = useMemo(() => {
    return data.sites
      .filter((s) => s.status === "in_progress")
      .map((site) => {
        const todaysReport = data.dailyReports.find(
          (r) => (r.siteId === site.id || r.siteName === site.name) && r.date === todayIsoDate
        );
        const attendanceToday = data.staff.filter(
          (st) =>
            (st.siteId === site.id || st.siteName === site.name) &&
            getStaffDayStatus(st, currentDayOfMonth) === "present"
        ).length;
        return { site, todaysReport, attendanceToday };
      });
  }, [data.sites, data.dailyReports, data.staff, todayIsoDate, currentDayOfMonth, getStaffDayStatus]);

  // Global KPI stats
  const stats = useMemo(() => {
    const todayReports = data.dailyReports.filter((r) => r.date === todayIsoDate);
    const todayLabor = todayReports.reduce((acc, r) => acc + (r.laborCount || 0), 0);
    const totalAttendancePresent = data.staff.filter(
      (st) => getStaffDayStatus(st, currentDayOfMonth) === "present"
    ).length;
    const openBlockers = data.dailyReports.filter((r) => hasActiveBlocker(r.blockers)).length;
    const pendingApprovals = data.dailyReports.filter((r) => r.approvalStatus === "pending").length;
    const verifiedCount = data.dailyReports.length - pendingApprovals;
    const reportedActiveCount = activeSitesStatus.filter((x) => Boolean(x.todaysReport)).length;
    const compliancePct =
      activeSitesStatus.length > 0 ? Math.round((reportedActiveCount / activeSitesStatus.length) * 100) : 100;

    return {
      todayReportsCount: todayReports.length,
      reportedActiveCount,
      activeSitesCount: activeSitesStatus.length,
      compliancePct,
      todayLabor,
      totalAttendancePresent,
      openBlockers,
      pendingApprovals,
      verifiedCount,
    };
  }, [data.dailyReports, data.staff, activeSitesStatus, todayIsoDate, currentDayOfMonth, getStaffDayStatus]);

  // Filtered DPR list
  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.dailyReports.filter((r) => {
      if (effectiveSiteFilter !== "all" && String(r.siteId) !== effectiveSiteFilter) {
        const pickedSite = data.sites.find((s) => String(s.id) === effectiveSiteFilter);
        if (!pickedSite || r.siteName !== pickedSite.name) return false;
      }
      if (dateScope === "today" && r.date !== todayIsoDate) return false;
      if (dateScope === "yesterday" && r.date !== yesterdayIsoDate) return false;
      if (dateScope === "custom" && r.date !== customDate) return false;
      if (riskFilter === "blockers" && !hasActiveBlocker(r.blockers)) return false;
      if (riskFilter === "pending" && r.approvalStatus !== "pending") return false;
      if (!q) return true;
      return (
        r.siteName.toLowerCase().includes(q) ||
        r.workCompleted.toLowerCase().includes(q) ||
        (r.machineryActive || "").toLowerCase().includes(q) ||
        (r.blockers || "").toLowerCase().includes(q) ||
        r.engineerName.toLowerCase().includes(q)
      );
    });
  }, [
    data.dailyReports,
    data.sites,
    effectiveSiteFilter,
    dateScope,
    customDate,
    riskFilter,
    searchQuery,
    todayIsoDate,
    yesterdayIsoDate,
  ]);

  const drawerReport = useMemo(
    () => (drawerReportId === null ? null : data.dailyReports.find((r) => r.id === drawerReportId) || null),
    [drawerReportId, data.dailyReports]
  );

  useEffect(() => {
    if (drawerReportId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerReportId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerReportId]);

  const openReportDrawer = (report: MockState["dailyReports"][number], mode: "view" | "edit" = "view") => {
    setDrawerReportId(report.id);
    setDrawerMode(mode);
    setEditDraft({
      date: report.date,
      weather: report.weather,
      laborCount: report.laborCount,
      machineryActive: report.machineryActive || "",
      workCompleted: report.workCompleted,
      blockers: report.blockers || "",
      engineerName: report.engineerName,
      approvalStatus: report.approvalStatus,
    });
  };

  // Multi-site daily digest summary
  const buildConsolidatedDigest = () => {
    const targetList = filteredReports.length > 0 ? filteredReports.slice(0, 8) : data.dailyReports.slice(0, 8);
    if (targetList.length === 0) return "";
    const header = `*${data.businessProfile?.companyName || "Operations"} — Daily Site Progress Digest (${
      dateScope === "yesterday" ? yesterdayIsoDate : dateScope === "custom" ? customDate : todayIsoDate
    })*`;
    const body = targetList
      .map(
        (r, i) =>
          `${i + 1}. *${r.siteName}* (${r.laborCount} workers · ${r.weather})\n   Work: ${r.workCompleted}${
            hasActiveBlocker(r.blockers) ? `\n   Blocker: ${r.blockers}` : ""
          }`
      )
      .join("\n\n");
    return `${header}\n\n${body}`;
  };

  const hasFilters =
    Boolean(searchQuery.trim()) ||
    effectiveSiteFilter !== "all" ||
    dateScope !== "all" ||
    riskFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setSiteFilter("all");
    setDateScope("all");
    setRiskFilter("all");
    if (activeSite) onClearSiteFilter();
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header & Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">Daily Site Updates (DPR)</h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor daily site progress, active workforce vs roll-call, machinery utilization, and blocker escalation across projects.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeSite && (
            <button
              type="button"
              onClick={onClearSiteFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
            >
              <HardHat className="w-3.5 h-3.5" />
              <span>Site: {activeSite.name}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {data.dailyReports.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => {
                  const text = buildConsolidatedDigest();
                  if (!text) return;
                  navigator.clipboard?.writeText(text);
                  showToast("Copied consolidated DPR digest!");
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 shadow-2xs transition cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-slate-600" />
                <span>Copy Digest</span>
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(buildConsolidatedDigest())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>WhatsApp Digest</span>
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => onOpenDprModal(effectiveSiteFilter !== "all" ? Number(effectiveSiteFilter) : undefined)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-[0.98] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit DPR</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveView("ai_chat")}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold shadow-sm hover:bg-indigo-700 transition cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Field Log</span>
          </button>
        </div>
      </div>

      {/* 4-Card Operations KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Today&apos;s Compliance</span>
            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-extrabold">
              {stats.compliancePct}%
            </span>
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums">
            {stats.reportedActiveCount}{" "}
            <span className="text-xs font-bold text-slate-400">/ {stats.activeSitesCount} Active Sites</span>
          </p>
          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${stats.compliancePct}%` }} />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Today&apos;s Reported Workforce</span>
            <Users className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums mt-1">
            {stats.todayLabor} <span className="text-xs font-bold text-slate-400">Workers in DPRs</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            Roll-call marked today: <b>{stats.totalAttendancePresent}</b> Present
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRiskFilter(riskFilter === "blockers" ? "all" : "blockers")}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs flex flex-col justify-between transition cursor-pointer ${
            riskFilter === "blockers"
              ? "border-amber-400 ring-2 ring-amber-100"
              : "border-slate-200/90 hover:border-amber-300"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Active Site Blockers</span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <p className="text-xl font-extrabold text-amber-700 tabular-nums mt-1">
            {stats.openBlockers} <span className="text-xs font-bold text-slate-400">Logged Delays</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            {stats.openBlockers > 0 ? "Click to isolate blocker reports" : "All sites operating smoothly"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setRiskFilter(riskFilter === "pending" ? "all" : "pending")}
          className={`text-left bg-white p-4 rounded-2xl border shadow-xs flex flex-col justify-between transition cursor-pointer ${
            riskFilter === "pending"
              ? "border-indigo-400 ring-2 ring-indigo-100"
              : "border-slate-200/90 hover:border-indigo-300"
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Verification Status</span>
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <p className="text-xl font-extrabold text-slate-950 tabular-nums mt-1">
            {stats.verifiedCount} <span className="text-xs font-bold text-emerald-700">Verified</span>
          </p>
          <p className="text-[11px] text-slate-500 mt-1 truncate">
            {stats.pendingApprovals > 0
              ? `${stats.pendingApprovals} pending confirmation`
              : "All submitted DPRs verified"}
          </p>
        </button>
      </div>

      {/* Site Compliance Readiness Bar (Today) */}
      {activeSitesStatus.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-950">Today&apos;s Reporting Readiness ({todayIsoDate})</span>
            <span className="text-[11px] text-slate-500">
              Tap a pending site to pre-fill workforce &amp; submit DPR, or click a logged site to filter
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeSitesStatus.map(({ site, todaysReport, attendanceToday }) =>
              todaysReport ? (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => openReportDrawer(todaysReport, "view")}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{site.name}</span>
                  <span className="text-[10px] font-mono bg-white/80 px-1.5 py-0.5 rounded text-emerald-900">
                    {todaysReport.laborCount}w
                  </span>
                </button>
              ) : (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => onOpenDprModal(site.id)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold hover:bg-amber-100 transition cursor-pointer"
                >
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                  <span>+ {site.name}</span>
                  {attendanceToday > 0 && (
                    <span className="text-[10px] font-semibold text-amber-800">({attendanceToday} present)</span>
                  )}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Search, View Switcher, Date & Site Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode("feed")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === "feed" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Daily Feed ({filteredReports.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === "table" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>Summary Register</span>
              </button>
            </div>

            {/* Date Presets */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
              {(
                [
                  ["all", "All Dates"],
                  ["today", "Today"],
                  ["yesterday", "Yesterday"],
                ] as const
              ).map(([dKey, dLbl]) => (
                <button
                  key={dKey}
                  type="button"
                  onClick={() => setDateScope(dKey)}
                  className={`px-2.5 py-1.5 rounded-lg border transition cursor-pointer ${
                    dateScope === dKey
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {dLbl}
                </button>
              ))}
              <input
                type="date"
                value={customDate}
                max={todayIsoDate}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setCustomDate(e.target.value);
                  setDateScope("custom");
                }}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold focus:outline-none ${
                  dateScope === "custom" ? "border-blue-500 bg-blue-50/40 text-blue-900" : "border-slate-200 bg-white text-slate-700"
                }`}
              />
            </div>
          </div>

          {/* Site Selector + Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {data.sites.length > 0 && (
              <div className="sm:w-52">
                <ModernSelect
                  value={effectiveSiteFilter}
                  onChange={(e) => setSiteFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
                >
                  <option value="all">All Projects ({data.sites.length})</option>
                  {data.sites.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </ModernSelect>
              </div>
            )}

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search site, work, machinery or blocker..."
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
        </div>

        {/* Status / Risk Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] font-bold">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-400 font-semibold mr-1">Filter Logs:</span>
            <button
              type="button"
              onClick={() => setRiskFilter("all")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                riskFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All Reports ({data.dailyReports.length})
            </button>
            <button
              type="button"
              onClick={() => setRiskFilter("blockers")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                riskFilter === "blockers"
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              Blockers / Delays ({stats.openBlockers})
            </button>
            <button
              type="button"
              onClick={() => setRiskFilter("pending")}
              className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                riskFilter === "pending"
                  ? "bg-indigo-600 text-white"
                  : "bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100"
              }`}
            >
              Pending Verification ({stats.pendingApprovals})
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content: Empty / Feed / Comparative Register */}
      {data.dailyReports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 text-base">No Daily Progress Reports Logged Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Capture daily weather, site labor count, equipment deployed, work milestones achieved, and blockers for client reporting.
          </p>
          <button
            type="button"
            onClick={() => onOpenDprModal()}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            + Submit First DPR
          </button>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          No reports matched your current filter.{" "}
          <button type="button" onClick={resetFilters} className="text-blue-600 font-bold underline cursor-pointer">
            Reset filters
          </button>
        </div>
      ) : viewMode === "feed" ? (
        <div className="space-y-4">
          {filteredReports.map((report) => {
            const matchedSite = data.sites.find((s) => s.id === report.siteId || s.name === report.siteName);
            const blockerPresent = hasActiveBlocker(report.blockers);
            const isVerified = report.approvalStatus === "approved";
            const machineryTokens = (report.machineryActive || "")
              .split(",")
              .map((t) => t.trim())
              .filter((t) => t && t.toLowerCase() !== "none");

            const siteAttendanceToday =
              matchedSite && report.date === todayIsoDate
                ? data.staff.filter(
                    (st) =>
                      (st.siteId === matchedSite.id || st.siteName === matchedSite.name) &&
                      getStaffDayStatus(st, currentDayOfMonth) === "present"
                  ).length
                : null;

            return (
              <div
                key={report.id}
                className={`bg-white rounded-2xl border p-5 sm:p-6 shadow-xs transition hover:shadow-md ${
                  blockerPresent ? "border-amber-200/90" : "border-slate-200"
                }`}
              >
                {/* Report Top Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {matchedSite && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          {matchedSite.code}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => openReportDrawer(report, "view")}
                        className="font-extrabold text-slate-950 text-base hover:text-blue-700 transition text-left cursor-pointer"
                      >
                        {report.siteName}
                      </button>
                      {isVerified ? (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Verified ✓
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          Pending Confirmation
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Report Date: <b className="text-slate-700">{report.date}</b> · Weather:{" "}
                      <b className="text-slate-700">{report.weather}</b>
                      {matchedSite && (
                        <>
                          {" "}
                          · Project Progress: <b className="text-slate-900">{matchedSite.progressPercent}%</b>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap text-xs font-bold">
                    {!isVerified && userRole === "owner" && (
                      <button
                        type="button"
                        onClick={() => handleApproveDpr(report.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Verify DPR</span>
                      </button>
                    )}
                    {matchedSite && matchedSite.progressPercent < 100 && (
                      <button
                        type="button"
                        onClick={() => handleUpdateSiteProgress(matchedSite.id, matchedSite.progressPercent + 5)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 hover:bg-slate-200 transition cursor-pointer"
                        title="Bump project completion by +5%"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                        <span>+5% Progress</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openReportDrawer(report, "edit")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-blue-600" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openReportDrawer(report, "view")}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Sheet</span>
                    </button>
                    {userRole === "owner" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDpr(report.id)}
                        title="Delete DPR"
                        className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Structured 3-Part Operational Grid */}
                <div className="mt-4 grid md:grid-cols-12 gap-4 text-xs">
                  <div className="md:col-span-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                    <div className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                      Work Accomplished
                    </div>
                    <p className="text-slate-800 leading-relaxed">{report.workCompleted}</p>
                  </div>

                  <div className="md:col-span-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">
                        Workforce &amp; Machinery
                      </span>
                      <span className="font-extrabold text-slate-950 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                        {report.laborCount} Workers
                      </span>
                    </div>
                    {siteAttendanceToday !== null && siteAttendanceToday > 0 && (
                      <p className="text-[11px] text-slate-500">
                        Attendance Register Today: <b className="text-slate-800">{siteAttendanceToday} Present</b>
                      </p>
                    )}
                    {machineryTokens.length > 0 ? (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {machineryTokens.map((eq, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                          >
                            <Wrench className="w-2.5 h-2.5 text-slate-400" />
                            <span>{eq}</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-400">Manual work only (no heavy equipment logged)</p>
                    )}
                  </div>

                  <div
                    className={`md:col-span-3 p-3.5 rounded-xl border space-y-2 ${
                      blockerPresent
                        ? "bg-amber-50/80 border-amber-200"
                        : "bg-emerald-50/50 border-emerald-200/80"
                    }`}
                  >
                    <div className="font-bold uppercase tracking-wider text-[10px] flex items-center justify-between">
                      <span className={blockerPresent ? "text-amber-950" : "text-emerald-800"}>
                        {blockerPresent ? "Blocker / Delay" : "Site Clearance"}
                      </span>
                    </div>
                    {blockerPresent ? (
                      <>
                        <p className="text-amber-950 font-medium leading-relaxed">{report.blockers}</p>
                        <div className="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateDpr(report.id, {
                                date: report.date,
                                weather: report.weather,
                                laborCount: report.laborCount,
                                machineryActive: report.machineryActive,
                                workCompleted: report.workCompleted,
                                blockers: "",
                                engineerName: report.engineerName,
                                approvalStatus: report.approvalStatus,
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            Mark Resolved ✓
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onConvertBlockerToSnag(report.siteId, report.siteName, report.blockers)
                            }
                            className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            + Track as Snag
                          </button>
                        </div>
                      </>
                    ) : (
                      <p className="text-emerald-800 text-[11px] font-medium">
                        No site hindrances reported. Operations clear.
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Site Engineer / Reporter: <b className="text-slate-800">{report.engineerName}</b>
                  </span>
                  <div className="flex flex-wrap items-center gap-2 font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          formatDprWhatsAppText(report, data.businessProfile?.companyName)
                        );
                        showToast(`Copied DPR text for "${report.siteName}"`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Update</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        formatDprWhatsAppText(report, data.businessProfile?.companyName)
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>WhatsApp Client Update</span>
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Tabular Summary Register View */
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Mobile DPR Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredReports.map((report) => {
              const blockerPresent = hasActiveBlocker(report.blockers);
              const isVerified = report.approvalStatus === "approved";
              return (
                <div key={report.id} className="p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-950 truncate">{report.siteName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {report.date} · {report.weather} · {report.engineerName}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isVerified
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {isVerified ? "Verified" : "Pending"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 line-clamp-2">{report.workCompleted}</p>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-bold text-slate-900">{report.laborCount} workers</span>
                      {blockerPresent && (
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold truncate max-w-[140px]">
                          {report.blockers}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openReportDrawer(report, "view")}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => openReportDrawer(report, "edit")}
                        className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="px-4 py-3.5">Date &amp; Site</th>
                <th className="px-4 py-3.5">Engineer</th>
                <th className="px-4 py-3.5 text-center">Workers</th>
                <th className="px-4 py-3.5">Work Completed</th>
                <th className="px-4 py-3.5">Blockers</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredReports.map((report) => {
                const blockerPresent = hasActiveBlocker(report.blockers);
                const isVerified = report.approvalStatus === "approved";
                return (
                  <tr key={report.id} className="hover:bg-slate-50/75 transition">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-bold text-slate-950">{report.siteName}</div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {report.date} · {report.weather}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                      {report.engineerName}
                    </td>
                    <td className="px-4 py-3.5 text-center font-extrabold text-slate-950">
                      {report.laborCount}
                    </td>
                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="line-clamp-2 text-slate-700">{report.workCompleted}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px]">
                      {blockerPresent ? (
                        <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold">
                          {report.blockers}
                        </span>
                      ) : (
                        <span className="text-slate-400">Clear</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isVerified
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-800 border border-amber-200"
                        }`}
                      >
                        {isVerified ? "Verified" : "Pending"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openReportDrawer(report, "view")}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 cursor-pointer"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => openReportDrawer(report, "edit")}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>
      )}

      {/* SLIDE-OVER DPR INSPECTOR, EDITOR & PRINTABLE REPORT DRAWER (z-[45]) */}
      {drawerReport && (() => {
        const matchedSite = data.sites.find((s) => s.id === drawerReport.siteId || s.name === drawerReport.siteName);
        const siteIssuesForDate = (data.materialIssues || []).filter(
          (iss) =>
            (iss.location === drawerReport.siteName ||
              (matchedSite?.location && iss.location === matchedSite.location)) &&
            iss.date === drawerReport.date
        );
        const siteRosterForPrint = data.staff.filter(
          (st) => st.siteId === drawerReport.siteId || st.siteName === drawerReport.siteName
        );
        const waText = formatDprWhatsAppText(drawerReport, data.businessProfile?.companyName);
        const blockerActive = hasActiveBlocker(drawerReport.blockers);

        const handlePrintDprSheet = () => {
          document.body.classList.add("crm-printing-dpr");
          const cleanup = () => {
            document.body.classList.remove("crm-printing-dpr");
            window.removeEventListener("afterprint", cleanup);
          };
          window.addEventListener("afterprint", cleanup);
          setTimeout(() => {
            window.print();
            setTimeout(cleanup, 1000);
          }, 60);
        };

        const renderFormattedDprSheet = (isPrintPortal = false) => (
          <div
            className={
              isPrintPortal
                ? "bg-white text-slate-900 font-sans text-[11px] space-y-4"
                : "bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5 space-y-4 text-xs"
            }
          >
            {/* Company Letterhead Header */}
            <div className="flex items-start justify-between gap-3 pb-3.5 border-b-2 border-slate-900">
              <div className="min-w-0 space-y-0.5">
                <div className="font-extrabold text-slate-950 text-base tracking-tight uppercase">
                  {data.businessProfile?.companyName || "Dammerz Projects & Engineering"}
                </div>
                <div className="text-[11px] text-slate-600">
                  {[data.businessProfile?.city, data.businessProfile?.state].filter(Boolean).join(", ") || "India"}
                  {data.businessProfile?.phone ? ` · Ph: ${data.businessProfile.phone}` : ""}
                  {data.businessProfile?.gstin ? ` · GSTIN: ${data.businessProfile.gstin}` : ""}
                </div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700 pt-0.5">
                  Daily Site Progress &amp; Execution Sheet (DPR)
                </div>
              </div>
              <div className="text-right shrink-0 space-y-1">
                <div className="inline-block px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono text-[10px] font-extrabold">
                  {matchedSite?.code ? `${matchedSite.code}-DPR-${drawerReport.id}` : `DPR-#${drawerReport.id}`}
                </div>
                <div className="font-mono text-[11px] font-bold text-slate-900">{drawerReport.date}</div>
                <div
                  className={`inline-block px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                    drawerReport.approvalStatus === "approved"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-800 border-amber-200"
                  }`}
                >
                  {drawerReport.approvalStatus === "approved" ? "VERIFIED BY PROJECT HEAD ✓" : "PENDING OWNER VERIFICATION"}
                </div>
              </div>
            </div>

            {/* Structured Project Metadata Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div>
                <div className="text-[9.5px] font-bold uppercase text-slate-500">Project / Site</div>
                <div className="font-extrabold text-slate-950 text-xs mt-0.5">{drawerReport.siteName}</div>
                {matchedSite?.location && (
                  <div className="text-[10px] text-slate-500 truncate">{matchedSite.location}</div>
                )}
              </div>
              <div>
                <div className="text-[9.5px] font-bold uppercase text-slate-500">Client / Authority</div>
                <div className="font-bold text-slate-900 text-xs mt-0.5">
                  {matchedSite?.clientName || "Internal / Client Site"}
                </div>
                {matchedSite && (
                  <div className="text-[10px] text-emerald-700 font-semibold">
                    Progress: {matchedSite.progressPercent}% ({matchedSite.status})
                  </div>
                )}
              </div>
              <div>
                <div className="text-[9.5px] font-bold uppercase text-slate-500">Site Lead / Engineer</div>
                <div className="font-bold text-slate-900 text-xs mt-0.5">{drawerReport.engineerName}</div>
                <div className="text-[10px] text-slate-500">Weather: {drawerReport.weather}</div>
              </div>
              <div>
                <div className="text-[9.5px] font-bold uppercase text-slate-500">Manpower Deployed</div>
                <div className="font-extrabold text-slate-950 text-sm mt-0.5">{drawerReport.laborCount} Workers</div>
                <div className="text-[10px] text-slate-500">
                  {siteRosterForPrint.length > 0 ? `${siteRosterForPrint.length} Staff on Roster` : "Daily Labor Deployment"}
                </div>
              </div>
            </div>

            {/* Work Accomplished Table */}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider flex items-center justify-between">
                <span>1. Work Executed &amp; Milestone Summary</span>
                {matchedSite && <span>Overall Site Completion: {matchedSite.progressPercent}%</span>}
              </div>
              <div className="p-3.5 space-y-2 bg-white">
                <p className="text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                  {drawerReport.workCompleted}
                </p>
                {matchedSite && (
                  <div className="pt-1">
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, matchedSite.progressPercent || 0))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Machinery & Store Materials Split */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-800">
                  2. Machinery, Plant &amp; Tools Active
                </div>
                <div className="p-3 text-slate-700 leading-relaxed">
                  {drawerReport.machineryActive && drawerReport.machineryActive !== "None"
                    ? drawerReport.machineryActive
                    : "Standard hand tools only (no heavy plant deployed)."}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3 py-1.5 bg-slate-100 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-800">
                  3. Store Materials Issued ({drawerReport.date})
                </div>
                <div className="p-3 text-slate-700">
                  {siteIssuesForDate.length === 0 ? (
                    <span className="text-slate-500">No new store material issues recorded for this date.</span>
                  ) : (
                    <ul className="space-y-1">
                      {siteIssuesForDate.map((iss) => (
                        <li key={iss.id} className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-slate-800 truncate">{iss.itemName}</span>
                          <span className="font-mono font-bold text-slate-900 shrink-0">
                            {iss.quantity} {iss.unit}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>

            {/* Blockers / Hindrance & Safety / QA Box */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                className={`p-3 rounded-xl border space-y-1 ${
                  blockerActive ? "bg-amber-50 border-amber-300" : "bg-emerald-50/60 border-emerald-200"
                }`}
              >
                <div className="font-bold uppercase tracking-wider text-[10px] text-slate-900">
                  4. Site Blockers / Client Action Required
                </div>
                <p className="text-slate-800 font-medium">
                  {blockerActive ? drawerReport.blockers : "Clear — No material, drawing, or access hindrances reported."}
                </p>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div className="font-bold uppercase tracking-wider text-[10px] text-slate-900">
                  5. QA / QC &amp; Site Safety Checks
                </div>
                <div className="grid grid-cols-2 gap-1 text-[10.5px] text-slate-700 font-semibold">
                  <span>[✓] PPE &amp; Helmet Compliance</span>
                  <span>[✓] Work Area Housekeeping</span>
                  <span>[✓] BOQ / Drawing Verified</span>
                  <span>[✓] Material Quality Checked</span>
                </div>
              </div>
            </div>

            {/* Formal 3-Party Sign-Off Strip */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-300 text-center">
              <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/40">
                <div className="h-8" />
                <div className="border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-900">
                  {drawerReport.engineerName}
                </div>
                <div className="text-[9.5px] text-slate-500 uppercase">Prepared By (Site Engineer)</div>
              </div>
              <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/40">
                <div className="h-8 flex items-center justify-center text-[10px] font-bold text-emerald-700">
                  {drawerReport.approvalStatus === "approved" ? "DIGITALLY VERIFIED ✓" : ""}
                </div>
                <div className="border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-900">
                  {data.businessProfile?.ownerName || "Project Head"}
                </div>
                <div className="text-[9.5px] text-slate-500 uppercase">Checked By (Project Manager)</div>
              </div>
              <div className="p-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/40">
                <div className="h-8" />
                <div className="border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-900">
                  {matchedSite?.clientName || "Client Representative"}
                </div>
                <div className="text-[9.5px] text-slate-500 uppercase">Client / PMC Sign &amp; Stamp</div>
              </div>
            </div>
          </div>
        );

        return (
          <>
            {typeof document !== "undefined" &&
              createPortal(
                <div id="crm-dpr-print-portal" className="hidden print:block">
                  {renderFormattedDprSheet(true)}
                </div>,
                document.body
              )}

          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px] print:hidden">
            <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerReportId(null)} />
            <aside
              aria-label={`Daily Progress Report for ${drawerReport.siteName}`}
              className="relative z-10 w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80 space-y-3 shrink-0 print:hidden">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                        {matchedSite?.code || `DPR #${drawerReport.id}`}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          drawerReport.approvalStatus === "approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {drawerReport.approvalStatus === "approved" ? "Verified ✓" : "Pending Confirmation"}
                      </span>
                    </div>
                    <h2 className="font-extrabold text-slate-950 text-lg mt-1">{drawerReport.siteName}</h2>
                    <p className="text-xs text-slate-500">
                      {drawerReport.date} · Logged by {drawerReport.engineerName}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close DPR drawer"
                    onClick={() => setDrawerReportId(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex rounded-xl bg-slate-200/70 p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDrawerMode("view")}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        drawerMode === "view" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600"
                      }`}
                    >
                      Client Report Sheet
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerMode("edit")}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        drawerMode === "edit" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600"
                      }`}
                    >
                      Edit DPR Entry
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(waText)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Send className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={handlePrintDprSheet}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                    >
                      <Printer className="w-3 h-3" />
                      <span>Print A4 Sheet</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 text-xs space-y-4">
                {drawerMode === "view" ? (
                  renderFormattedDprSheet(false)
                ) : (
                  editDraft && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleUpdateDpr(drawerReport.id, editDraft);
                        setDrawerMode("view");
                      }}
                      className="space-y-3"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Report Date</label>
                          <input
                            type="date"
                            required
                            value={editDraft.date}
                            onChange={(e) => setEditDraft({ ...editDraft, date: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Weather / Shift</label>
                          <ModernSelect
                            value={editDraft.weather}
                            onChange={(e) => setEditDraft({ ...editDraft, weather: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                          >
                            {!WEATHER_PRESETS.includes(editDraft.weather as (typeof WEATHER_PRESETS)[number]) && (
                              <option value={editDraft.weather}>{editDraft.weather}</option>
                            )}
                            {WEATHER_PRESETS.map((w) => (
                              <option key={w} value={w}>
                                {w}
                              </option>
                            ))}
                          </ModernSelect>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Active Workers Count</label>
                          <input
                            type="number"
                            min="0"
                            required
                            value={editDraft.laborCount}
                            onChange={(e) => setEditDraft({ ...editDraft, laborCount: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Logged By (Engineer)</label>
                          <input
                            type="text"
                            required
                            value={editDraft.engineerName}
                            onChange={(e) => setEditDraft({ ...editDraft, engineerName: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Active Machinery &amp; Tools</label>
                        <input
                          type="text"
                          value={editDraft.machineryActive}
                          onChange={(e) => setEditDraft({ ...editDraft, machineryActive: e.target.value })}
                          placeholder="e.g. 1 Tower Crane, 2 RMC Mixers"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Work Completed Today *</label>
                        <textarea
                          rows={3}
                          required
                          value={editDraft.workCompleted}
                          onChange={(e) => setEditDraft({ ...editDraft, workCompleted: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Blockers / Delays (leave blank if resolved)</label>
                        <input
                          type="text"
                          value={editDraft.blockers}
                          onChange={(e) => setEditDraft({ ...editDraft, blockers: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>

                      {userRole === "owner" && (
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">Verification Status</label>
                          <ModernSelect
                            value={editDraft.approvalStatus}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                approvalStatus: e.target.value as "approved" | "pending",
                              })
                            }
                            className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                          >
                            <option value="approved">Owner Verified</option>
                            <option value="pending">Pending Confirmation</option>
                          </ModernSelect>
                        </div>
                      )}

                      <div className="pt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setDrawerMode("view")}
                          className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                        >
                          Save DPR Changes
                        </button>
                      </div>
                    </form>
                  )
                )}
              </div>

              {/* Drawer Sticky Footer */}
              <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0 print:hidden">
                <button
                  type="button"
                  onClick={() => setDrawerReportId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(waText);
                    showToast("Copied formatted DPR update!");
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-slate-900 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Client Update</span>
                </button>
              </div>
            </aside>
          </div>
          </>
        );
      })()}
    </div>
  );
};
