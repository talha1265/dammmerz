"use client";

import React, { memo, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  MapPin,
  Phone,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Send,
  Table2,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { MockState, UserRole, buildStaffPaymentLedger } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface StaffAttendanceSummary {
  present: number;
  half: number;
  absent: number;
  effectiveDays: number;
  daysInMonth: number;
  baseEarned: number;
  overtimePay: number;
  earnedSalary: number;
  pfDeduction: number;
  advancePaid: number;
  netPayable: number;
  salaryPaid?: number;
  balanceDue?: number;
  advanceRecoveryDue?: number;
}

export interface MidAttendanceViewProps {
  staffList: MockState["staff"];
  isProductAcc: boolean;
  userRole: UserRole;
  todayIsoDate: string;
  currentYearMonth: string;
  activeLocationLabel: string | null;
  onClearLocationFilter: () => void;
  getStaffDayStatusForDate: (
    st: MockState["staff"][0],
    dateKey: string
  ) => "present" | "half_day" | "absent" | "unmarked" | "future";
  getStaffAttendanceSummary: (st: MockState["staff"][0], yearMonth?: string) => StaffAttendanceSummary;
  handleSetStaffAttendance: (
    staffId: number,
    dateKey: string,
    status: "present" | "half_day" | "absent" | "unmarked"
  ) => void;
  handleMarkAllPresentOnDate: (scopedStaffIds: number[], dateKey: string) => void;
  handleFillUnmarkedMonthPresent: (staffId: number, yearMonth: string) => void;
  handleAddStaffAdvance: (staffId: number, delta: number, reset?: boolean) => void;
  handleAddStaffOvertime: (staffId: number, delta: number, reset?: boolean) => void;
  handleRecordStaffPayment?: (
    staffId: number,
    payload: {
      type: "salary" | "kharch" | "overtime";
      amount: number;
      paymentMode: "CASH" | "UPI" | "BANK";
      note?: string;
      date?: string;
    }
  ) => void;
  handleDeleteStaffPayment?: (staffId: number, paymentId: number) => void;
  handleDeleteStaff: (staffId: number, staffName: string) => void;
  exportStaffCSV: (yearMonth?: string) => void;
  setSelectedStaffForPayslip: React.Dispatch<React.SetStateAction<MockState["staff"][0] | null>>;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
}

type DayStatus = "present" | "half_day" | "absent" | "unmarked" | "future";
type MarkableStatus = "present" | "half_day" | "absent" | "unmarked";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"] as const;
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const OT_PRESETS = [250, 500, 1000] as const;
const ADV_PRESETS = [500, 1000, 2000, 5000] as const;

const ROLE_META: Record<
  MockState["staff"][0]["roleType"],
  { label: string; avatarCls: string; badgeCls: string }
> = {
  monthly_staff: {
    label: "Monthly Staff",
    avatarCls: "bg-indigo-100 text-indigo-800 border-indigo-200",
    badgeCls: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  daily_labor: {
    label: "Daily Wage",
    avatarCls: "bg-emerald-100 text-emerald-800 border-emerald-200",
    badgeCls: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  contractor_team: {
    label: "Contractor Crew",
    avatarCls: "bg-blue-100 text-blue-800 border-blue-200",
    badgeCls: "bg-blue-50 text-blue-700 border-blue-200",
  },
};

const DAY_STATUS_META: Record<
  DayStatus,
  {
    short: string;
    label: string;
    btnActiveCls: string;
    tileCls: string;
    miniCls: string;
    matrixCls: string;
    nextStatus: MarkableStatus;
  }
> = {
  present: {
    short: "P",
    label: "Present",
    btnActiveCls: "bg-emerald-600 text-white shadow-2xs",
    tileCls: "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100",
    miniCls: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200",
    matrixCls: "bg-emerald-100 text-emerald-800 hover:bg-emerald-200",
    nextStatus: "half_day",
  },
  half_day: {
    short: "H",
    label: "Half",
    btnActiveCls: "bg-amber-500 text-white shadow-2xs",
    tileCls: "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100",
    miniCls: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200",
    matrixCls: "bg-amber-100 text-amber-800 hover:bg-amber-200",
    nextStatus: "absent",
  },
  absent: {
    short: "A",
    label: "Absent",
    btnActiveCls: "bg-rose-600 text-white shadow-2xs",
    tileCls: "bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100",
    miniCls: "bg-rose-100 text-rose-700 border-rose-200 hover:bg-rose-200",
    matrixCls: "bg-rose-100 text-rose-700 hover:bg-rose-200",
    nextStatus: "unmarked",
  },
  unmarked: {
    short: "·",
    label: "Pending",
    btnActiveCls: "bg-slate-200 text-slate-700",
    tileCls: "bg-slate-50 border-slate-200 border-dashed text-slate-500 hover:bg-slate-100",
    miniCls: "bg-white text-slate-400 border-slate-200 border-dashed hover:bg-slate-100",
    matrixCls: "bg-slate-100 text-slate-400 hover:bg-slate-200",
    nextStatus: "present",
  },
  future: {
    short: "",
    label: "Future",
    btnActiveCls: "bg-slate-100 text-slate-300",
    tileCls: "bg-slate-50/40 border-slate-100 text-slate-300 cursor-not-allowed",
    miniCls: "bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed",
    matrixCls: "text-slate-200 cursor-not-allowed",
    nextStatus: "present",
  },
};

function parseIsoParts(iso: string, fallbackIso: string) {
  const src = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso : fallbackIso;
  const [y, m, d] = src.split("-").map(Number);
  return {
    y: y || 2026,
    m: m || 1,
    d: d || 1,
  };
}

function shiftIsoDate(iso: string, deltaDays: number, fallbackIso: string): string {
  const { y, m, d } = parseIsoParts(iso, fallbackIso);
  return new Date(Date.UTC(y, m - 1, d + deltaDays)).toISOString().split("T")[0];
}

function shiftYearMonth(ym: string, deltaMonths: number, fallbackYm: string): string {
  const src = /^\d{4}-\d{2}$/.test(ym) ? ym : fallbackYm;
  const [y, m] = src.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1 + deltaMonths, 1)).toISOString().slice(0, 7);
}

function formatMonthHuman(ym: string): string {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split("-").map(Number);
  return `${MONTH_SHORT[(m - 1 + 12) % 12]} ${y}`;
}

function formatDateHuman(iso: string, todayIso: string, yesterdayIso: string): string {
  if (iso === todayIso) return "Today";
  if (iso === yesterdayIso) return "Yesterday";
  const { y, m, d } = parseIsoParts(iso, todayIso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAY_LABELS[dt.getUTCDay()]}, ${d} ${MONTH_SHORT[(m - 1 + 12) % 12]}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatTelAndWa(phone?: string) {
  const digits = String(phone || "").replace(/\D/g, "");
  const wa = digits.length === 10 ? `91${digits}` : digits;
  return { digits, wa };
}

interface SegmentedAttendanceProps {
  status: DayStatus;
  onSelect: (next: MarkableStatus) => void;
  fullWidth?: boolean;
}

const AttendanceToggleGroup: React.FC<SegmentedAttendanceProps> = ({
  status,
  onSelect,
  fullWidth = false,
}) => {
  const choices: Array<"present" | "half_day" | "absent"> = ["present", "half_day", "absent"];
  return (
    <div
      role="group"
      aria-label="Daily attendance status"
      className={`inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-[11px] font-bold ${
        fullWidth ? "w-full grid grid-cols-3" : ""
      }`}
    >
      {choices.map((choice) => {
        const isActive = status === choice;
        const meta = DAY_STATUS_META[choice];
        return (
          <button
            key={choice}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(isActive ? "unmarked" : choice)}
            className={`${
              fullWidth ? "py-2 justify-center" : "px-2.5 py-1.5"
            } rounded-lg inline-flex items-center gap-1 transition cursor-pointer ${
              isActive ? meta.btnActiveCls : "text-slate-600 hover:text-slate-950 hover:bg-white/60"
            }`}
          >
            <span>{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
};

interface MonthRatioBarProps {
  present: number;
  half: number;
  absent: number;
  daysInMonth: number;
}

const MonthRatioBar: React.FC<MonthRatioBarProps> = ({ present, half, absent, daysInMonth }) => {
  const denom = Math.max(daysInMonth, 1);
  const pPct = Math.min(100, (present / denom) * 100);
  const hPct = Math.min(100 - pPct, (half / denom) * 100);
  const aPct = Math.min(100 - pPct - hPct, (absent / denom) * 100);
  return (
    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
      {pPct > 0 && <div className="bg-emerald-500 h-full" style={{ width: `${pPct}%` }} />}
      {hPct > 0 && <div className="bg-amber-400 h-full" style={{ width: `${hPct}%` }} />}
      {aPct > 0 && <div className="bg-rose-500 h-full" style={{ width: `${aPct}%` }} />}
    </div>
  );
};

export const MidAttendanceView: React.FC<MidAttendanceViewProps> = memo(({
  staffList,
  isProductAcc,
  userRole,
  todayIsoDate,
  currentYearMonth,
  activeLocationLabel,
  onClearLocationFilter,
  getStaffDayStatusForDate,
  getStaffAttendanceSummary,
  handleSetStaffAttendance,
  handleMarkAllPresentOnDate,
  handleFillUnmarkedMonthPresent,
  handleAddStaffAdvance,
  handleAddStaffOvertime,
  handleRecordStaffPayment,
  handleDeleteStaffPayment,
  handleDeleteStaff,
  exportStaffCSV,
  setSelectedStaffForPayslip,
  setModalOpen,
}) => {
  const [selectedDate, setSelectedDate] = useState(todayIsoDate);
  const [selectedMonth, setSelectedMonth] = useState(currentYearMonth);
  const [viewMode, setViewMode] = useState<"daily" | "matrix">("daily");
  const [searchQuery, setSearchQuery] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState<"all" | "monthly_staff" | "daily_labor" | "contractor_team">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "unmarked" | "present" | "half_day" | "absent">("all");
  const [drawerStaffId, setDrawerStaffId] = useState<number | null>(null);
  const [otInput, setOtInput] = useState("");
  const [advInput, setAdvInput] = useState("");
  const [payType, setPayType] = useState<"salary" | "kharch" | "overtime">("salary");
  const [payMode, setPayMode] = useState<"CASH" | "UPI" | "BANK">("CASH");
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payDate, setPayDate] = useState(todayIsoDate);

  const yesterdayIsoDate = useMemo(() => shiftIsoDate(todayIsoDate, -1, todayIsoDate), [todayIsoDate]);
  const selectedDateLabel = useMemo(
    () => formatDateHuman(selectedDate, todayIsoDate, yesterdayIsoDate),
    [selectedDate, todayIsoDate, yesterdayIsoDate]
  );
  const selectedMonthLabel = useMemo(() => formatMonthHuman(selectedMonth), [selectedMonth]);

  const uniqueLocations = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of staffList) {
      if (!s.siteName) continue;
      counts.set(s.siteName, (counts.get(s.siteName) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [staffList]);

  const effectiveSiteFilter =
    siteFilter === "all" || uniqueLocations.some((l) => l.name === siteFilter) ? siteFilter : "all";

  const activeMonthMeta = useMemo(() => {
    const [yrStr, moStr] = selectedMonth.split("-");
    const y = Number(yrStr) || Number(todayIsoDate.slice(0, 4));
    const m = Number(moStr) || Number(todayIsoDate.slice(5, 7));
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const firstWeekdayOffset = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    const weekdayByDay = Array.from({ length: daysInMonth }, (_, i) =>
      new Date(Date.UTC(y, m - 1, i + 1)).getUTCDay()
    );
    return { daysInMonth, firstWeekdayOffset, weekdayByDay };
  }, [selectedMonth, todayIsoDate]);

  const trailingDates = useMemo(() => {
    const dates: string[] = [];
    for (let offset = -4; offset <= 0; offset++) {
      const candidate = shiftIsoDate(selectedDate, offset, todayIsoDate);
      if (candidate <= todayIsoDate) dates.push(candidate);
    }
    return dates;
  }, [selectedDate, todayIsoDate]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffList.filter((st) => {
      if (effectiveSiteFilter !== "all" && st.siteName !== effectiveSiteFilter) return false;
      if (roleFilter !== "all" && st.roleType !== roleFilter) return false;
      if (viewMode === "daily" && statusFilter !== "all") {
        const daySt = getStaffDayStatusForDate(st, selectedDate);
        if (statusFilter === "unmarked") {
          if (daySt !== "unmarked" && daySt !== "future") return false;
        } else if (daySt !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.trade.toLowerCase().includes(q) ||
        st.siteName.toLowerCase().includes(q) ||
        (st.phone || "").toLowerCase().includes(q)
      );
    });
  }, [
    staffList,
    effectiveSiteFilter,
    roleFilter,
    viewMode,
    statusFilter,
    searchQuery,
    selectedDate,
    getStaffDayStatusForDate,
  ]);

  const unmarkedFilteredIds = useMemo(
    () =>
      filteredStaff
        .filter((st) => getStaffDayStatusForDate(st, selectedDate) === "unmarked")
        .map((st) => st.id),
    [filteredStaff, selectedDate, getStaffDayStatusForDate]
  );

  const unmarkedAllIds = useMemo(
    () =>
      staffList
        .filter((st) => getStaffDayStatusForDate(st, selectedDate) === "unmarked")
        .map((st) => st.id),
    [staffList, selectedDate, getStaffDayStatusForDate]
  );

  const stats = useMemo(() => {
    let present = 0;
    let half = 0;
    let absent = 0;
    let unmarked = 0;
    let salariedCount = 0;
    let dailyAndCrewCount = 0;
    let totalEffectiveDays = 0;
    let totalGross = 0;
    let totalOvertime = 0;
    let totalPf = 0;
    let totalAdv = 0;
    let totalPaid = 0;
    let totalDueLeft = 0;
    let totalAdvRecovery = 0;
    let totalNetPay = 0;

    for (const st of staffList) {
      const ds = getStaffDayStatusForDate(st, selectedDate);
      if (ds === "present") present += 1;
      else if (ds === "half_day") half += 1;
      else if (ds === "absent") absent += 1;
      else unmarked += 1;

      if (st.roleType === "monthly_staff") salariedCount += 1;
      else dailyAndCrewCount += 1;

      const s = getStaffAttendanceSummary(st, selectedMonth);
      const paid = st.salaryPaid || 0;
      const rawBal = s.earnedSalary - s.pfDeduction - s.advancePaid - paid;
      totalEffectiveDays += s.effectiveDays;
      totalGross += s.earnedSalary;
      totalOvertime += s.overtimePay;
      totalPf += s.pfDeduction;
      totalAdv += s.advancePaid;
      totalPaid += paid;
      totalDueLeft += Math.max(0, rawBal);
      totalAdvRecovery += Math.max(0, -rawBal);
      totalNetPay += s.netPayable;
    }

    const total = Math.max(staffList.length, 1);
    const presentPct = staffList.length > 0 ? Math.round(((present + half * 0.5) / total) * 100) : 0;

    return {
      present,
      half,
      absent,
      unmarked,
      presentPct,
      salariedCount,
      dailyAndCrewCount,
      totalEffectiveDays,
      totalGross,
      totalOvertime,
      totalPf,
      totalAdv,
      totalPaid,
      totalDueLeft,
      totalAdvRecovery,
      totalNetPay,
    };
  }, [staffList, selectedDate, selectedMonth, getStaffDayStatusForDate, getStaffAttendanceSummary]);

  const drawerList = filteredStaff.length > 0 ? filteredStaff : staffList;
  const drawerStaff = useMemo(
    () => (drawerStaffId === null ? null : staffList.find((s) => s.id === drawerStaffId) || null),
    [drawerStaffId, staffList]
  );
  const drawerIndex = drawerStaff ? drawerList.findIndex((s) => s.id === drawerStaff.id) : -1;

  useEffect(() => {
    if (drawerStaffId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerStaffId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerStaffId]);

  const openStaffDrawer = (staffId: number) => {
    setDrawerStaffId(staffId);
    setOtInput("");
    setAdvInput("");
    setPayAmount("");
    setPayNote("");
    setPayDate(todayIsoDate);
  };

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    effectiveSiteFilter !== "all" ||
    roleFilter !== "all" ||
    (viewMode === "daily" && statusFilter !== "all");

  const resetAllFilters = () => {
    setSearchQuery("");
    setSiteFilter("all");
    setRoleFilter("all");
    setStatusFilter("all");
  };

  const matrixDailyPresentCounts = useMemo(() => {
    if (viewMode !== "matrix") return [];
    return Array.from({ length: activeMonthMeta.daysInMonth }, (_, i) => {
      const dKey = `${selectedMonth}-${String(i + 1).padStart(2, "0")}`;
      let count = 0;
      for (const st of filteredStaff) {
        const s = getStaffDayStatusForDate(st, dKey);
        if (s === "present") count += 1;
        else if (s === "half_day") count += 0.5;
      }
      return count;
    });
  }, [viewMode, activeMonthMeta.daysInMonth, selectedMonth, filteredStaff, getStaffDayStatusForDate]);

  const matrixTotals = useMemo(() => {
    if (viewMode !== "matrix") return { days: 0, net: 0, advRec: 0 };
    return filteredStaff.reduce(
      (acc, st) => {
        const s = getStaffAttendanceSummary(st, selectedMonth);
        const rawBal = s.earnedSalary - s.pfDeduction - s.advancePaid - (st.salaryPaid || 0);
        acc.days += s.effectiveDays;
        acc.net += Math.max(0, rawBal);
        acc.advRec += Math.max(0, -rawBal);
        return acc;
      },
      { days: 0, net: 0, advRec: 0 }
    );
  }, [viewMode, filteredStaff, selectedMonth, getStaffAttendanceSummary]);

  return (
    <div className="space-y-4 sm:space-y-5 max-w-7xl mx-auto">
      {/* Header & Top Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
            {isProductAcc ? "Staff, Attendance & Payroll" : "Team, Labor & Attendance"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isProductAcc
              ? "Fast daily roll call, shift overtime, advances, and automated PF payroll across branches and warehouses."
              : "Track salaried engineers, daily wage workers, and contractor crews with automated PF and pro-rata payroll."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeLocationLabel && (
            <button
              type="button"
              onClick={onClearLocationFilter}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold hover:bg-blue-100 transition cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{activeLocationLabel}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {viewMode === "daily" && unmarkedFilteredIds.length > 0 && (
            <button
              type="button"
              onClick={() => handleMarkAllPresentOnDate(unmarkedFilteredIds, selectedDate)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 active:scale-[0.98] transition cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Mark {unmarkedFilteredIds.length} Unmarked Present ({selectedDateLabel})
              </span>
            </button>
          )}
          {viewMode === "daily" && filteredStaff.length > 0 && unmarkedFilteredIds.length === 0 && (
            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>All {filteredStaff.length} Marked ({selectedDateLabel})</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => exportStaffCSV(selectedMonth)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-blue-600" />
            <span>Export Payroll ({selectedMonthLabel})</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("staff")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 active:scale-[0.98] transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isProductAcc ? "Add Staff" : "Add Worker / Staff"}</span>
          </button>
        </div>
      </div>

      {staffList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
          <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 text-base">
            {isProductAcc ? "No Staff Members Registered" : "No Team Members or Crews Registered"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {isProductAcc
              ? "Add counter staff, storekeepers, delivery drivers, or unit workers to track attendance and payroll."
              : "Add site engineers, supervisors, daily wage workers, or subcontractor crews to track attendance and payroll."}
          </p>
          <button
            type="button"
            onClick={() => setModalOpen("staff")}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
          >
            + Add First Person
          </button>
        </div>
      ) : (
        <>
          {/* 4-Card Visual KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  Attendance ({selectedDateLabel})
                </span>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {stats.presentPct}% Turnout
                </span>
              </div>
              <p className="text-xl font-extrabold text-slate-950 tabular-nums">
                {stats.present} <span className="text-xs font-bold text-slate-400">/ {staffList.length} Present</span>
              </p>
              <MonthRatioBar
                present={stats.present}
                half={stats.half}
                absent={stats.absent}
                daysInMonth={staffList.length}
              />
              <p className="text-[11px] text-slate-500 truncate">
                {stats.half} Half · {stats.absent} Absent
                {stats.unmarked > 0 ? ` · ${stats.unmarked} Pending` : ""}
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Workforce &amp; Man-Days</span>
                <Users className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <p className="text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                {stats.totalEffectiveDays} <span className="text-xs font-bold text-slate-400">Days Logged</span>
              </p>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                {stats.salariedCount} Monthly · {stats.dailyAndCrewCount} Daily / Crew
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  Adjustments ({selectedMonthLabel})
                </span>
                <Clock className="w-3.5 h-3.5 text-blue-500" />
              </div>
              <div className="flex items-baseline gap-2.5 mt-1 flex-wrap">
                <span className="text-sm font-extrabold text-blue-700 tabular-nums">
                  +₹{stats.totalOvertime.toLocaleString("en-IN")} <span className="text-[10px] font-semibold">OT</span>
                </span>
                <span className="text-sm font-extrabold text-amber-700 tabular-nums">
                  -₹{stats.totalAdv.toLocaleString("en-IN")} <span className="text-[10px] font-semibold">Kharch</span>
                </span>
                <span className="text-sm font-extrabold text-emerald-700 tabular-nums">
                  -₹{stats.totalPaid.toLocaleString("en-IN")} <span className="text-[10px] font-semibold">Paid</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                Click any staff member for date-wise ledger &amp; pay
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500">
                  {stats.totalDueLeft === 0 && stats.totalAdvRecovery > 0
                    ? `Adv Left (${selectedMonthLabel})`
                    : `Balance Left (${selectedMonthLabel})`}
                </span>
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              {stats.totalDueLeft === 0 && stats.totalAdvRecovery > 0 ? (
                <p className="text-xl font-extrabold text-amber-700 mt-1 tabular-nums">
                  ₹{stats.totalAdvRecovery.toLocaleString("en-IN")}
                </p>
              ) : (
                <p className="text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                  ₹{stats.totalDueLeft.toLocaleString("en-IN")}
                </p>
              )}
              <p className="text-[11px] text-slate-500 mt-1 truncate">
                Earned ₹{stats.totalGross.toLocaleString("en-IN")} · Minus ₹{(stats.totalPf + stats.totalAdv + stats.totalPaid).toLocaleString("en-IN")}
                {stats.totalDueLeft > 0 && stats.totalAdvRecovery > 0
                  ? ` · Adv ₹${stats.totalAdvRecovery.toLocaleString("en-IN")}`
                  : ""}
              </p>
            </div>
          </div>

          {/* Pending Roll-Call Alert Strip (Only shown when unmarked entries exist in Daily view) */}
          {viewMode === "daily" && stats.unmarked > 0 && (
            <div className="bg-amber-50/90 border border-amber-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0 animate-pulse" />
                <p className="text-xs font-semibold text-amber-950">
                  <b>{stats.unmarked}</b> team member{stats.unmarked > 1 ? "s" : ""} still unmarked for{" "}
                  <b>{selectedDateLabel}</b>. Existing Absent or Half-Day entries stay safe.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStatusFilter(statusFilter === "unmarked" ? "all" : "unmarked")}
                  className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-[11px] font-bold hover:bg-amber-100 transition cursor-pointer"
                >
                  {statusFilter === "unmarked" ? "Show All Team" : `Review Pending (${stats.unmarked})`}
                </button>
                <button
                  type="button"
                  onClick={() => handleMarkAllPresentOnDate(unmarkedAllIds, selectedDate)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 transition cursor-pointer shadow-2xs"
                >
                  Mark Remaining {stats.unmarked} Present
                </button>
              </div>
            </div>
          )}

          {/* View Switcher, Date/Month Steppers, Search & Location/Role/Status Filters */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              {/* View Mode + Date/Month Stepper */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setViewMode("daily")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      viewMode === "daily" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Daily Roll Call</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("matrix")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                      viewMode === "matrix" ? "bg-white text-slate-950 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Table2 className="w-3.5 h-3.5" />
                    <span>Monthly Sheet</span>
                  </button>
                </div>

                {viewMode === "daily" ? (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(todayIsoDate);
                        setSelectedMonth(todayIsoDate.slice(0, 7));
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                        selectedDate === todayIsoDate
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(yesterdayIsoDate);
                        setSelectedMonth(yesterdayIsoDate.slice(0, 7));
                      }}
                      className={`px-2.5 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                        selectedDate === yesterdayIsoDate
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      Yesterday
                    </button>
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        aria-label="Previous day"
                        onClick={() => {
                          const prevDay = shiftIsoDate(selectedDate, -1, todayIsoDate);
                          setSelectedDate(prevDay);
                          setSelectedMonth(prevDay.slice(0, 7));
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-950 transition cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="date"
                        value={selectedDate}
                        max={todayIsoDate}
                        onChange={(e) => {
                          if (!e.target.value) return;
                          setSelectedDate(e.target.value);
                          setSelectedMonth(e.target.value.slice(0, 7));
                        }}
                        className="px-2 py-1 bg-transparent font-semibold text-slate-800 focus:outline-none text-xs"
                      />
                      <button
                        type="button"
                        aria-label="Next day"
                        disabled={selectedDate >= todayIsoDate}
                        onClick={() => {
                          const nextDay = shiftIsoDate(selectedDate, 1, todayIsoDate);
                          if (nextDay <= todayIsoDate) {
                            setSelectedDate(nextDay);
                            setSelectedMonth(nextDay.slice(0, 7));
                          }
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
                    <button
                      type="button"
                      aria-label="Previous month"
                      onClick={() => setSelectedMonth(shiftYearMonth(selectedMonth, -1, currentYearMonth))}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-950 transition cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="month"
                      value={selectedMonth}
                      max={currentYearMonth}
                      onChange={(e) => {
                        if (e.target.value) setSelectedMonth(e.target.value);
                      }}
                      className="px-2.5 py-1 bg-transparent font-bold text-slate-800 focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label="Next month"
                      disabled={selectedMonth >= currentYearMonth}
                      onClick={() => {
                        const nextMo = shiftYearMonth(selectedMonth, 1, currentYearMonth);
                        if (nextMo <= currentYearMonth) setSelectedMonth(nextMo);
                      }}
                      className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-slate-950 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Location Selector + Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {uniqueLocations.length > 1 && (
                  <div className="sm:w-52">
                    <ModernSelect
                      value={effectiveSiteFilter}
                      onChange={(e) => setSiteFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
                    >
                      <option value="all">All Locations ({staffList.length})</option>
                      {uniqueLocations.map((loc) => (
                        <option key={loc.name} value={loc.name}>
                          {loc.name} ({loc.count})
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
                    placeholder="Search name, role, site or phone..."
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

            {/* Role & Daily Status Filter Chips */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["all", `All Team (${staffList.length})`],
                    ["monthly_staff", `Monthly Staff (${stats.salariedCount})`],
                    ["daily_labor", "Daily Wage"],
                    ["contractor_team", "Contractor Crews"],
                  ] as const
                ).map(([rKey, rLabel]) => (
                  <button
                    key={rKey}
                    type="button"
                    onClick={() => setRoleFilter(rKey)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      roleFilter === rKey
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {rLabel}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {viewMode === "daily" && (
                  <>
                    <span className="text-slate-400 font-semibold mr-0.5">Day Status:</span>
                    {(
                      [
                        ["all", "All"],
                        ["unmarked", `Pending (${stats.unmarked})`],
                        ["present", `Present (${stats.present})`],
                        ["half_day", `Half (${stats.half})`],
                        ["absent", `Absent (${stats.absent})`],
                      ] as const
                    ).map(([sKey, sLabel]) => (
                      <button
                        key={sKey}
                        type="button"
                        onClick={() => setStatusFilter(sKey)}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                          statusFilter === sKey
                            ? "bg-blue-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {sLabel}
                      </button>
                    ))}
                  </>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 transition cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* VIEW MODE 1: RESPONSIVE DAILY ROLL CALL (Mobile Cards + Desktop Table) */}
          {viewMode === "daily" ? (
            filteredStaff.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-xs text-slate-500 shadow-xs">
                No team members match your current filters.{" "}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-blue-600 font-bold underline cursor-pointer"
                >
                  Reset all filters
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Touch-Friendly Card Deck */}
                <div className="md:hidden space-y-3">
                  {filteredStaff.map((st) => {
                    const summary = getStaffAttendanceSummary(st, selectedMonth);
                    const dayStatus = getStaffDayStatusForDate(st, selectedDate);
                    const roleInfo = ROLE_META[st.roleType];
                    const { digits } = formatTelAndWa(st.phone);
                    return (
                      <div
                        key={st.id}
                        className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => openStaffDrawer(st.id)}
                            className="flex items-center gap-3 text-left min-w-0 cursor-pointer"
                          >
                            <div
                              className={`w-10 h-10 rounded-xl border font-extrabold text-xs flex items-center justify-center shrink-0 ${roleInfo.avatarCls}`}
                            >
                              {getInitials(st.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-bold text-slate-950 text-sm truncate">{st.name}</div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {st.trade} · {st.siteName}
                              </div>
                            </div>
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {digits && (
                              <a
                                href={`tel:${digits}`}
                                aria-label={`Call ${st.name}`}
                                className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedStaffForPayslip(st)}
                              aria-label={`Open payslip for ${st.name}`}
                              className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Large Touch Attendance Selector */}
                        <AttendanceToggleGroup
                          status={dayStatus}
                          onSelect={(next) => handleSetStaffAttendance(st.id, selectedDate, next)}
                          fullWidth
                        />

                        {/* Quick 5-Day Mini Strip + Pay Info */}
                        <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                          <div className="flex items-center gap-1">
                            {trailingDates.map((dKey) => {
                              const s = getStaffDayStatusForDate(st, dKey);
                              const meta = DAY_STATUS_META[s];
                              return (
                                <button
                                  key={dKey}
                                  type="button"
                                  title={`${dKey}: ${meta.label} (tap to cycle)`}
                                  onClick={() => handleSetStaffAttendance(st.id, dKey, meta.nextStatus)}
                                  className={`w-7 h-7 rounded-lg border text-[10px] font-extrabold flex flex-col items-center justify-center leading-none ${
                                    dKey === selectedDate ? "ring-2 ring-slate-900/20" : ""
                                  } ${meta.miniCls}`}
                                >
                                  <span className="text-[8px] opacity-70">{Number(dKey.slice(8, 10))}</span>
                                  <span>{meta.short}</span>
                                </button>
                              );
                            })}
                          </div>

                          {(() => {
                            const rawBal =
                              summary.earnedSalary -
                              summary.pfDeduction -
                              summary.advancePaid -
                              (st.salaryPaid || 0);
                            return (
                              <div className="text-right">
                                <div
                                  className={`font-extrabold text-sm tabular-nums ${
                                    rawBal < 0 ? "text-amber-700" : "text-slate-950"
                                  }`}
                                >
                                  ₹{Math.abs(rawBal).toLocaleString("en-IN")}
                                  {rawBal < 0 && (
                                    <span className="text-[9px] font-bold ml-1 uppercase">Adv Due</span>
                                  )}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {summary.effectiveDays}/{summary.daysInMonth}d
                                  {summary.advancePaid > 0 ? ` · Kharch ₹${summary.advancePaid.toLocaleString("en-IN")}` : ""}
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => openStaffDrawer(st.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900"
                          >
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Calendar, OT &amp; Advance →</span>
                          </button>
                          {userRole === "owner" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteStaff(st.id, st.name)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                              title="Remove staff member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Uncluttered 5-Column Roster Table */}
                <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                      <tr>
                        <th className="px-5 py-3.5">Employee &amp; Location</th>
                        <th className="px-5 py-3.5">
                          Roll Call ({selectedDateLabel}) &amp; 5-Day Quick Fix
                        </th>
                        <th className="px-5 py-3.5">{selectedMonthLabel} Progress</th>
                        <th className="px-5 py-3.5">Rate &amp; Net Payable</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredStaff.map((st) => {
                        const summary = getStaffAttendanceSummary(st, selectedMonth);
                        const dayStatus = getStaffDayStatusForDate(st, selectedDate);
                        const roleInfo = ROLE_META[st.roleType];
                        const { digits } = formatTelAndWa(st.phone);
                        const isDrawerActive = drawerStaff?.id === st.id;

                        return (
                          <tr
                            key={st.id}
                            className={`hover:bg-slate-50/75 transition ${
                              isDrawerActive ? "bg-blue-50/40" : ""
                            }`}
                          >
                            <td className="px-5 py-3.5">
                              <div className="flex items-start gap-3">
                                <button
                                  type="button"
                                  onClick={() => openStaffDrawer(st.id)}
                                  className={`w-9 h-9 rounded-xl border font-extrabold text-[11px] flex items-center justify-center shrink-0 cursor-pointer hover:opacity-90 ${roleInfo.avatarCls}`}
                                  title="Open calendar & payroll drawer"
                                >
                                  {getInitials(st.name)}
                                </button>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => openStaffDrawer(st.id)}
                                    className="font-bold text-slate-950 hover:text-blue-700 transition text-left cursor-pointer"
                                  >
                                    {st.name}
                                  </button>
                                  <div className="text-[11px] text-slate-500 mt-0.5">
                                    {st.trade} · <span className="text-slate-700 font-medium">{st.siteName}</span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                                    <span
                                      className={`text-[10px] px-1.5 py-0.5 rounded border font-semibold ${roleInfo.badgeCls}`}
                                    >
                                      {roleInfo.label}
                                    </span>
                                    {digits && (
                                      <a
                                        href={`tel:${digits}`}
                                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-blue-700"
                                      >
                                        <Phone className="w-2.5 h-2.5" />
                                        {st.phone}
                                      </a>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-3.5">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <AttendanceToggleGroup
                                    status={dayStatus}
                                    onSelect={(next) => handleSetStaffAttendance(st.id, selectedDate, next)}
                                  />
                                  {dayStatus === "unmarked" && (
                                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md">
                                      Pending
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] text-slate-400 mr-1 font-medium">5-Day:</span>
                                  {trailingDates.map((dKey) => {
                                    const s = getStaffDayStatusForDate(st, dKey);
                                    const meta = DAY_STATUS_META[s];
                                    return (
                                      <button
                                        key={dKey}
                                        type="button"
                                        title={`${dKey}: ${meta.label} (click to cycle)`}
                                        onClick={() => handleSetStaffAttendance(st.id, dKey, meta.nextStatus)}
                                        className={`w-6 h-6 rounded-md border text-[9px] font-extrabold flex flex-col items-center justify-center leading-none cursor-pointer transition ${
                                          dKey === selectedDate ? "ring-1 ring-slate-900" : ""
                                        } ${meta.miniCls}`}
                                      >
                                        <span className="text-[7px] opacity-65">{Number(dKey.slice(8, 10))}</span>
                                        <span>{meta.short}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </td>

                            <td className="px-5 py-3.5 min-w-[165px]">
                              <button
                                type="button"
                                onClick={() => openStaffDrawer(st.id)}
                                className="w-full text-left p-2 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-blue-50/60 hover:border-blue-200 transition space-y-1.5 cursor-pointer"
                              >
                                <div className="flex items-center justify-between text-[11px] font-bold text-slate-900">
                                  <span className="font-mono">
                                    {summary.effectiveDays} / {summary.daysInMonth} d
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-semibold">
                                    {summary.present}P · {summary.half}H · {summary.absent}A
                                  </span>
                                </div>
                                <MonthRatioBar
                                  present={summary.present}
                                  half={summary.half}
                                  absent={summary.absent}
                                  daysInMonth={summary.daysInMonth}
                                />
                              </button>
                            </td>

                            <td className="px-5 py-3.5">
                              {(() => {
                                const rawBal =
                                  summary.earnedSalary -
                                  summary.pfDeduction -
                                  summary.advancePaid -
                                  (st.salaryPaid || 0);
                                return (
                                  <div
                                    className={`font-extrabold text-sm tabular-nums ${
                                      rawBal < 0 ? "text-amber-700" : "text-slate-950"
                                    }`}
                                  >
                                    ₹{Math.abs(rawBal).toLocaleString("en-IN")}
                                    <span
                                      className={`text-[10px] font-semibold ml-1 ${
                                        rawBal < 0 ? "text-amber-700" : "text-emerald-700"
                                      }`}
                                    >
                                      {rawBal < 0 ? "Adv Due" : "Due"}
                                    </span>
                                  </div>
                                );
                              })()}
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                Rate:{" "}
                                <b className="text-slate-700">
                                  {st.dailyWage
                                    ? `₹${st.dailyWage.toLocaleString("en-IN")}/day`
                                    : `₹${(st.monthlySalary || 0).toLocaleString("en-IN")}/mo`}
                                </b>
                              </div>
                              {(summary.overtimePay > 0 || summary.pfDeduction > 0 || summary.advancePaid > 0 || (st.salaryPaid || 0) > 0) && (
                                <div className="flex flex-wrap gap-1 mt-1 text-[10px] font-semibold">
                                  {summary.overtimePay > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                                      +OT ₹{summary.overtimePay.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                  {summary.pfDeduction > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">
                                      PF -₹{summary.pfDeduction.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                  {summary.advancePaid > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800">
                                      Kharch -₹{summary.advancePaid.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                  {(st.salaryPaid || 0) > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                      Paid -₹{(st.salaryPaid || 0).toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>

                            <td className="px-5 py-3.5 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openStaffDrawer(st.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200 transition cursor-pointer"
                                  title="Open monthly calendar, overtime & advance drawer"
                                >
                                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Calendar &amp; Pay</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffForPayslip(st)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                                  title="Print or send WhatsApp payslip"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Payslip</span>
                                </button>
                                {userRole === "owner" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteStaff(st.id, st.name)}
                                    title="Remove staff member"
                                    className="p-1.5 rounded-xl border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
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
            )
          ) : (
            /* VIEW MODE 2: SUNDAY-AWARE FULL-MONTH MUSTER ROLL SHEET */
            <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/90">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    Monthly Muster Roll Sheet — {selectedMonthLabel}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Click any day cell to cycle Present (P) → Half (H) → Absent (A). Click any employee name for Calendar &amp; Payroll Adjustments.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">P = Present</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">H = Half Day</span>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700">A = Absent</span>
                  <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">Shaded = Sunday</span>
                </div>
              </div>

              {filteredStaff.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500">
                  No team members match your filters.{" "}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-blue-600 font-bold underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </div>
              ) : (
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="px-3 py-2.5 sticky left-0 bg-slate-50 z-10 min-w-[170px] border-r border-slate-200">
                        Employee / Crew
                      </th>
                      {activeMonthMeta.weekdayByDay.map((wd, idx) => {
                        const d = idx + 1;
                        const dKey = `${selectedMonth}-${String(d).padStart(2, "0")}`;
                        const isSunday = wd === 0;
                        const isToday = dKey === todayIsoDate;
                        return (
                          <th
                            key={d}
                            className={`px-1 py-2 text-center min-w-[28px] ${
                              isToday
                                ? "bg-blue-100/80 text-blue-900"
                                : isSunday
                                  ? "bg-slate-200/60 text-slate-600"
                                  : ""
                            }`}
                          >
                            <div className="text-[8px] font-bold leading-none opacity-75">{WEEKDAY_SHORT[wd]}</div>
                            <div className="mt-0.5 leading-none">{d}</div>
                          </th>
                        );
                      })}
                      <th className="px-3 py-2.5 text-center border-l border-slate-200">Days</th>
                      <th className="px-3 py-2.5 text-right">Net Pay</th>
                      <th className="px-3 py-2.5 text-right">Quick</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStaff.map((st) => {
                      const summary = getStaffAttendanceSummary(st, selectedMonth);
                      return (
                        <tr key={st.id} className="hover:bg-slate-50/70">
                          <td className="px-3 py-2 sticky left-0 bg-white z-10 border-r border-slate-200">
                            <button
                              type="button"
                              onClick={() => openStaffDrawer(st.id)}
                              className="text-left group cursor-pointer block max-w-[165px]"
                            >
                              <div className="font-bold text-slate-950 group-hover:text-blue-700 truncate">
                                {st.name}
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                {st.trade} · {st.siteName}
                              </div>
                            </button>
                          </td>
                          {activeMonthMeta.weekdayByDay.map((wd, idx) => {
                            const d = idx + 1;
                            const dKey = `${selectedMonth}-${String(d).padStart(2, "0")}`;
                            const status = getStaffDayStatusForDate(st, dKey);
                            const meta = DAY_STATUS_META[status];
                            const isFuture = status === "future";
                            const isSunday = wd === 0;
                            const isToday = dKey === todayIsoDate;
                            return (
                              <td
                                key={d}
                                className={`px-0.5 py-1.5 text-center ${
                                  isToday ? "bg-blue-50/70" : isSunday ? "bg-slate-100/70" : ""
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={isFuture}
                                  onClick={() => handleSetStaffAttendance(st.id, dKey, meta.nextStatus)}
                                  className={`w-6 h-6 rounded text-[10px] font-extrabold transition ${
                                    isFuture ? "" : "cursor-pointer"
                                  } ${meta.matrixCls}`}
                                  title={`${st.name} · ${dKey}: ${meta.label}`}
                                >
                                  {meta.short}
                                </button>
                              </td>
                            );
                          })}
                          <td className="px-3 py-2 text-center font-mono font-bold text-slate-900 border-l border-slate-200">
                            {summary.effectiveDays}
                          </td>
                          {(() => {
                            const rawBal =
                              summary.earnedSalary -
                              summary.pfDeduction -
                              summary.advancePaid -
                              (st.salaryPaid || 0);
                            return (
                              <td
                                className={`px-3 py-2 text-right font-extrabold tabular-nums whitespace-nowrap ${
                                  rawBal < 0 ? "text-amber-700" : "text-emerald-700"
                                }`}
                              >
                                {rawBal < 0
                                  ? `Adv ₹${Math.abs(rawBal).toLocaleString("en-IN")}`
                                  : `₹${rawBal.toLocaleString("en-IN")}`}
                              </td>
                            );
                          })()}
                          <td className="px-3 py-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleFillUnmarkedMonthPresent(st.id, selectedMonth)}
                                className="p-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                                title="Fill unmarked past days present"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedStaffForPayslip(st)}
                                className="p-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                title="Print or send WhatsApp payslip"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-700">
                    <tr>
                      <td className="px-3 py-2.5 sticky left-0 bg-slate-50 z-10 border-r border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                        Daily Team Total ({filteredStaff.length})
                      </td>
                      {matrixDailyPresentCounts.map((cnt, idx) => (
                        <td key={idx} className="px-0.5 py-2.5 text-center text-[10px] tabular-nums text-slate-600">
                          {cnt > 0 ? cnt : "·"}
                        </td>
                      ))}
                      <td className="px-3 py-2.5 text-center font-mono text-slate-950 border-l border-slate-200">
                        {matrixTotals.days}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold tabular-nums whitespace-nowrap">
                        {matrixTotals.net === 0 && matrixTotals.advRec > 0 ? (
                          <span className="text-amber-700">Adv ₹{matrixTotals.advRec.toLocaleString("en-IN")}</span>
                        ) : (
                          <span className="text-emerald-700">₹{matrixTotals.net.toLocaleString("en-IN")}</span>
                        )}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              )}
            </div>
          )}
        </>
      )}

      {/* Slide-Over Staff Calendar, Overtime, Advance & Payroll Drawer */}
      {drawerStaff && (() => {
        const calSummary = getStaffAttendanceSummary(drawerStaff, selectedMonth);
        const roleInfo = ROLE_META[drawerStaff.roleType];
        const { digits, wa } = formatTelAndWa(drawerStaff.phone);
        const canPrevStaff = drawerIndex > 0;
        const canNextStaff = drawerIndex >= 0 && drawerIndex < drawerList.length - 1;

        return (
          <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
            <div
              className="fixed inset-0"
              aria-hidden="true"
              onClick={() => setDrawerStaffId(null)}
            />
            <aside
              aria-label={`Attendance and payroll details for ${drawerStaff.name}`}
              className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3 shrink-0 bg-slate-50/70">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <button
                      type="button"
                      disabled={!canPrevStaff}
                      onClick={() => canPrevStaff && setDrawerStaffId(drawerList[drawerIndex - 1].id)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title="Previous team member"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <ModernSelect
                        value={drawerStaff.id}
                        onChange={(e) => openStaffDrawer(Number(e.target.value))}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900"
                      >
                        {drawerList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.trade})
                          </option>
                        ))}
                      </ModernSelect>
                    </div>
                    <button
                      type="button"
                      disabled={!canNextStaff}
                      onClick={() => canNextStaff && setDrawerStaffId(drawerList[drawerIndex + 1].id)}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      title="Next team member"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label="Close drawer"
                    onClick={() => setDrawerStaffId(null)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl border font-extrabold text-sm flex items-center justify-center shrink-0 ${roleInfo.avatarCls}`}
                    >
                      {getInitials(drawerStaff.name)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-extrabold text-slate-950 text-base truncate">{drawerStaff.name}</h2>
                      <p className="text-xs text-slate-500 truncate">
                        {drawerStaff.trade} · {drawerStaff.siteName}
                      </p>
                      <span
                        className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded border font-semibold ${roleInfo.badgeCls}`}
                      >
                        {roleInfo.label} ·{" "}
                        {drawerStaff.dailyWage
                          ? `₹${drawerStaff.dailyWage.toLocaleString("en-IN")}/day`
                          : `₹${(drawerStaff.monthlySalary || 0).toLocaleString("en-IN")}/mo`}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {digits && (
                      <a
                        href={`tel:${digits}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-[11px] font-bold hover:bg-slate-100"
                      >
                        <Phone className="w-3 h-3 text-blue-600" />
                        <span>Call</span>
                      </a>
                    )}
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold hover:bg-emerald-100"
                      >
                        <Send className="w-3 h-3" />
                        <span>Chat</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                {/* Interactive Real-Weekday Month Calendar */}
                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs">
                      <button
                        type="button"
                        aria-label="Previous calendar month"
                        onClick={() => setSelectedMonth(shiftYearMonth(selectedMonth, -1, currentYearMonth))}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-white cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 font-extrabold text-slate-900">{selectedMonthLabel}</span>
                      <button
                        type="button"
                        aria-label="Next calendar month"
                        disabled={selectedMonth >= currentYearMonth}
                        onClick={() => {
                          const nextMo = shiftYearMonth(selectedMonth, 1, currentYearMonth);
                          if (nextMo <= currentYearMonth) setSelectedMonth(nextMo);
                        }}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-white disabled:opacity-35 cursor-pointer"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleFillUnmarkedMonthPresent(drawerStaff.id, selectedMonth)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold hover:bg-blue-100 transition cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Fill Unmarked Past Days Present</span>
                    </button>
                  </div>

                  {/* 4 Month Metrics */}
                  <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-emerald-700 font-semibold">Present</div>
                      <div className="text-base font-extrabold text-emerald-950">{calSummary.present}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-amber-700 font-semibold">Half Day</div>
                      <div className="text-base font-extrabold text-amber-950">{calSummary.half}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                      <div className="text-rose-700 font-semibold">Absent</div>
                      <div className="text-base font-extrabold text-rose-950">{calSummary.absent}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900 text-white">
                      <div className="text-slate-300 font-semibold">Effective</div>
                      <div className="text-base font-extrabold text-emerald-400">
                        {calSummary.effectiveDays}d
                      </div>
                    </div>
                  </div>

                  {/* Weekday Calendar Grid */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {WEEKDAY_LABELS.map((w) => (
                        <div key={w}>{w}</div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1.5">
                      {Array.from({ length: activeMonthMeta.firstWeekdayOffset }, (_, i) => (
                        <div key={`empty-${i}`} className="h-12 rounded-xl bg-slate-50/40" />
                      ))}
                      {Array.from({ length: activeMonthMeta.daysInMonth }, (_, idx) => idx + 1).map((dayNum) => {
                        const dateKey = `${selectedMonth}-${String(dayNum).padStart(2, "0")}`;
                        const status = getStaffDayStatusForDate(drawerStaff, dateKey);
                        const meta = DAY_STATUS_META[status];
                        const isToday = dateKey === todayIsoDate;
                        const isFuture = status === "future";
                        return (
                          <button
                            key={dayNum}
                            type="button"
                            disabled={isFuture}
                            onClick={() => handleSetStaffAttendance(drawerStaff.id, dateKey, meta.nextStatus)}
                            className={`h-12 rounded-xl border text-center transition flex flex-col items-center justify-center ${
                              isToday ? "ring-2 ring-blue-500 ring-offset-1" : ""
                            } ${isFuture ? "" : "cursor-pointer"} ${meta.tileCls}`}
                          >
                            <span className="text-[11px] font-bold leading-none">{dayNum}</span>
                            <span className="text-[10px] font-extrabold uppercase mt-1 leading-none">
                              {meta.short || "—"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-400 text-center pt-1">
                      Tap any past or today cell to cycle Present (P) → Half (H) → Absent (A)
                    </p>
                  </div>
                </section>

                {/* Overtime & Salary Advance Quick-Adjust Cards */}
                <section className="grid sm:grid-cols-2 gap-3">
                  {/* Overtime Card */}
                  <div className="p-3.5 rounded-2xl border border-blue-200/80 bg-blue-50/40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-blue-950">Overtime Allowance</span>
                      {(drawerStaff.overtimePay || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => handleAddStaffOvertime(drawerStaff.id, 0, true)}
                          className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <p className="text-lg font-extrabold text-blue-700 tabular-nums">
                      +₹{(drawerStaff.overtimePay || 0).toLocaleString("en-IN")}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {OT_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => handleAddStaffOvertime(drawerStaff.id, amt)}
                          className="px-2 py-1 rounded-lg bg-white border border-blue-200 text-blue-800 text-[10px] font-bold hover:bg-blue-100 transition cursor-pointer"
                        >
                          +₹{amt}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        placeholder="Custom ₹"
                        value={otInput}
                        onChange={(e) => setOtInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.abs(Number(otInput) || 0);
                          if (amt > 0) {
                            handleAddStaffOvertime(drawerStaff.id, amt);
                            setOtInput("");
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700 shrink-0 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Advance Card */}
                  <div className="p-3.5 rounded-2xl border border-amber-200/80 bg-amber-50/40 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-amber-950">Salary / Wage Advance</span>
                      {(drawerStaff.advancePaid || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => handleAddStaffAdvance(drawerStaff.id, 0, true)}
                          className="text-[10px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <p className="text-lg font-extrabold text-amber-700 tabular-nums">
                      -₹{(drawerStaff.advancePaid || 0).toLocaleString("en-IN")}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {ADV_PRESETS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => handleAddStaffAdvance(drawerStaff.id, amt)}
                          className="px-2 py-1 rounded-lg bg-white border border-amber-200 text-amber-900 text-[10px] font-bold hover:bg-amber-100 transition cursor-pointer"
                        >
                          +₹{amt}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="1"
                        placeholder="Custom ₹"
                        value={advInput}
                        onChange={(e) => setAdvInput(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-amber-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-600"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.abs(Number(advInput) || 0);
                          if (amt > 0) {
                            handleAddStaffAdvance(drawerStaff.id, amt);
                            setAdvInput("");
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 shrink-0 cursor-pointer"
                      >
                        Record
                      </button>
                    </div>
                  </div>
                </section>

                {/* Salary Payout & Kharch Quick Entry + History */}
                {handleRecordStaffPayment && (
                  <section className="p-4 rounded-2xl border border-emerald-200/80 bg-emerald-50/40 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-emerald-950 block">Record Salary / Kharch Payment</span>
                        {(() => {
                          const rawBal =
                            calSummary.earnedSalary -
                            calSummary.pfDeduction -
                            calSummary.advancePaid -
                            (drawerStaff.salaryPaid || 0);
                          return (
                            <span className="text-[11px] text-emerald-800">
                              Paid so far: <b>₹{(drawerStaff.salaryPaid || 0).toLocaleString("en-IN")}</b> ·{" "}
                              {rawBal < 0 ? (
                                <span className="text-amber-800 font-bold">
                                  Advance Due (Recoverable): ₹{Math.abs(rawBal).toLocaleString("en-IN")}
                                </span>
                              ) : (
                                <>
                                  Balance Due: <b>₹{rawBal.toLocaleString("en-IN")}</b>
                                </>
                              )}
                            </span>
                          );
                        })()}
                      </div>
                      {Math.max(0, calSummary.netPayable - (drawerStaff.salaryPaid || 0)) > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const rem = Math.max(0, calSummary.netPayable - (drawerStaff.salaryPaid || 0));
                            setPayType("salary");
                            setPayAmount(String(rem));
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 shrink-0 cursor-pointer"
                        >
                          Fill Balance
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-emerald-200 text-[11px] font-bold">
                      {(
                        [
                          ["salary", "Salary Pay"],
                          ["kharch", "Kharch / Adv"],
                          ["overtime", "Overtime"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setPayType(k)}
                          className={`py-1.5 rounded-lg transition cursor-pointer ${
                            payType === k ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="number"
                        min="1"
                        placeholder="₹ Amount"
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <select
                        value={payMode}
                        onChange={(e) => setPayMode(e.target.value as "CASH" | "UPI" | "BANK")}
                        className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                      >
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="BANK">Bank</option>
                      </select>
                      <input
                        type="date"
                        value={payDate}
                        max={todayIsoDate}
                        onChange={(e) => setPayDate(e.target.value || todayIsoDate)}
                        className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-semibold text-slate-700"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                      <input
                        type="text"
                        placeholder="Note (e.g. Hafta kharch, Dec salary)"
                        value={payNote}
                        onChange={(e) => setPayNote(e.target.value)}
                        className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-medium"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const amt = Math.abs(Number(payAmount) || 0);
                          if (amt <= 0) return;
                          handleRecordStaffPayment(drawerStaff.id, {
                            type: payType,
                            amount: amt,
                            paymentMode: payMode,
                            note: payNote.trim(),
                            date: payDate,
                          });
                          setPayAmount("");
                          setPayNote("");
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shrink-0 cursor-pointer"
                      >
                        Save Pay
                      </button>
                    </div>

                    {(() => {
                      const drawerLedger = buildStaffPaymentLedger(drawerStaff, calSummary);
                      if (drawerLedger.entries.length === 0) return null;
                      return (
                        <div className="pt-2 border-t border-emerald-200/70 space-y-1.5 max-h-48 overflow-y-auto">
                          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                            <span>Date-Wise Kharch &amp; Salary Ledger</span>
                            <span>Minus / Left</span>
                          </div>
                          {drawerLedger.entries.map((entry) => (
                            <div
                              key={entry.id}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-100 text-[11px]"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                                    {entry.formattedDate}
                                  </span>
                                  <span
                                    className={`font-extrabold ${
                                      entry.effectSign === "+"
                                        ? "text-blue-700"
                                        : entry.type === "kharch"
                                          ? "text-amber-700"
                                          : "text-emerald-700"
                                    }`}
                                  >
                                    {entry.effectSign}₹{entry.amount.toLocaleString("en-IN")}
                                  </span>
                                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                    {entry.type === "kharch" ? "Kharch" : entry.type === "overtime" ? "OT" : "Salary"}
                                  </span>
                                  <span className="text-[10px] text-slate-400">{entry.paymentMode}</span>
                                </div>
                                {entry.note && (
                                  <p className="text-[10px] text-slate-500 truncate mt-0.5">{entry.note}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`text-[10px] font-extrabold tabular-nums ${
                                    entry.runningLeftAfter < 0 ? "text-rose-700" : "text-slate-700"
                                  }`}
                                >
                                  {entry.runningLeftAfter < 0
                                    ? `Adv ₹${Math.abs(entry.runningLeftAfter).toLocaleString("en-IN")}`
                                    : `Left ₹${entry.runningLeftAfter.toLocaleString("en-IN")}`}
                                </span>
                                {userRole === "owner" && handleDeleteStaffPayment && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteStaffPayment(drawerStaff.id, entry.id)}
                                    className="p-1 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                                    title="Remove payment entry"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </section>
                )}

                {/* Live Payroll Calculation Receipt */}
                <section className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2 text-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Payroll Summary ({selectedMonthLabel})
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Base Earned ({calSummary.effectiveDays} / {calSummary.daysInMonth} days)</span>
                    <span className="font-semibold">₹{calSummary.baseEarned.toLocaleString("en-IN")}</span>
                  </div>
                  {calSummary.overtimePay > 0 && (
                    <div className="flex justify-between text-blue-700">
                      <span>Overtime Allowance</span>
                      <span className="font-semibold">+₹{calSummary.overtimePay.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {calSummary.pfDeduction > 0 && (
                    <div className="flex justify-between text-rose-600">
                      <span>Employee PF (12% of Basic)</span>
                      <span className="font-semibold">-₹{calSummary.pfDeduction.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {calSummary.advancePaid > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span>Advance Deducted</span>
                      <span className="font-semibold">-₹{calSummary.advancePaid.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline">
                    <span className="font-bold text-slate-900">Net Take-Home Payable</span>
                    <span className="text-lg font-extrabold text-emerald-700 tabular-nums">
                      ₹{calSummary.netPayable.toLocaleString("en-IN")}
                    </span>
                  </div>
                  {(drawerStaff.salaryPaid || 0) > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Already Paid (Salary Payouts)</span>
                      <span className="font-semibold">-₹{(drawerStaff.salaryPaid || 0).toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  {(() => {
                    const rawBal =
                      calSummary.earnedSalary -
                      calSummary.pfDeduction -
                      calSummary.advancePaid -
                      (drawerStaff.salaryPaid || 0);
                    return (
                      <div className="pt-1 border-t border-slate-200 flex justify-between items-baseline">
                        <span className="font-bold text-slate-900">
                          {rawBal < 0 ? "Advance / Kharch Due (Recoverable)" : "Remaining Balance Due"}
                        </span>
                        <span
                          className={`text-base font-extrabold tabular-nums ${
                            rawBal < 0 ? "text-amber-700" : "text-slate-950"
                          }`}
                        >
                          ₹{Math.abs(rawBal).toLocaleString("en-IN")}
                        </span>
                      </div>
                    );
                  })()}
                </section>
              </div>

              {/* Sticky Footer */}
              <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDrawerStaffId(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedStaffForPayslip(drawerStaff)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Open Printable &amp; WhatsApp Payslip</span>
                </button>
              </div>
            </aside>
          </div>
        );
      })()}
    </div>
  );
});
