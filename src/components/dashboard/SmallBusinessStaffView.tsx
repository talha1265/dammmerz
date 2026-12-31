"use client";

import React, { memo, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Plus,
  Printer,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  type MockState,
  type UserRole,
  buildStaffPaymentLedger,
  buildStaffThekaTracker,
  getNextThekaNo,
} from "@/lib/data/mock-db";
import type { StaffAttendanceSummary } from "@/components/dashboard/MidAttendanceView";
import type { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export type SmallBusinessStaffSummary = StaffAttendanceSummary & {
  salaryPaid: number;
  balanceDue: number;
  advanceRecoveryDue: number;
};

export interface SmallBusinessStaffViewProps {
  staffList: MockState["staff"];
  isSimpleMode: boolean;
  isProductAcc: boolean;
  userRole: UserRole;
  todayIsoDate: string;
  currentYearMonth: string;
  currentDayOfMonth: number;
  daysInCurrentMonth: number;
  getStaffDayStatus: (
    st: MockState["staff"][0],
    dayNum: number,
    yearMonth?: string
  ) => "present" | "half_day" | "absent" | "unmarked" | "future";
  getStaffAttendanceSummary: (
    st: MockState["staff"][0],
    yearMonth?: string
  ) => SmallBusinessStaffSummary;
  handleSetStaffAttendance: (
    staffId: number,
    dateKey: string,
    status: "present" | "half_day" | "absent" | "unmarked"
  ) => void;
  handleMarkAllPresentToday: (scopedStaffIds: number[], dateKey?: string) => void;
  handleFillUnmarkedMonthPresent: (staffId: number, yearMonth?: string) => void;
  handleAddStaffAdvance: (staffId: number, delta: number, reset?: boolean) => void;
  handleAddStaffOvertime: (staffId: number, delta: number, reset?: boolean) => void;
  handleRecordStaffPayment: (
    staffId: number,
    payload: {
      type: "salary" | "kharch" | "overtime";
      amount: number;
      paymentMode: "CASH" | "UPI" | "BANK";
      note?: string;
      date?: string;
      thekaId?: number;
    }
  ) => void;
  handleDeleteStaffPayment: (staffId: number, paymentId: number) => void;
  handleAddStaffTheka: (
    staffId: number,
    description: string,
    amount: number,
    reset?: boolean,
    date?: string
  ) => void;
  handleToggleThekaStatus: (staffId: number, thekaId: number) => void;
  handleAssignPaymentTheka: (
    staffId: number,
    paymentId: number,
    thekaId: number | undefined
  ) => void;
  handleDeleteStaffTheka: (staffId: number, thekaId: number) => void;
  handleDeleteStaff: (staffId: number, staffName: string) => void;
  exportStaffCSV: (yearMonth?: string) => void;
  setSelectedStaffForPayslip: React.Dispatch<
    React.SetStateAction<MockState["staff"][0] | null>
  >;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onScrollTop?: () => void;
}

type PaymentType = "salary" | "kharch" | "overtime";
type PaymentMode = "CASH" | "UPI" | "BANK";

const AttendanceToggleButtons: React.FC<{
  staffId: number;
  todayIsoDate: string;
  todayStatus: "present" | "half_day" | "absent" | "unmarked" | "future";
  compact?: boolean;
  onSetStatus: (
    staffId: number,
    dateKey: string,
    status: "present" | "half_day" | "absent" | "unmarked"
  ) => void;
}> = ({ staffId, todayIsoDate, todayStatus, compact = false, onSetStatus }) => {
  const buttons: Array<{
    key: "present" | "half_day" | "absent";
    label: string;
    activeCls: string;
  }> = [
    { key: "present", label: "Present", activeCls: "bg-emerald-600 text-white" },
    {
      key: "half_day",
      label: compact ? "Half Day" : "Half",
      activeCls: "bg-amber-500 text-white",
    },
    { key: "absent", label: "Absent", activeCls: "bg-red-600 text-white" },
  ];

  return (
    <div
      className={
        compact
          ? "grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold"
          : "inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold"
      }
    >
      {buttons.map((b) => {
        const isActive = todayStatus === b.key;
        return (
          <button
            key={b.key}
            type="button"
            onClick={() =>
              onSetStatus(staffId, todayIsoDate, isActive ? "unmarked" : b.key)
            }
            className={`${compact ? "py-2 rounded-lg active:scale-95" : "px-2 py-1 rounded-md"} transition ${
              isActive
                ? `${b.activeCls} ${compact ? "shadow-xs" : "shadow-2xs"}`
                : compact
                  ? "text-slate-600 hover:bg-white/60"
                  : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {b.label}
          </button>
        );
      })}
    </div>
  );
};

const QuickDeltaInputBar: React.FC<{
  kind: "ot" | "adv";
  placeholder: string;
  value: string;
  currentExisting: number;
  compact?: boolean;
  onChange: (v: string) => void;
  onSave: (amt: number) => void;
  onClear: () => void;
}> = ({
  kind,
  placeholder,
  value,
  currentExisting,
  compact = false,
  onChange,
  onSave,
  onClear,
}) => {
  const isOt = kind === "ot";
  const borderCls = isOt ? "border-blue-300" : "border-amber-300";
  const btnCls = isOt ? "bg-blue-600 text-white" : "bg-amber-600 text-white";
  return (
    <div className={compact ? "flex items-center gap-1.5" : "mt-1.5 flex items-center gap-1"}>
      <input
        type="number"
        min="1"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={
          compact
            ? `flex-1 min-w-0 px-3 py-2 rounded-xl border ${borderCls} text-xs font-bold`
            : `w-20 px-2 py-1 rounded-lg border ${borderCls} text-[11px] font-bold`
        }
      />
      <button
        type="button"
        onClick={() => {
          const amt = Math.abs(Number(value) || 0);
          if (amt > 0) onSave(amt);
        }}
        className={
          compact
            ? `px-3.5 py-2 rounded-xl ${btnCls} text-xs font-bold shrink-0`
            : `px-2 py-1 rounded-lg ${btnCls} text-[10px] font-bold`
        }
      >
        {isOt ? (compact ? "Add OT" : "+OT") : "Save"}
      </button>
      {currentExisting > 0 && (
        <button
          type="button"
          onClick={onClear}
          className={
            compact
              ? "px-2.5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs"
              : "px-1.5 py-1 rounded-lg border border-slate-200 text-slate-600 text-[10px]"
          }
        >
          Clear
        </button>
      )}
    </div>
  );
};

const StaffPaymentHistoryList: React.FC<{
  staff: MockState["staff"][0];
  summary: SmallBusinessStaffSummary;
  userRole: UserRole;
  maxVisible?: number;
  allowThekaFilter?: boolean;
  thekaFilterValue?: string;
  onChangeThekaFilter?: (val: string) => void;
  onAssignPaymentTheka: (staffId: number, paymentId: number, thekaId: number | undefined) => void;
  onDeletePayment: (staffId: number, paymentId: number) => void;
  variant?: "quick" | "card";
}> = ({
  staff,
  summary,
  userRole,
  maxVisible,
  allowThekaFilter = false,
  thekaFilterValue = "all",
  onChangeThekaFilter,
  onAssignPaymentTheka,
  onDeletePayment,
  variant = "quick",
}) => {
  const ledger = buildStaffPaymentLedger(staff, summary);
  const thekaTracker = buildStaffThekaTracker(staff);
  if (ledger.entries.length === 0) return null;

  const filteredEntries = allowThekaFilter
    ? ledger.entries.filter((entry) => {
        if (thekaFilterValue === "all") return true;
        if (thekaFilterValue === "general") return !entry.thekaId;
        return String(entry.thekaId) === thekaFilterValue;
      })
    : maxVisible
      ? ledger.entries.slice(0, maxVisible)
      : ledger.entries;

  const isQuick = variant === "quick";

  return (
    <div
      className={
        isQuick
          ? "pt-2.5 border-t border-slate-100 space-y-2"
          : "pt-2 border-t border-emerald-200/70 space-y-1.5 max-h-56 overflow-y-auto"
      }
    >
      <div
        className={
          isQuick
            ? "flex flex-wrap items-center justify-between gap-2"
            : "flex items-center justify-between text-[10px] font-bold uppercase text-emerald-900"
        }
      >
        <span
          className={
            isQuick
              ? "text-[10px] font-bold uppercase tracking-wider text-slate-500"
              : undefined
          }
        >
          {isQuick
            ? `${staff.name} — Payment History (By Theka No & Date)`
            : "Payment History (By Theka & Date)"}
        </span>
        <span className={isQuick ? "text-[10px] text-slate-400 font-semibold" : undefined}>
          {isQuick ? `${filteredEntries.length} / ${ledger.entries.length} entries` : "Minus / Left"}
        </span>
      </div>

      {allowThekaFilter && thekaTracker.jobs.length > 0 && onChangeThekaFilter && (
        <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
          <button
            type="button"
            onClick={() => onChangeThekaFilter("all")}
            className={`px-2 py-0.5 rounded-full border ${
              thekaFilterValue === "all"
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200"
            }`}
          >
            All
          </button>
          {thekaTracker.jobs.map((job) => (
            <button
              key={job.id}
              type="button"
              onClick={() => onChangeThekaFilter(String(job.id))}
              className={`px-2 py-0.5 rounded-full border font-mono ${
                thekaFilterValue === String(job.id)
                  ? "bg-indigo-700 text-white border-indigo-700"
                  : "bg-indigo-50 text-indigo-800 border-indigo-200"
              }`}
            >
              {job.thekaNo}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChangeThekaFilter("general")}
            className={`px-2 py-0.5 rounded-full border ${
              thekaFilterValue === "general"
                ? "bg-slate-700 text-white border-slate-700"
                : "bg-slate-50 text-slate-600 border-slate-200"
            }`}
          >
            General
          </button>
        </div>
      )}

      <div
        className={
          isQuick
            ? "grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto"
            : "space-y-1.5"
        }
      >
        {filteredEntries.map((entry) => (
          <div
            key={entry.id}
            className={
              isQuick
                ? "flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] min-w-0"
                : "flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white border border-emerald-100 text-[11px] min-w-0"
            }
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 flex-wrap">
                <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">
                  {entry.formattedDate}
                </span>
                {entry.thekaNo ? (
                  <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold max-w-full truncate">
                    {entry.thekaNo}
                    {entry.thekaDescription ? ` · ${entry.thekaDescription}` : ""}
                  </span>
                ) : thekaTracker.jobs.length > 0 ? (
                  <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 text-[9px] font-bold">
                    {isQuick ? "General (Unassigned)" : "General"}
                  </span>
                ) : null}
                <b
                  className={
                    entry.effectSign === "+"
                      ? "text-blue-700"
                      : entry.type === "kharch"
                        ? "text-amber-700"
                        : "text-emerald-700"
                  }
                >
                  {entry.effectSign}₹{entry.amount.toLocaleString("en-IN")}
                </b>
                <span className="text-[10px] text-slate-500">
                  {entry.type === "kharch" ? "Kharch" : entry.type === "overtime" ? "OT" : "Salary"} ({entry.paymentMode})
                </span>
              </div>
              {entry.note && (
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{entry.note}</p>
              )}
              {thekaTracker.jobs.length > 0 && (
                <div className="mt-1 flex items-center gap-1 min-w-0">
                  <span className="text-[9px] font-bold text-slate-400 shrink-0">For:</span>
                  <select
                    value={entry.thekaId ? String(entry.thekaId) : ""}
                    onChange={(e) =>
                      onAssignPaymentTheka(
                        staff.id,
                        entry.id,
                        e.target.value ? Number(e.target.value) : undefined
                      )
                    }
                    className="px-1.5 py-0.5 rounded border border-indigo-200 bg-white text-[9px] font-bold text-indigo-900 min-w-0 max-w-full flex-1 sm:max-w-[180px]"
                  >
                    <option value="">General Account</option>
                    {thekaTracker.jobs.map((job) => (
                      <option key={job.id} value={String(job.id)}>
                        {job.thekaNo} · {job.description}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span
                className={`text-[10px] font-extrabold tabular-nums ${
                  entry.runningLeftAfter < 0 ? "text-rose-700" : "text-slate-700"
                }`}
              >
                {entry.runningLeftAfter < 0
                  ? `Adv ₹${Math.abs(entry.runningLeftAfter).toLocaleString("en-IN")}`
                  : `Left ₹${entry.runningLeftAfter.toLocaleString("en-IN")}`}
              </span>
              {userRole === "owner" && (
                <button
                  type="button"
                  onClick={() => onDeletePayment(staff.id, entry.id)}
                  className="p-1 text-slate-400 hover:text-red-600 shrink-0"
                  title="Delete entry"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const StaffThekaPanel: React.FC<{
  staff: MockState["staff"][0];
  todayIsoDate: string;
  userRole: UserRole;
  compact?: boolean;
  descInput: string;
  amtInput: string;
  dateInput: string;
  onChangeDesc: (v: string) => void;
  onChangeAmt: (v: string) => void;
  onChangeDate: (v: string) => void;
  onAddTheka: (description: string, amount: number, date: string) => void;
  onPayJob: (jobId: number, leftAmount: number) => void;
  onToggleStatus: (thekaId: number) => void;
  onDeleteTheka: (thekaId: number) => void;
  onDeletePayment: (paymentId: number) => void;
}> = ({
  staff,
  todayIsoDate,
  userRole,
  compact = false,
  descInput,
  amtInput,
  dateInput,
  onChangeDesc,
  onChangeAmt,
  onChangeDate,
  onAddTheka,
  onPayJob,
  onToggleStatus,
  onDeleteTheka,
  onDeletePayment,
}) => {
  const tracker = buildStaffThekaTracker(staff);
  const nextNo = getNextThekaNo(staff);

  return (
    <div
      className={
        compact
          ? "p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-3 text-xs min-w-0"
          : "space-y-3"
      }
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-extrabold text-indigo-950 text-xs flex items-center gap-1.5 flex-wrap">
              <span>{compact ? "Add New Theka" : `${staff.name} — Add New Theka & Job History`}</span>
              <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">
                Next: {nextNo}
              </span>
            </h4>
            {!compact && (
              <p className="text-[11px] text-indigo-800/80">
                Same worker par naya Theka add karein aur har Theka ka payment/kharch alag track karein.
              </p>
            )}
          </div>
          <span className="text-[10px] sm:text-[11px] font-bold text-indigo-800">
            {compact
              ? `${tracker.activeCount} Active · ${tracker.completedCount} Done`
              : `${tracker.activeCount} Active · ${tracker.completedCount} Completed · Total ₹${tracker.totalThekaAmount.toLocaleString("en-IN")}`}
          </span>
        </div>

        <div className={compact ? "space-y-2" : "grid grid-cols-1 lg:grid-cols-4 gap-2"}>
          <input
            type="text"
            placeholder={compact ? "Naya Kaam (Jaise: 5 Sofe ka Theka)" : "Kaam (Jaise: 5 Sofe ka Theka)"}
            value={descInput}
            onChange={(e) => onChangeDesc(e.target.value)}
            className={`${compact ? "w-full" : "lg:col-span-2"} px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold`}
          />
          {compact ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              <input
                type="number"
                min="1"
                placeholder="₹ Theka Amount"
                value={amtInput}
                onChange={(e) => onChangeAmt(e.target.value)}
                className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold"
              />
              <input
                type="date"
                value={dateInput}
                max={todayIsoDate}
                onChange={(e) => onChangeDate(e.target.value || todayIsoDate)}
                className="px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
              />
              <button
                type="button"
                onClick={() => {
                  const amt = Math.abs(Number(amtInput) || 0);
                  if (amt <= 0) return;
                  onAddTheka(descInput, amt, dateInput);
                }}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                + Save Theka
              </button>
            </div>
          ) : (
            <>
              <input
                type="number"
                min="1"
                placeholder="₹ Theka Amount"
                value={amtInput}
                onChange={(e) => onChangeAmt(e.target.value)}
                className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold"
              />
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={dateInput}
                  max={todayIsoDate}
                  onChange={(e) => onChangeDate(e.target.value || todayIsoDate)}
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => {
                    const amt = Math.abs(Number(amtInput) || 0);
                    if (amt <= 0) return;
                    onAddTheka(descInput, amt, dateInput);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold shrink-0"
                >
                  + Add Theka
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {tracker.jobs.length > 0 && (
        <div
          className={
            compact
              ? "pt-2 border-t border-indigo-200/80 space-y-2 max-h-64 overflow-y-auto"
              : "grid grid-cols-1 lg:grid-cols-2 gap-2.5"
          }
        >
          {compact && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-900">
              Theka History &amp; Per-Theka Payment ({tracker.jobs.length})
            </div>
          )}
          {tracker.jobs.map((job) => (
            <div
              key={job.id}
              className="rounded-xl bg-white border border-indigo-200/90 p-2.5 sm:p-3 space-y-1.5 min-w-0"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-white text-[9px] font-mono font-bold">
                      {job.thekaNo}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-bold">
                      {job.formattedDate}
                    </span>
                    <span className="font-extrabold text-slate-950 break-words">
                      {job.description}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-slate-600 mt-0.5">
                    Theka +₹{job.amount.toLocaleString("en-IN")}
                    {job.kharchForTheka > 0 ? ` · Kharch -₹${job.kharchForTheka.toLocaleString("en-IN")}` : ""}
                    {job.paidForTheka > 0 ? ` · Paid -₹${job.paidForTheka.toLocaleString("en-IN")}` : ""}
                  </p>
                </div>
                <span
                  className={`text-[11px] sm:text-xs font-extrabold shrink-0 tabular-nums ${
                    job.leftAmount < 0
                      ? "text-rose-700"
                      : job.leftAmount === 0
                        ? "text-emerald-700"
                        : "text-indigo-800"
                  }`}
                >
                  {job.leftAmount < 0
                    ? `Adv ₹${Math.abs(job.leftAmount).toLocaleString("en-IN")}`
                    : job.leftAmount === 0
                      ? "Settled ✓"
                      : `Left ₹${job.leftAmount.toLocaleString("en-IN")}`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPayJob(job.id, job.leftAmount)}
                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] sm:text-[11px] font-bold"
                >
                  {compact ? "+ Pay / Kharch" : "+ Pay / Kharch This Theka"}
                </button>
                {!job.isLegacy && (
                  <>
                    <button
                      type="button"
                      onClick={() => onToggleStatus(job.id)}
                      className={`px-2 py-1 rounded-lg text-[10px] sm:text-[11px] font-bold border ${
                        job.status === "completed"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-amber-50 text-amber-800 border-amber-200"
                      }`}
                    >
                      {job.status === "completed"
                        ? "Completed ✓"
                        : compact
                          ? "Active · Mark Done"
                          : "Mark Completed"}
                    </button>
                    {userRole === "owner" && (
                      <button
                        type="button"
                        onClick={() => onDeleteTheka(job.id)}
                        className="p-1 text-slate-400 hover:text-red-600 ml-auto"
                        title="Delete Theka"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>

              {job.payments.length > 0 && (
                <div className="pt-1.5 border-t border-slate-100 space-y-1">
                  {job.payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-700"
                    >
                      <span className="truncate min-w-0">
                        <b>{pay.formattedDate}</b> ·{" "}
                        {pay.type === "kharch" ? "Kharch" : pay.type === "overtime" ? "OT" : "Salary"} ({pay.paymentMode})
                        {pay.note ? ` · ${pay.note}` : ""}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <b
                          className={
                            pay.type === "overtime"
                              ? "text-blue-700"
                              : pay.type === "kharch"
                                ? "text-amber-700"
                                : "text-emerald-700"
                          }
                        >
                          {pay.type === "overtime" ? "+" : "-"}₹{pay.amount.toLocaleString("en-IN")}
                        </b>
                        <span
                          className={`text-[9px] sm:text-[10px] font-bold tabular-nums ${
                            pay.runningLeftAfter < 0
                              ? "text-rose-700"
                              : pay.runningLeftAfter === 0
                                ? "text-emerald-700"
                                : "text-slate-500"
                          }`}
                        >
                          {pay.runningLeftAfter < 0
                            ? `Adv ₹${Math.abs(pay.runningLeftAfter).toLocaleString("en-IN")}`
                            : pay.runningLeftAfter === 0
                              ? "Settled"
                              : `Left ₹${pay.runningLeftAfter.toLocaleString("en-IN")}`}
                        </span>
                        {userRole === "owner" && (
                          <button
                            type="button"
                            onClick={() => onDeletePayment(pay.id)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const SmallBusinessStaffView: React.FC<SmallBusinessStaffViewProps> = memo(({
  staffList,
  isSimpleMode,
  isProductAcc,
  userRole,
  todayIsoDate,
  currentYearMonth,
  currentDayOfMonth,
  daysInCurrentMonth,
  getStaffDayStatus,
  getStaffAttendanceSummary,
  handleSetStaffAttendance,
  handleMarkAllPresentToday,
  handleFillUnmarkedMonthPresent,
  handleAddStaffAdvance,
  handleAddStaffOvertime,
  handleRecordStaffPayment,
  handleDeleteStaffPayment,
  handleAddStaffTheka,
  handleToggleThekaStatus,
  handleAssignPaymentTheka,
  handleDeleteStaffTheka,
  handleDeleteStaff,
  exportStaffCSV,
  setSelectedStaffForPayslip,
  setModalOpen,
  onScrollTop,
}) => {
  const [staffAdvOpenId, setStaffAdvOpenId] = useState<number | null>(null);
  const [staffAdvInput, setStaffAdvInput] = useState("");
  const [staffThekaOpenId, setStaffThekaOpenId] = useState<number | null>(null);
  const [staffThekaDescInput, setStaffThekaDescInput] = useState("");
  const [staffThekaAmtInput, setStaffThekaAmtInput] = useState("");
  const [staffThekaDate, setStaffThekaDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [staffOtOpenId, setStaffOtOpenId] = useState<number | null>(null);
  const [staffOtInput, setStaffOtInput] = useState("");
  const [staffPayOpenId, setStaffPayOpenId] = useState<number | null>(null);
  const [staffPayType, setStaffPayType] = useState<PaymentType>("kharch");
  const [staffPayMode, setStaffPayMode] = useState<PaymentMode>("CASH");
  const [staffPayAmount, setStaffPayAmount] = useState("");
  const [staffPayNote, setStaffPayNote] = useState("");
  const [staffPayDate, setStaffPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [staffPayThekaId, setStaffPayThekaId] = useState("");
  const [showQuickStaffPay, setShowQuickStaffPay] = useState(false);
  const [quickPayStaffId, setQuickPayStaffId] = useState("");
  const [quickPayType, setQuickPayType] = useState<PaymentType>("kharch");
  const [quickPayMode, setQuickPayMode] = useState<PaymentMode>("CASH");
  const [quickPayAmount, setQuickPayAmount] = useState("");
  const [quickPayNote, setQuickPayNote] = useState("");
  const [quickPayDate, setQuickPayDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [quickPayThekaId, setQuickPayThekaId] = useState("");
  const [quickHistoryThekaFilter, setQuickHistoryThekaFilter] = useState("all");
  const [selectedCalendarStaffId, setSelectedCalendarStaffId] = useState<number>(1);
  const [staffSearch, setStaffSearch] = useState("");
  const [staffStatusFilter, setStaffStatusFilter] = useState<"all" | "unmarked" | "present" | "theka">("all");
  const [staffCalendarMonth, setStaffCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));

  const visibleStaffList = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staffList.filter((st) => {
      if (staffStatusFilter === "unmarked" && getStaffDayStatus(st, currentDayOfMonth) !== "unmarked") {
        return false;
      }
      if (staffStatusFilter === "present" && getStaffDayStatus(st, currentDayOfMonth) !== "present") {
        return false;
      }
      if (staffStatusFilter === "theka" && st.salaryType !== "theka") {
        return false;
      }
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.trade.toLowerCase().includes(q) ||
        st.siteName.toLowerCase().includes(q) ||
        (st.phone || "").toLowerCase().includes(q)
      );
    });
  }, [staffList, staffSearch, staffStatusFilter, getStaffDayStatus, currentDayOfMonth]);

  const activeCalMonth =
    /^\d{4}-\d{2}$/.test(staffCalendarMonth) && staffCalendarMonth <= currentYearMonth
      ? staffCalendarMonth
      : currentYearMonth;
  const [calYrStr, calMoStr] = activeCalMonth.split("-");
  const daysInCalMonth = new Date(Number(calYrStr) || 2026, Number(calMoStr) || 12, 0).getDate();

  const kpiTotals = useMemo(() => {
    let totalEarned = 0;
    let totalKharch = 0;
    let totalPaid = 0;
    let totalDue = 0;
    let totalAdvRecovery = 0;
    for (const st of staffList) {
      const s = getStaffAttendanceSummary(st);
      totalEarned += s.earnedSalary;
      totalKharch += st.advancePaid || 0;
      totalPaid += st.salaryPaid || 0;
      totalDue += s.balanceDue;
      totalAdvRecovery += s.advanceRecoveryDue;
    }
    return { totalEarned, totalKharch, totalPaid, totalDue, totalAdvRecovery };
  }, [staffList, getStaffAttendanceSummary]);

  const activeCalendarStaff =
    staffList.find((s) => s.id === selectedCalendarStaffId) || staffList[0] || null;

  const openQuickPayForStaff = (
    staff: MockState["staff"][0],
    thekaId?: number,
    leftAmount?: number
  ) => {
    setQuickPayStaffId(String(staff.id));
    if (thekaId !== undefined) {
      setQuickPayThekaId(String(thekaId));
      const left = leftAmount ?? 0;
      setQuickPayType(left > 0 ? "salary" : "kharch");
      setQuickPayAmount(left > 0 ? String(left) : "");
    }
    setQuickPayDate(todayIsoDate);
    setShowQuickStaffPay(true);
    onScrollTop?.();
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-7xl mx-auto min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight">
            {isProductAcc
              ? "Staff & Attendance (Karigari / Hajri)"
              : "Staff, Labor & Attendance"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {isProductAcc
              ? "Mark daily attendance (Hajri) for counter staff, helpers, drivers & factory team — auto-calculates monthly salary."
              : "Manage monthly engineers, daily wage workers, masons, bar-benders and contractor teams."}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
          {staffList.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const targetSt =
                  staffList.find((x) => String(x.id) === quickPayStaffId) || staffList[0];
                if (targetSt) {
                  setQuickPayStaffId(String(targetSt.id));
                  if (!quickPayThekaId) {
                    const tt = buildStaffThekaTracker(targetSt);
                    const firstActive = tt.jobs.find((j) => j.status === "active") || tt.jobs[0];
                    if (firstActive) setQuickPayThekaId(String(firstActive.id));
                  }
                }
                setShowQuickStaffPay(!showQuickStaffPay);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-amber-500 text-white text-xs font-bold shadow-xs hover:bg-amber-600 transition min-w-0"
            >
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">+ Pay / Kharch</span>
            </button>
          )}
          {staffList.length > 0 && (
            <button
              type="button"
              onClick={() => handleMarkAllPresentToday(staffList.map((s) => s.id))}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-xs hover:bg-emerald-700 transition min-w-0"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Mark All Present Today</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => exportStaffCSV()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold shadow-xs hover:bg-slate-50 transition min-w-0"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="truncate">Export Payroll CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen("staff")}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-sm hover:bg-slate-800 transition min-w-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{isProductAcc ? "Add Staff" : "Add Staff / Labor"}</span>
          </button>
        </div>
      </div>

      {/* Quick Payment Bar */}
      {staffList.length > 0 && showQuickStaffPay && (() => {
        const pickedStaff =
          staffList.find((x) => String(x.id) === quickPayStaffId) || staffList[0];
        const pickedSummary = pickedStaff ? getStaffAttendanceSummary(pickedStaff) : null;
        return (
          <div className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-amber-200 p-4 shadow-sm space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-extrabold text-slate-950 text-sm">
                  Quick Employee Payment, Salary &amp; Kharch
                </h3>
                <p className="text-[11px] text-slate-500">
                  Record daily Kharch (advance), Salary payout, or Overtime in 2 taps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuickStaffPay(false)}
                className="p-1 text-slate-400 hover:text-slate-700 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Employee / Staff
                </label>
                <ModernSelect
                  value={String(pickedStaff?.id || "")}
                  onChange={(e) => {
                    setQuickPayStaffId(e.target.value);
                    setQuickHistoryThekaFilter("all");
                    const nextSt = staffList.find((x) => String(x.id) === e.target.value);
                    if (nextSt) {
                      const tt = buildStaffThekaTracker(nextSt);
                      const firstActive = tt.jobs.find((j) => j.status === "active") || tt.jobs[0];
                      setQuickPayThekaId(firstActive ? String(firstActive.id) : "");
                    } else {
                      setQuickPayThekaId("");
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                >
                  {staffList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name} ({s.trade})
                    </option>
                  ))}
                </ModernSelect>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Entry Type</label>
                <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl font-bold">
                  {(["salary", "kharch", "overtime"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setQuickPayType(t)}
                      className={`py-1.5 rounded-lg text-[11px] transition ${
                        quickPayType === t ? "bg-slate-900 text-white" : "text-slate-600"
                      }`}
                    >
                      {t === "kharch" ? "Kharch" : t === "overtime" ? "OT" : "Salary"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Amount &amp; Mode
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    placeholder="₹ Amount"
                    value={quickPayAmount}
                    onChange={(e) => setQuickPayAmount(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 font-bold text-xs"
                  />
                  <select
                    value={quickPayMode}
                    onChange={(e) => setQuickPayMode(e.target.value as PaymentMode)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-xs"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Payment Date
                </label>
                <input
                  type="date"
                  value={quickPayDate}
                  max={todayIsoDate}
                  onChange={(e) => setQuickPayDate(e.target.value || todayIsoDate)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Note (Optional)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    placeholder="e.g. Hafta kharch / Salary"
                    value={quickPayNote}
                    onChange={(e) => setQuickPayNote(e.target.value)}
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const amt = Math.abs(Number(quickPayAmount) || 0);
                      if (!pickedStaff || amt <= 0) return;
                      const linkedTheka = quickPayThekaId ? Number(quickPayThekaId) : undefined;
                      handleRecordStaffPayment(pickedStaff.id, {
                        type: quickPayType,
                        amount: amt,
                        paymentMode: quickPayMode,
                        note: quickPayNote,
                        date: quickPayDate,
                        ...(linkedTheka ? { thekaId: linkedTheka } : {}),
                      });
                      setQuickPayAmount("");
                      setQuickPayNote("");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 shrink-0"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>

            {isSimpleMode && pickedStaff && (() => {
              const tInfo = buildStaffThekaTracker(pickedStaff);
              if (tInfo.jobs.length === 0) return null;
              return (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1 min-w-0">
                  <label className="text-[11px] font-bold text-indigo-900 shrink-0">
                    Link to Theka Job:
                  </label>
                  <select
                    value={quickPayThekaId}
                    onChange={(e) => setQuickPayThekaId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-indigo-200 bg-indigo-50/60 text-xs font-semibold text-indigo-950 min-w-0 max-w-full w-full sm:w-auto"
                  >
                    <option value="">General / Overall Account</option>
                    {tInfo.jobs.map((job) => (
                      <option key={job.id} value={String(job.id)}>
                        {job.thekaNo} · {job.formattedDate} · {job.description} (₹
                        {job.amount.toLocaleString("en-IN")} · Left ₹
                        {job.leftAmount.toLocaleString("en-IN")})
                      </option>
                    ))}
                  </select>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {[500, 1000, 2000, 5000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuickPayAmount(String(preset))}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px]"
                  >
                    ₹{preset.toLocaleString("en-IN")}
                  </button>
                ))}
                {pickedSummary && pickedSummary.balanceDue > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuickPayType("salary");
                      setQuickPayAmount(String(pickedSummary.balanceDue));
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-[11px]"
                  >
                    Pay Balance ₹{pickedSummary.balanceDue.toLocaleString("en-IN")}
                  </button>
                )}
              </div>
              {pickedSummary && (
                <span className="text-[11px] text-slate-600">
                  {pickedStaff.name}: Earned{" "}
                  <b>+₹{pickedSummary.earnedSalary.toLocaleString("en-IN")}</b> − Minus{" "}
                  <b>
                    ₹
                    {(
                      pickedSummary.pfDeduction +
                      pickedSummary.advancePaid +
                      pickedSummary.salaryPaid
                    ).toLocaleString("en-IN")}
                  </b>{" "}
                  (Kharch ₹{pickedSummary.advancePaid.toLocaleString("en-IN")} + Paid ₹
                  {pickedSummary.salaryPaid.toLocaleString("en-IN")}) ={" "}
                  {pickedSummary.advanceRecoveryDue > 0 ? (
                    <b className="text-amber-700">
                      Adv Left ₹{pickedSummary.advanceRecoveryDue.toLocaleString("en-IN")}
                    </b>
                  ) : (
                    <b className="text-emerald-700">
                      Left ₹{pickedSummary.balanceDue.toLocaleString("en-IN")}
                    </b>
                  )}
                </span>
              )}
            </div>

            {pickedStaff && pickedSummary && (
              <StaffPaymentHistoryList
                staff={pickedStaff}
                summary={pickedSummary}
                userRole={userRole}
                allowThekaFilter
                thekaFilterValue={quickHistoryThekaFilter}
                onChangeThekaFilter={setQuickHistoryThekaFilter}
                onAssignPaymentTheka={handleAssignPaymentTheka}
                onDeletePayment={handleDeleteStaffPayment}
                variant="quick"
              />
            )}
          </div>
        );
      })()}

      {/* Payroll KPI Strip */}
      {staffList.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
            <span className="text-[11px] font-semibold text-slate-500">Total Earned</span>
            <p className="text-base sm:text-lg font-extrabold text-slate-950 mt-0.5 tabular-nums truncate">
              ₹{kpiTotals.totalEarned.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-amber-200/80 shadow-2xs min-w-0">
            <span className="text-[11px] font-semibold text-amber-800">Kharch / Advance</span>
            <p className="text-base sm:text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums truncate">
              ₹{kpiTotals.totalKharch.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-emerald-200/80 shadow-2xs min-w-0">
            <span className="text-[11px] font-semibold text-emerald-800">Salary Paid</span>
            <p className="text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5 tabular-nums truncate">
              ₹{kpiTotals.totalPaid.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs min-w-0">
            {kpiTotals.totalDue === 0 && kpiTotals.totalAdvRecovery > 0 ? (
              <>
                <span className="text-[11px] font-semibold text-amber-800">
                  Advance Due (Recoverable)
                </span>
                <p className="text-base sm:text-lg font-extrabold text-amber-700 mt-0.5 tabular-nums truncate">
                  ₹{kpiTotals.totalAdvRecovery.toLocaleString("en-IN")}
                </p>
              </>
            ) : (
              <>
                <span className="text-[11px] font-semibold text-slate-500">Balance Due</span>
                <p className="text-base sm:text-lg font-extrabold text-indigo-700 mt-0.5 tabular-nums truncate">
                  ₹{kpiTotals.totalDue.toLocaleString("en-IN")}
                </p>
                {kpiTotals.totalAdvRecovery > 0 && (
                  <p className="text-[10px] font-bold text-amber-700 mt-0.5 truncate">
                    Advance Due: ₹{kpiTotals.totalAdvRecovery.toLocaleString("en-IN")}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Empty State or List */}
      {staffList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
          <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-bold text-slate-900 text-base">
            {isProductAcc ? "No Staff Members Registered" : "No Workers or Staff Registered"}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {isProductAcc
              ? "Add counter salesmen, storekeepers, delivery boys, or factory workers to track attendance and wages."
              : "Add site engineers, daily wage masons, or contractor gangs to manage attendance and wages."}
          </p>
          <button
            type="button"
            onClick={() => setModalOpen("staff")}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            + Register Staff Member
          </button>
        </div>
      ) : (
        <>
          {/* Search & Status Filter Strip */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-xs flex flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="Search staff by name, trade, or phone..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              {(
                [
                  { key: "all", label: `All (${staffList.length})` },
                  { key: "unmarked", label: "Unmarked" },
                  { key: "present", label: "Present" },
                  ...(isSimpleMode ? [{ key: "theka" as const, label: "Theka" }] : []),
                ] as Array<{ key: "all" | "unmarked" | "present" | "theka"; label: string }>
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStaffStatusFilter(f.key)}
                  className={`px-2.5 py-1.5 rounded-lg border transition ${
                    staffStatusFilter === f.key
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {visibleStaffList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              No staff members match your search or filter.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden space-y-3 min-w-0">
                {visibleStaffList.map((st) => {
                  const summary = getStaffAttendanceSummary(st);
                  const todayStatus = getStaffDayStatus(st, currentDayOfMonth);
                  return (
                    <div
                      key={st.id}
                      className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="font-extrabold text-slate-950 text-sm truncate">
                              {st.name}
                            </h3>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold capitalize">
                              {st.roleType.replace("_", " ")}
                            </span>
                            {isSimpleMode && st.salaryType === "theka" && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                                THEKA
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {st.trade} • {st.siteName}
                            {isSimpleMode && st.salaryType === "theka" && st.thekaTitle
                              ? ` • ${st.thekaTitle}`
                              : ""}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-extrabold text-slate-950 tabular-nums">
                            {isSimpleMode && st.salaryType === "theka"
                              ? `Theka ₹${summary.baseEarned.toLocaleString("en-IN")}`
                              : st.dailyWage
                                ? `₹${st.dailyWage}/day`
                                : `₹${(st.monthlySalary || 0).toLocaleString("en-IN")}/mo`}
                          </p>
                          <button
                            type="button"
                            onClick={() => setSelectedCalendarStaffId(st.id)}
                            className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-lg border border-blue-200 mt-1"
                          >
                            {summary.effectiveDays}/{daysInCurrentMonth} Days
                          </button>
                        </div>
                      </div>

                      <AttendanceToggleButtons
                        staffId={st.id}
                        todayIsoDate={todayIsoDate}
                        todayStatus={todayStatus}
                        compact
                        onSetStatus={handleSetStaffAttendance}
                      />

                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-2.5">
                        <div className="min-w-0">
                          <span className="text-[10px] font-semibold text-slate-500 block">
                            Earned +₹{summary.earnedSalary.toLocaleString("en-IN")} · Minus -₹
                            {(
                              summary.pfDeduction +
                              summary.advancePaid +
                              summary.salaryPaid
                            ).toLocaleString("en-IN")}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <span
                              className={`text-sm font-extrabold ${
                                summary.advanceRecoveryDue > 0
                                  ? "text-amber-700"
                                  : "text-emerald-700"
                              }`}
                            >
                              {summary.advanceRecoveryDue > 0
                                ? `Adv Left ₹${summary.advanceRecoveryDue.toLocaleString("en-IN")}`
                                : `Left ₹${summary.balanceDue.toLocaleString("en-IN")}`}
                            </span>
                            {(st.overtimePay || 0) > 0 && (
                              <span className="text-[10px] font-bold text-blue-700">
                                +OT ₹{(st.overtimePay || 0).toLocaleString("en-IN")}
                              </span>
                            )}
                            {(st.advancePaid || 0) > 0 && (
                              <span className="text-[10px] font-bold text-amber-700">
                                Kharch -₹{(st.advancePaid || 0).toLocaleString("en-IN")}
                              </span>
                            )}
                            {(st.salaryPaid || 0) > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700">
                                Paid -₹{(st.salaryPaid || 0).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              const opening = staffPayOpenId !== st.id;
                              setStaffPayOpenId(opening ? st.id : null);
                              setStaffOtOpenId(null);
                              setStaffAdvOpenId(null);
                              setStaffThekaOpenId(null);
                              if (opening) {
                                setStaffPayType("kharch");
                                setStaffPayDate(todayIsoDate);
                                const tt = buildStaffThekaTracker(st);
                                const firstActive =
                                  tt.jobs.find((j) => j.status === "active") || tt.jobs[0];
                                setStaffPayThekaId(firstActive ? String(firstActive.id) : "");
                              }
                              setStaffPayAmount("");
                              setStaffPayNote("");
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold shadow-2xs"
                          >
                            💸 Pay / Kharch
                          </button>
                          {isSimpleMode && (
                            <button
                              type="button"
                              onClick={() => {
                                const opening = staffThekaOpenId !== st.id;
                                setStaffThekaOpenId(opening ? st.id : null);
                                setStaffOtOpenId(null);
                                setStaffAdvOpenId(null);
                                setStaffPayOpenId(null);
                                setStaffThekaDescInput("");
                                setStaffThekaAmtInput("");
                                setStaffThekaDate(todayIsoDate);
                              }}
                              className="px-2 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-bold"
                            >
                              + New Theka
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setStaffOtOpenId(staffOtOpenId === st.id ? null : st.id);
                              setStaffAdvOpenId(null);
                              setStaffThekaOpenId(null);
                              setStaffOtInput("");
                            }}
                            className="px-2 py-1.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-bold"
                          >
                            + OT
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStaffAdvOpenId(staffAdvOpenId === st.id ? null : st.id);
                              setStaffOtOpenId(null);
                              setStaffThekaOpenId(null);
                              setStaffAdvInput("");
                            }}
                            className="px-2 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold"
                          >
                            {isSimpleMode ? "+ Kharchi" : "+ Adv"}
                          </button>
                        </div>
                      </div>

                      {staffThekaOpenId === st.id && (
                        <StaffThekaPanel
                          staff={st}
                          todayIsoDate={todayIsoDate}
                          userRole={userRole}
                          compact
                          descInput={staffThekaDescInput}
                          amtInput={staffThekaAmtInput}
                          dateInput={staffThekaDate}
                          onChangeDesc={setStaffThekaDescInput}
                          onChangeAmt={setStaffThekaAmtInput}
                          onChangeDate={setStaffThekaDate}
                          onAddTheka={(desc, amt, date) => {
                            handleAddStaffTheka(st.id, desc, amt, false, date);
                            setStaffThekaDescInput("");
                            setStaffThekaAmtInput("");
                          }}
                          onPayJob={(jobId, leftAmount) => {
                            setStaffThekaOpenId(null);
                            setStaffPayOpenId(st.id);
                            setStaffPayThekaId(String(jobId));
                            setStaffPayType(leftAmount > 0 ? "salary" : "kharch");
                            setStaffPayAmount(leftAmount > 0 ? String(leftAmount) : "");
                            setStaffPayDate(todayIsoDate);
                          }}
                          onToggleStatus={(thekaId) => handleToggleThekaStatus(st.id, thekaId)}
                          onDeleteTheka={(thekaId) => handleDeleteStaffTheka(st.id, thekaId)}
                          onDeletePayment={(payId) => handleDeleteStaffPayment(st.id, payId)}
                        />
                      )}

                      {staffOtOpenId === st.id && (
                        <QuickDeltaInputBar
                          kind="ot"
                          placeholder="₹ Overtime"
                          value={staffOtInput}
                          currentExisting={st.overtimePay || 0}
                          compact
                          onChange={setStaffOtInput}
                          onSave={(amt) => {
                            handleAddStaffOvertime(st.id, amt);
                            setStaffOtOpenId(null);
                            setStaffOtInput("");
                          }}
                          onClear={() => {
                            handleAddStaffOvertime(st.id, 0, true);
                            setStaffOtOpenId(null);
                          }}
                        />
                      )}

                      {staffAdvOpenId === st.id && (
                        <QuickDeltaInputBar
                          kind="adv"
                          placeholder={isSimpleMode ? "₹ Kharchi Amount" : "₹ Advance Amount"}
                          value={staffAdvInput}
                          currentExisting={st.advancePaid || 0}
                          compact
                          onChange={setStaffAdvInput}
                          onSave={(amt) => {
                            handleAddStaffAdvance(st.id, amt);
                            setStaffAdvOpenId(null);
                            setStaffAdvInput("");
                          }}
                          onClear={() => {
                            handleAddStaffAdvance(st.id, 0, true);
                            setStaffAdvOpenId(null);
                          }}
                        />
                      )}

                      {staffPayOpenId === st.id && (
                        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 text-xs min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-emerald-950">
                              Pay Salary / Record Kharch
                            </span>
                            {summary.balanceDue > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setStaffPayType("salary");
                                  setStaffPayAmount(String(summary.balanceDue));
                                }}
                                className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shrink-0"
                              >
                                Fill ₹{summary.balanceDue.toLocaleString("en-IN")}
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-emerald-200 font-bold">
                            {(["salary", "kharch", "overtime"] as const).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => setStaffPayType(t)}
                                className={`py-1.5 rounded-lg text-[11px] ${
                                  staffPayType === t ? "bg-slate-900 text-white" : "text-slate-600"
                                }`}
                              >
                                {t === "kharch" ? "Kharch / Adv" : t === "overtime" ? "Overtime" : "Salary Pay"}
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[500, 1000, 2000, 5000].map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() => setStaffPayAmount(String(amt))}
                                className="px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-900 text-[10px] font-bold"
                              >
                                ₹{amt}
                              </button>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                            <input
                              type="number"
                              min="1"
                              placeholder="₹ Amount"
                              value={staffPayAmount}
                              onChange={(e) => setStaffPayAmount(e.target.value)}
                              className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                            />
                            <select
                              value={staffPayMode}
                              onChange={(e) => setStaffPayMode(e.target.value as PaymentMode)}
                              className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                            >
                              <option value="CASH">Cash</option>
                              <option value="UPI">UPI</option>
                              <option value="BANK">Bank</option>
                            </select>
                            <input
                              type="date"
                              value={staffPayDate}
                              max={todayIsoDate}
                              onChange={(e) => setStaffPayDate(e.target.value || todayIsoDate)}
                              className="px-2.5 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-semibold text-slate-700"
                            />
                          </div>

                          {isSimpleMode && (() => {
                            const cardThekas = buildStaffThekaTracker(st);
                            if (cardThekas.jobs.length === 0) return null;
                            return (
                              <select
                                value={staffPayThekaId}
                                onChange={(e) => setStaffPayThekaId(e.target.value)}
                                className="w-full min-w-0 max-w-full px-2.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-indigo-950"
                              >
                                <option value="">General / Overall Account</option>
                                {cardThekas.jobs.map((job) => (
                                  <option key={job.id} value={String(job.id)}>
                                    {job.thekaNo} · {job.formattedDate} · {job.description} (Left ₹
                                    {job.leftAmount.toLocaleString("en-IN")})
                                  </option>
                                ))}
                              </select>
                            );
                          })()}

                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                            <input
                              type="text"
                              placeholder="Note (e.g. Hafta kharch / Salary)"
                              value={staffPayNote}
                              onChange={(e) => setStaffPayNote(e.target.value)}
                              className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const amt = Math.abs(Number(staffPayAmount) || 0);
                                if (amt <= 0) return;
                                const linkedTheka = staffPayThekaId
                                  ? Number(staffPayThekaId)
                                  : undefined;
                                handleRecordStaffPayment(st.id, {
                                  type: staffPayType,
                                  amount: amt,
                                  paymentMode: staffPayMode,
                                  note: staffPayNote,
                                  date: staffPayDate,
                                  ...(linkedTheka ? { thekaId: linkedTheka } : {}),
                                });
                                setStaffPayAmount("");
                                setStaffPayNote("");
                              }}
                              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold shrink-0"
                            >
                              Save
                            </button>
                          </div>

                          <StaffPaymentHistoryList
                            staff={st}
                            summary={summary}
                            userRole={userRole}
                            maxVisible={10}
                            onAssignPaymentTheka={handleAssignPaymentTheka}
                            onDeletePayment={handleDeleteStaffPayment}
                            variant="card"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStaffForPayslip(st)}
                          className="flex-1 py-2 rounded-xl bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200 hover:bg-emerald-100 flex items-center justify-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Open Salary Slip</span>
                        </button>
                        {userRole === "owner" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteStaff(st.id, st.name)}
                            title="Remove Staff"
                            className="px-3 py-2 rounded-xl border border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Staff Table */}
              <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-sm">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="px-5 py-3.5">
                        {isProductAcc ? "Staff / Team Name" : "Name / Gang Name"}
                      </th>
                      <th className="px-5 py-3.5">
                        {isProductAcc ? "Branch & Role" : "Location & Trade"}
                      </th>
                      <th className="px-5 py-3.5">Base Pay Rate</th>
                      <th className="px-5 py-3.5">Today Present Toggle</th>
                      <th className="px-5 py-3.5">Present Days (Month)</th>
                      <th className="px-5 py-3.5">
                        {isSimpleMode ? "Earned & Advance (Kharchi)" : "Net Earnings & Advances"}
                      </th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {visibleStaffList.map((st) => {
                      const summary = getStaffAttendanceSummary(st);
                      const todayStatus = getStaffDayStatus(st, currentDayOfMonth);
                      return (
                        <React.Fragment key={st.id}>
                          <tr className="hover:bg-slate-50/70 transition">
                            <td className="px-5 py-4">
                              <div className="font-bold text-slate-950">{st.name}</div>
                              <div className="flex items-center gap-1 flex-wrap mt-0.5">
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium capitalize">
                                  {st.roleType.replace("_", " ")}
                                </span>
                                {isSimpleMode && st.salaryType === "theka" && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                                    THEKA
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <div className="font-medium text-slate-800">{st.trade}</div>
                              <div className="text-[11px] text-slate-500">{st.siteName}</div>
                              {isSimpleMode && st.salaryType === "theka" && st.thekaTitle && (
                                <div className="text-[10px] text-indigo-700 font-semibold mt-0.5">
                                  {st.thekaTitle}
                                </div>
                              )}
                            </td>
                            <td className="px-5 py-4 font-semibold text-slate-900">
                              {isSimpleMode && st.salaryType === "theka"
                                ? `Theka ₹${summary.baseEarned.toLocaleString("en-IN")}`
                                : st.dailyWage
                                  ? `₹${st.dailyWage}/day`
                                  : `₹${(st.monthlySalary || 0).toLocaleString("en-IN")}/mo`}
                            </td>
                            <td className="px-5 py-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {todayStatus === "unmarked" && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                    {isSimpleMode ? "Not Marked (Baki)" : "Unmarked"}
                                  </span>
                                )}
                                <AttendanceToggleButtons
                                  staffId={st.id}
                                  todayIsoDate={todayIsoDate}
                                  todayStatus={todayStatus}
                                  onSetStatus={handleSetStaffAttendance}
                                />
                              </div>
                            </td>
                            <td className="px-5 py-4">
                              <button
                                type="button"
                                onClick={() => setSelectedCalendarStaffId(st.id)}
                                className="font-mono font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200"
                              >
                                {summary.effectiveDays} / {daysInCurrentMonth} Days
                              </button>
                            </td>
                            <td className="px-5 py-4">
                              <div
                                className={`font-extrabold text-sm ${
                                  summary.advanceRecoveryDue > 0
                                    ? "text-amber-700"
                                    : "text-slate-950"
                                }`}
                              >
                                ₹
                                {(summary.advanceRecoveryDue > 0
                                  ? summary.advanceRecoveryDue
                                  : summary.balanceDue
                                ).toLocaleString("en-IN")}
                                <span
                                  className={`text-[10px] font-semibold ml-1 ${
                                    summary.advanceRecoveryDue > 0
                                      ? "text-amber-700"
                                      : "text-emerald-700"
                                  }`}
                                >
                                  {summary.advanceRecoveryDue > 0 ? "Adv Due" : "Due"}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                Earned ₹{summary.baseEarned.toLocaleString("en-IN")}
                                {(st.overtimePay || 0) > 0 && (
                                  <span className="text-blue-700 font-bold ml-1">
                                    +OT ₹{(st.overtimePay || 0).toLocaleString("en-IN")}
                                  </span>
                                )}
                                {(st.advancePaid || 0) > 0 && (
                                  <span className="text-amber-700 font-bold ml-1">
                                    • Kharch -₹{(st.advancePaid || 0).toLocaleString("en-IN")}
                                  </span>
                                )}
                                {(st.salaryPaid || 0) > 0 && (
                                  <span className="text-emerald-700 font-bold ml-1">
                                    • Paid -₹{(st.salaryPaid || 0).toLocaleString("en-IN")}
                                  </span>
                                )}
                              </div>
                              {staffOtOpenId === st.id && (
                                <QuickDeltaInputBar
                                  kind="ot"
                                  placeholder="₹ OT"
                                  value={staffOtInput}
                                  currentExisting={st.overtimePay || 0}
                                  onChange={setStaffOtInput}
                                  onSave={(amt) => {
                                    handleAddStaffOvertime(st.id, amt);
                                    setStaffOtOpenId(null);
                                    setStaffOtInput("");
                                  }}
                                  onClear={() => {
                                    handleAddStaffOvertime(st.id, 0, true);
                                    setStaffOtOpenId(null);
                                  }}
                                />
                              )}
                              {staffAdvOpenId === st.id && (
                                <QuickDeltaInputBar
                                  kind="adv"
                                  placeholder="₹ Adv"
                                  value={staffAdvInput}
                                  currentExisting={st.advancePaid || 0}
                                  onChange={setStaffAdvInput}
                                  onSave={(amt) => {
                                    handleAddStaffAdvance(st.id, amt);
                                    setStaffAdvOpenId(null);
                                    setStaffAdvInput("");
                                  }}
                                  onClear={() => {
                                    handleAddStaffAdvance(st.id, 0, true);
                                    setStaffAdvOpenId(null);
                                  }}
                                />
                              )}
                            </td>
                            <td className="px-5 py-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                                {isSimpleMode && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const opening = staffThekaOpenId !== st.id;
                                      setStaffThekaOpenId(opening ? st.id : null);
                                      setStaffOtOpenId(null);
                                      setStaffAdvOpenId(null);
                                      setStaffThekaDescInput("");
                                      setStaffThekaAmtInput("");
                                      setStaffThekaDate(todayIsoDate);
                                    }}
                                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200 hover:bg-indigo-100 transition shadow-2xs"
                                  >
                                    <span>Theka</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStaffOtOpenId(staffOtOpenId === st.id ? null : st.id);
                                    setStaffAdvOpenId(null);
                                    setStaffThekaOpenId(null);
                                    setStaffOtInput("");
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-blue-50 text-blue-800 font-semibold border border-blue-200 hover:bg-blue-100 transition shadow-2xs"
                                >
                                  <span>+ OT</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setStaffAdvOpenId(staffAdvOpenId === st.id ? null : st.id);
                                    setStaffOtOpenId(null);
                                    setStaffThekaOpenId(null);
                                    setStaffAdvInput("");
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-amber-50 text-amber-800 font-semibold border border-amber-200 hover:bg-amber-100 transition shadow-2xs"
                                >
                                  <span>{isSimpleMode ? "+ Kharchi" : "+ Advance"}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openQuickPayForStaff(st)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition shadow-2xs"
                                >
                                  <Wallet className="w-3 h-3" />
                                  <span>Pay</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedStaffForPayslip(st)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200 hover:bg-emerald-100 transition shadow-2xs"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>Payslip</span>
                                </button>
                                {userRole === "owner" && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteStaff(st.id, st.name)}
                                    title="Remove Staff"
                                    className="inline-flex items-center p-1.5 rounded-lg border border-red-200 bg-red-50/70 text-red-600 hover:bg-red-100 transition"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>

                          {isSimpleMode && staffThekaOpenId === st.id && (
                            <tr className="bg-indigo-50/40">
                              <td colSpan={7} className="px-5 py-4">
                                <StaffThekaPanel
                                  staff={st}
                                  todayIsoDate={todayIsoDate}
                                  userRole={userRole}
                                  descInput={staffThekaDescInput}
                                  amtInput={staffThekaAmtInput}
                                  dateInput={staffThekaDate}
                                  onChangeDesc={setStaffThekaDescInput}
                                  onChangeAmt={setStaffThekaAmtInput}
                                  onChangeDate={setStaffThekaDate}
                                  onAddTheka={(desc, amt, date) => {
                                    handleAddStaffTheka(st.id, desc, amt, false, date);
                                    setStaffThekaDescInput("");
                                    setStaffThekaAmtInput("");
                                  }}
                                  onPayJob={(jobId, leftAmount) =>
                                    openQuickPayForStaff(st, jobId, leftAmount)
                                  }
                                  onToggleStatus={(thekaId) =>
                                    handleToggleThekaStatus(st.id, thekaId)
                                  }
                                  onDeleteTheka={(thekaId) =>
                                    handleDeleteStaffTheka(st.id, thekaId)
                                  }
                                  onDeletePayment={(payId) =>
                                    handleDeleteStaffPayment(st.id, payId)
                                  }
                                />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Monthly Attendance Calendar */}
          {activeCalendarStaff && (() => {
            const calSummary = getStaffAttendanceSummary(activeCalendarStaff, activeCalMonth);
            return (
              <div className="min-w-0 w-full overflow-hidden bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-slate-950">
                      Monthly Attendance Calendar ({activeCalMonth}) — {activeCalendarStaff.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Click any date cell below to toggle Present (P) → Half Day (H) → Absent (A) → Unmarked. Salary updates automatically on present basis.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                    <input
                      type="month"
                      value={activeCalMonth}
                      max={currentYearMonth}
                      onChange={(e) => {
                        if (e.target.value) setStaffCalendarMonth(e.target.value);
                      }}
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 min-w-0"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        handleFillUnmarkedMonthPresent(activeCalendarStaff.id, activeCalMonth)
                      }
                      className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition text-center"
                    >
                      ✓ Fill Past Days Present
                    </button>
                    <ModernSelect
                      value={activeCalendarStaff.id}
                      onChange={(e) => setSelectedCalendarStaffId(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 min-w-0"
                    >
                      {staffList.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.trade})
                        </option>
                      ))}
                    </ModernSelect>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 min-w-0">
                    <span className="text-emerald-700 font-semibold">Present Days</span>
                    <p className="text-base sm:text-lg font-extrabold text-emerald-900 mt-0.5">
                      {calSummary.present} Days
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 min-w-0">
                    <span className="text-amber-700 font-semibold">Half Days (0.5x)</span>
                    <p className="text-base sm:text-lg font-extrabold text-amber-900 mt-0.5">
                      {calSummary.half} Days
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 min-w-0">
                    <span className="text-red-700 font-semibold">Absent Days</span>
                    <p className="text-base sm:text-lg font-extrabold text-red-900 mt-0.5">
                      {calSummary.absent} Days
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 text-white min-w-0">
                    <span className="text-slate-300 font-semibold">
                      {calSummary.advanceRecoveryDue > 0
                        ? "Adv Left (Recoverable)"
                        : "Balance Left"}
                    </span>
                    <p
                      className={`text-base sm:text-lg font-extrabold mt-0.5 truncate ${
                        calSummary.advanceRecoveryDue > 0 ? "text-amber-300" : "text-emerald-400"
                      }`}
                    >
                      ₹
                      {(calSummary.advanceRecoveryDue > 0
                        ? calSummary.advanceRecoveryDue
                        : calSummary.balanceDue
                      ).toLocaleString("en-IN")}
                    </p>
                    <p className="text-[10px] text-slate-300 mt-0.5">
                      Earned ₹{calSummary.earnedSalary.toLocaleString("en-IN")} − Minus ₹
                      {(
                        calSummary.pfDeduction +
                        calSummary.advancePaid +
                        calSummary.salaryPaid
                      ).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-7 gap-1 sm:gap-2 pt-2">
                    {Array.from({ length: daysInCalMonth }, (_, idx) => idx + 1).map((dayNum) => {
                      const status = getStaffDayStatus(
                        activeCalendarStaff,
                        dayNum,
                        activeCalMonth
                      );
                      const dateKey = `${activeCalMonth}-${String(dayNum).padStart(2, "0")}`;
                      const isFuture = status === "future";
                      const nextStatus =
                        status === "present"
                          ? "half_day"
                          : status === "half_day"
                            ? "absent"
                            : status === "absent"
                              ? "unmarked"
                              : "present";
                      return (
                        <button
                          key={dayNum}
                          type="button"
                          disabled={isFuture}
                          onClick={() =>
                            handleSetStaffAttendance(activeCalendarStaff.id, dateKey, nextStatus)
                          }
                          className={`p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl border text-center transition flex flex-col items-center justify-center gap-0.5 sm:gap-1 ${
                            isFuture
                              ? "bg-slate-50/40 border-slate-100 text-slate-300 cursor-not-allowed"
                              : status === "present"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100"
                                : status === "half_day"
                                  ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
                                  : status === "absent"
                                    ? "bg-red-50 border-red-200 text-red-700 hover:bg-red-100"
                                    : "bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100"
                          }`}
                        >
                          <span className="text-[11px] font-bold">{dayNum}</span>
                          <span className="text-[10px] font-extrabold uppercase">
                            {status === "present"
                              ? "P"
                              : status === "half_day"
                                ? "H"
                                : status === "absent"
                                  ? "A"
                                  : "—"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
});
SmallBusinessStaffView.displayName = "SmallBusinessStaffView";
