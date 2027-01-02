"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Copy,
  KeyRound,
  Lock,
  Mic,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { defaultOwnerAccount, MockState, UserAccount, UserRole } from "@/lib/data/mock-db";
import { DashboardModalKey } from "@/components/dashboard/DashboardModals";
import { ModernSelect } from "@/components/ui/select";

export interface StaffOnboardingUpdatePatch {
  employeeCode?: string;
  joiningDate?: string;
  email?: string;
  emergencyPhone?: string;
  department?: string;
  reportingTo?: string;
  idProofType?: "Aadhaar" | "PAN" | "Voter ID" | "Driving License";
  idProofLast4?: string;
  panNumber?: string;
  bankAccount?: string;
  ifscCode?: string;
  pfUan?: string;
  onboardingChecklist: {
    idVerified: boolean;
    bankKycAdded: boolean;
    siteInductionDone: boolean;
    safetyGearIssued: boolean;
    crmLoginGranted: boolean;
  };
}

export interface UserAccountUpdatePatch {
  name: string;
  role: UserRole;
  assignedSite: string;
  phone: string;
  password?: string;
}

export interface TeamLoginsViewProps {
  userRole: UserRole;
  currentUser: UserAccount | null;
  data: MockState;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  onPrefillLoginForStaff: (staff: MockState["staff"][number]) => void;
  handleUpdateStaffOnboarding: (staffId: number, patch: StaffOnboardingUpdatePatch) => void;
  handleUpdateUserAccount: (userId: number, patch: UserAccountUpdatePatch) => void;
  handleToggleUserStatus: (userId: number) => void;
  handleDeleteUser: (userId: number) => void;
  showToast: (msg: string) => void;
}

function getOnboardingProgress(st: MockState["staff"][number], users: UserAccount[]) {
  const cl = st.onboardingChecklist || {
    idVerified: false,
    bankKycAdded: false,
    siteInductionDone: false,
    safetyGearIssued: false,
    crmLoginGranted: false,
  };
  const hasLogin =
    cl.crmLoginGranted ||
    Boolean(st.linkedUserId && users.some((u) => u.id === st.linkedUserId)) ||
    users.some((u) => u.name.trim().toLowerCase() === st.name.trim().toLowerCase());
  const checks = [
    cl.idVerified || Boolean(st.idProofLast4),
    cl.bankKycAdded || Boolean(st.bankAccount || st.panNumber),
    cl.siteInductionDone,
    cl.safetyGearIssued,
    hasLogin,
  ];
  const doneCount = checks.filter(Boolean).length;
  // Daily labor without CRM portal need still counts complete at 4/4 operational checks
  const isOperationalReady =
    st.roleType !== "monthly_staff" ? checks[0] && checks[1] && checks[2] && checks[3] : doneCount === 5;
  return {
    doneCount,
    totalCount: 5,
    hasLogin,
    pct: Math.round((doneCount / 5) * 100),
    isCompleted: st.onboardingStatus === "completed" || isOperationalReady,
  };
}

export const TeamLoginsView: React.FC<TeamLoginsViewProps> = ({
  userRole,
  currentUser,
  data,
  setModalOpen,
  onPrefillLoginForStaff,
  handleUpdateStaffOnboarding,
  handleUpdateUserAccount,
  handleToggleUserStatus,
  handleDeleteUser,
  showToast,
}) => {
  const [subTab, setSubTab] = useState<"onboarding" | "logins">("onboarding");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "completed">("all");
  const [showFlowGuide, setShowFlowGuide] = useState(true);

  const [drawerStaffId, setDrawerStaffId] = useState<number | null>(null);
  const [staffPatchDraft, setStaffPatchDraft] = useState<StaffOnboardingUpdatePatch | null>(null);

  const [drawerUserId, setDrawerUserId] = useState<number | null>(null);
  const [userEditDraft, setUserEditDraft] = useState<UserAccountUpdatePatch | null>(null);

  const usersList = data.users || [defaultOwnerAccount];

  const onboardingStats = useMemo(() => {
    let completed = 0;
    let pending = 0;
    for (const st of data.staff) {
      const prog = getOnboardingProgress(st, usersList);
      if (prog.isCompleted) completed += 1;
      else pending += 1;
    }
    const activeLogins = usersList.filter((u) => u.status === "active").length;
    return { total: data.staff.length, completed, pending, activeLogins };
  }, [data.staff, usersList]);

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.staff.filter((st) => {
      const prog = getOnboardingProgress(st, usersList);
      if (statusFilter === "completed" && !prog.isCompleted) return false;
      if (statusFilter === "pending" && prog.isCompleted) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        (st.employeeCode || "").toLowerCase().includes(q) ||
        st.trade.toLowerCase().includes(q) ||
        (st.department || "").toLowerCase().includes(q) ||
        st.siteName.toLowerCase().includes(q) ||
        st.phone.toLowerCase().includes(q)
      );
    });
  }, [data.staff, usersList, searchQuery, statusFilter]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return usersList.filter(
      (u) =>
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.assignedSite.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [usersList, searchQuery]);

  const drawerStaff = useMemo(
    () => (drawerStaffId === null ? null : data.staff.find((s) => s.id === drawerStaffId) || null),
    [drawerStaffId, data.staff]
  );

  const drawerUser = useMemo(
    () => (drawerUserId === null ? null : usersList.find((u) => u.id === drawerUserId) || null),
    [drawerUserId, usersList]
  );

  useEffect(() => {
    if (drawerStaffId === null && drawerUserId === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerStaffId(null);
        setDrawerUserId(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerStaffId, drawerUserId]);

  const openStaffOnboardingDrawer = (st: MockState["staff"][number]) => {
    const prog = getOnboardingProgress(st, usersList);
    setDrawerStaffId(st.id);
    setStaffPatchDraft({
      employeeCode: st.employeeCode || `EMP-${String(st.id).slice(-3)}`,
      joiningDate: st.joiningDate || new Date().toISOString().split("T")[0],
      email: st.email || "",
      emergencyPhone: st.emergencyPhone || "",
      department: st.department || "Site Execution",
      reportingTo: st.reportingTo || data.businessProfile?.ownerName || "",
      idProofType: st.idProofType || "Aadhaar",
      idProofLast4: st.idProofLast4 || "",
      panNumber: st.panNumber || "",
      bankAccount: st.bankAccount || "",
      ifscCode: st.ifscCode || "",
      pfUan: st.pfUan || "",
      onboardingChecklist: {
        idVerified: Boolean(st.onboardingChecklist?.idVerified || st.idProofLast4),
        bankKycAdded: Boolean(st.onboardingChecklist?.bankKycAdded || st.bankAccount || st.panNumber),
        siteInductionDone: Boolean(st.onboardingChecklist?.siteInductionDone),
        safetyGearIssued: Boolean(st.onboardingChecklist?.safetyGearIssued),
        crmLoginGranted: prog.hasLogin,
      },
    });
  };

  const openUserEditDrawer = (u: UserAccount) => {
    setDrawerUserId(u.id);
    setUserEditDraft({
      name: u.name,
      role: u.role,
      assignedSite: u.assignedSite,
      phone: u.phone,
      password: "",
    });
  };

  const buildWelcomeMessage = (u: UserAccount) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://dammerz.in";
    const passLine =
      !u.password || u.password === "__HASHED__" || u.password.startsWith("scrypt$")
        ? "Password: (Set by Admin — ask Owner if reset needed)"
        : `Password: ${u.password}`;
    return (
      `Welcome to *${data.businessProfile?.companyName || "Dammerz Business Management Application"}*, ${u.name}!\n` +
      `Your team portal onboarding is complete.\n` +
      `Portal URL: ${origin}/login\n` +
      `Username: ${u.username}\n` +
      `${passLine}\n` +
      `Role: ${u.role.replace("_", " ").toUpperCase()}\n` +
      `Assigned Location: ${u.assignedSite}`
    );
  };

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {userRole !== "owner" ? (
        <div className="bg-white rounded-2xl border border-red-200 p-12 text-center shadow-sm">
          <Lock className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h3 className="font-bold text-slate-950 text-lg">Access Denied — Owner Only</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Only the Owner login can onboard employees with KYC/Bank records or create and manage portal logins.
          </p>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 text-xs font-bold border border-indigo-200 mb-2">
                <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>Employee Onboarding, KYC Verification &amp; Portal Access</span>
              </div>
              <h1 className="text-2xl font-extrabold text-slate-950 tracking-tight">
                Employee Onboarding &amp; Team Logins
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Onboard employees with ID/KYC, bank details &amp; induction checklists, grant restricted portal logins, and send welcome kits.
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
                onClick={() => setModalOpen("user_login")}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>+ Create Portal Login</span>
              </button>
              <button
                type="button"
                onClick={() => setModalOpen("staff")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-sm hover:bg-slate-800 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Onboard New Employee</span>
              </button>
            </div>
          </div>

          {/* Collapsible 3-Step Onboarding Flow Guide */}
          {showFlowGuide && (
            <div className="grid sm:grid-cols-3 gap-2.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-3 text-xs">
              <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>Create Employee Profile</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">Role, salary/wage, site &amp; joining date</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen("staff")}
                  className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[11px] hover:bg-indigo-100 shrink-0 cursor-pointer"
                >
                  + Start
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>Verify KYC &amp; Induction</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">Aadhaar/PAN, bank A/C &amp; safety gear</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubTab("onboarding");
                    setStatusFilter("pending");
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-bold text-[11px] hover:bg-amber-100 shrink-0 cursor-pointer"
                >
                  {onboardingStats.pending} Pending
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-slate-200/80 px-3.5 py-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>Issue Login &amp; Welcome Kit</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">Send WhatsApp credentials cleanly</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab("logins")}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px] hover:bg-emerald-100 shrink-0 cursor-pointer"
                >
                  Logins →
                </button>
              </div>
            </div>
          )}

          {/* 4-Card KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => {
                setSubTab("onboarding");
                setStatusFilter("all");
              }}
              className="text-left bg-white p-4 rounded-2xl border border-slate-200/90 shadow-xs space-y-1 hover:border-slate-300 cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-slate-500">Total Workforce</span>
              <p className="text-xl font-extrabold text-slate-950 tabular-nums">{onboardingStats.total}</p>
              <p className="text-[11px] text-slate-500">Registered staff &amp; site crews</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSubTab("onboarding");
                setStatusFilter("completed");
              }}
              className="text-left bg-white p-4 rounded-2xl border border-emerald-200/90 shadow-xs space-y-1 hover:border-emerald-400 cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-emerald-800">Onboarding Completed</span>
              <p className="text-xl font-extrabold text-emerald-700 tabular-nums">{onboardingStats.completed}</p>
              <p className="text-[11px] text-emerald-700/80">KYC, bank &amp; induction ready</p>
            </button>

            <button
              type="button"
              onClick={() => {
                setSubTab("onboarding");
                setStatusFilter("pending");
              }}
              className="text-left bg-white p-4 rounded-2xl border border-amber-200/90 shadow-xs space-y-1 hover:border-amber-400 cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-amber-900">Pending Checklist</span>
              <p className="text-xl font-extrabold text-amber-800 tabular-nums">{onboardingStats.pending}</p>
              <p className="text-[11px] text-amber-800/80">Need KYC, bank or induction</p>
            </button>

            <button
              type="button"
              onClick={() => setSubTab("logins")}
              className="text-left bg-white p-4 rounded-2xl border border-indigo-200/90 shadow-xs space-y-1 hover:border-indigo-400 cursor-pointer"
            >
              <span className="text-[11px] font-semibold text-indigo-800">Active Application Logins</span>
              <p className="text-xl font-extrabold text-indigo-700 tabular-nums">{onboardingStats.activeLogins}</p>
              <p className="text-[11px] text-indigo-700/80">{usersList.length} total portal accounts</p>
            </button>
          </div>

          {/* Sub-Tabs & Search */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSubTab("onboarding")}
                  className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                    subTab === "onboarding" ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  1. Employee Onboarding ({data.staff.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab("logins")}
                  className={`px-3 py-1.5 rounded-xl transition cursor-pointer ${
                    subTab === "logins" ? "bg-slate-900 text-white shadow-xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  2. Portal Logins &amp; Welcome Kits ({usersList.length})
                </button>
              </div>

              <div className="relative w-full lg:w-72">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search employee, ID, trade, site..."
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

            {subTab === "onboarding" && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100 text-[11px] font-bold">
                {(
                  [
                    ["all", `All Employees (${onboardingStats.total})`],
                    ["pending", `Pending Onboarding (${onboardingStats.pending})`],
                    ["completed", `Completed (${onboardingStats.completed})`],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setStatusFilter(k)}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer transition ${
                      statusFilter === k ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ============================================================ */}
          {/* TAB 1: EMPLOYEE ONBOARDING DIRECTORY                         */}
          {/* ============================================================ */}
          {subTab === "onboarding" && (
            <>
              {filteredStaff.length === 0 ? (
                <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center">
                  <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                  <h3 className="font-bold text-slate-900 text-base">No Employees Match Filter</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Click &ldquo;+ Onboard New Employee&rdquo; to add staff with ID proof, bank details, and portal access.
                  </p>
                  <button
                    type="button"
                    onClick={() => setModalOpen("staff")}
                    className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                  >
                    + Onboard Employee
                  </button>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  {/* Mobile Onboarding Cards */}
                  <div className="md:hidden divide-y divide-slate-100">
                    {filteredStaff.map((st) => {
                      const prog = getOnboardingProgress(st, usersList);
                      return (
                        <div key={st.id} className="p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {st.employeeCode || `EMP-${String(st.id).slice(-3)}`}
                                </span>
                                <span className="font-bold text-sm text-slate-950 truncate">{st.name}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {st.trade} · {st.siteName}
                              </div>
                            </div>
                            <span className={`shrink-0 text-[11px] font-bold ${prog.isCompleted ? "text-emerald-700" : "text-amber-800"}`}>
                              {prog.doneCount}/{prog.totalCount}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${prog.isCompleted ? "bg-emerald-500" : "bg-amber-500"}`}
                              style={{ width: `${prog.pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600">
                            <span>{st.idProofLast4 ? `${st.idProofType || "ID"} ••••${st.idProofLast4}` : "ID Pending"}</span>
                            <span className="font-mono">{st.bankAccount ? `A/C ${st.bankAccount}` : "Bank Pending"}</span>
                          </div>
                          <div className="flex items-center gap-1.5 pt-0.5">
                            {!prog.hasLogin && (
                              <button
                                type="button"
                                onClick={() => onPrefillLoginForStaff(st)}
                                className="flex-1 px-2.5 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-bold"
                              >
                                + Grant Login
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openStaffOnboardingDrawer(st)}
                              className="flex-1 px-2.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              <span>Checklist</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold text-[11px]">
                      <tr>
                        <th className="px-5 py-3.5">Employee &amp; ID</th>
                        <th className="px-5 py-3.5">Site / Branch</th>
                        <th className="px-5 py-3.5">KYC &amp; Bank</th>
                        <th className="px-5 py-3.5">Onboarding Progress</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredStaff.map((st) => {
                        const prog = getOnboardingProgress(st, usersList);
                        return (
                          <tr key={st.id} className="hover:bg-slate-50/75 transition">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                                  {st.employeeCode || `EMP-${String(st.id).slice(-3)}`}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openStaffOnboardingDrawer(st)}
                                  className="font-bold text-slate-950 hover:text-blue-700 cursor-pointer text-left"
                                >
                                  {st.name}
                                </button>
                              </div>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                {st.trade} {st.department ? `· ${st.department}` : ""}{" "}
                                {st.joiningDate ? `· Joined ${st.joiningDate}` : ""}
                              </div>
                            </td>

                            <td className="px-5 py-3.5">
                              <div className="font-semibold text-slate-800">{st.siteName}</div>
                              <div className="text-[11px] text-slate-400">{st.phone}</div>
                            </td>

                            <td className="px-5 py-3.5">
                              <div className="text-[11px] font-semibold text-slate-800">
                                {st.idProofLast4 ? `${st.idProofType || "ID"} ••••${st.idProofLast4}` : "ID Pending"}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                {st.bankAccount ? `A/C: ${st.bankAccount}` : "Bank / UPI Pending"}
                              </div>
                            </td>

                            <td className="px-5 py-3.5 min-w-[165px]">
                              <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                                <span className={prog.isCompleted ? "text-emerald-700" : "text-amber-800"}>
                                  {prog.isCompleted ? "Completed" : "In Progress"}
                                </span>
                                <span className="text-slate-500">
                                  {prog.doneCount}/{prog.totalCount}
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${prog.isCompleted ? "bg-emerald-500" : "bg-amber-500"}`}
                                  style={{ width: `${prog.pct}%` }}
                                />
                              </div>
                            </td>

                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                                {!prog.hasLogin && (
                                  <button
                                    type="button"
                                    onClick={() => onPrefillLoginForStaff(st)}
                                    className="px-2.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                  >
                                    + Grant Login
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openStaffOnboardingDrawer(st)}
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                  <span>Checklist</span>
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
            </>
          )}

          {/* ============================================================ */}
          {/* TAB 2: CRM LOGINS & WELCOME KITS                             */}
          {/* ============================================================ */}
          {subTab === "logins" && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-blue-950">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Security Boundaries:</span> Logins for <b>Supervisor</b>,{" "}
                  <b>Site Engineer</b>, <b>Project Manager</b>, and <b>Manager</b> can submit DPRs, attendance, and site bills, but <b>cannot approve requests</b> or manage user logins.
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                {/* Mobile CRM Login Cards */}
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const welcomeTxt = buildWelcomeMessage(u);
                    const digits = (u.phone || "").replace(/\D/g, "");
                    const waDigits = digits.length === 10 ? `91${digits}` : digits;
                    return (
                      <div key={u.id} className="p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-950 truncate">{u.name}</div>
                            <div className="text-[11px] text-slate-500">{u.phone} · {u.assignedSite}</div>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              u.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                          >
                            {u.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-1.5">
                          <span className="font-mono font-semibold text-slate-800">{u.username}</span>
                          <span className="px-2 py-0.5 rounded-full font-bold uppercase text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
                            {u.role.replace("_", " ")}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(welcomeTxt);
                              showToast(`Copied onboarding invite for ${u.name}!`);
                            }}
                            className="p-2 rounded-xl bg-slate-100 text-slate-700"
                            title="Copy Welcome Invite"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(welcomeTxt)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs"
                          >
                            <Send className="w-3 h-3" />
                            <span>Welcome Kit</span>
                          </a>
                          {u.id !== currentUser?.id && (
                            <>
                              <button
                                type="button"
                                onClick={() => openUserEditDrawer(u)}
                                className="p-2 rounded-xl border border-slate-200 text-slate-600"
                                title="Edit Role / Reset Password"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleUserStatus(u.id)}
                                className="px-2.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs"
                              >
                                {u.status === "active" ? "Disable" : "Enable"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id)}
                                className="p-2 rounded-xl border border-red-200 text-red-600"
                                title="Delete Login"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                    <tr>
                      <th className="px-5 py-3.5">Employee</th>
                      <th className="px-5 py-3.5">Username / Password</th>
                      <th className="px-5 py-3.5">Role &amp; Site</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Welcome Kit &amp; Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredUsers.map((u) => {
                      const welcomeTxt = buildWelcomeMessage(u);
                      const digits = (u.phone || "").replace(/\D/g, "");
                      const waDigits = digits.length === 10 ? `91${digits}` : digits;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70 transition">
                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-950">{u.name}</div>
                            <div className="text-[11px] text-slate-400">{u.phone}</div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="font-mono font-semibold text-slate-800">{u.username}</div>
                            <div className="text-[11px] font-mono text-slate-400">
                              {!u.password || u.password === "__HASHED__" || u.password.startsWith("scrypt$")
                                ? "•••••••• (Encrypted)"
                                : u.password}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                u.role === "owner"
                                  ? "bg-slate-900 text-white"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                              }`}
                            >
                              {u.role.replace("_", " ")}
                            </span>
                            <div className="text-[11px] text-slate-500 mt-1">{u.assignedSite}</div>
                          </td>
                          <td className="px-5 py-4">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                                u.status === "active"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-red-50 text-red-700 border border-red-200"
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(welcomeTxt);
                                  showToast(`Copied onboarding invite for ${u.name}!`);
                                }}
                                className="p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                                title="Copy Welcome Invite"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <a
                                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(welcomeTxt)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 font-bold text-[11px]"
                                title="Send Onboarding Welcome Kit via WhatsApp"
                              >
                                <Send className="w-3 h-3" />
                                <span>Welcome Kit</span>
                              </a>
                              {u.id !== currentUser?.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openUserEditDrawer(u)}
                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                    title="Edit Role / Reset Password"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserStatus(u.id)}
                                    className="px-2 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-[11px] cursor-pointer"
                                  >
                                    {u.status === "active" ? "Disable" : "Enable"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(u.id)}
                                    className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                                    title="Delete Login"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ============================================================ */}
      {/* SLIDE-OVER EMPLOYEE ONBOARDING CHECKLIST DRAWER (z-[45])     */}
      {/* ============================================================ */}
      {drawerStaff && staffPatchDraft && (
        <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
          <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerStaffId(null)} />
          <aside className="relative z-10 w-full max-w-lg bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono font-bold text-indigo-700">{staffPatchDraft.employeeCode}</span>
                <h2 className="font-extrabold text-slate-950 text-base mt-0.5">{drawerStaff.name}</h2>
                <p className="text-xs text-slate-500">
                  {drawerStaff.trade} · {drawerStaff.siteName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerStaffId(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateStaffOnboarding(drawerStaff.id, staffPatchDraft);
                setDrawerStaffId(null);
              }}
              className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs"
            >
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                <span className="font-bold text-slate-900 block">Onboarding Verification Checklist</span>
                {(
                  [
                    ["idVerified", "Government ID Verified (Aadhaar / PAN / Voter ID)"],
                    ["bankKycAdded", "Bank Account / IFSC / PAN Added for Payouts"],
                    ["siteInductionDone", "Site Rules & Role Induction Completed"],
                    ["safetyGearIssued", "Safety PPE / Toolkit Issued"],
                    ["crmLoginGranted", "Application Portal Access Granted"],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 text-slate-700 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={staffPatchDraft.onboardingChecklist[key]}
                      onChange={(e) =>
                        setStaffPatchDraft({
                          ...staffPatchDraft,
                          onboardingChecklist: {
                            ...staffPatchDraft.onboardingChecklist,
                            [key]: e.target.checked,
                          },
                        })
                      }
                      className="rounded"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Employee ID</label>
                  <input
                    type="text"
                    value={staffPatchDraft.employeeCode || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, employeeCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <input
                    type="text"
                    value={staffPatchDraft.department || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Joining Date</label>
                  <input
                    type="date"
                    value={staffPatchDraft.joiningDate || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={staffPatchDraft.email || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={staffPatchDraft.emergencyPhone || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, emergencyPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ID Type</label>
                  <ModernSelect
                    value={staffPatchDraft.idProofType || "Aadhaar"}
                    onChange={(e) =>
                      setStaffPatchDraft({
                        ...staffPatchDraft,
                        idProofType: e.target.value as StaffOnboardingUpdatePatch["idProofType"],
                      })
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="Aadhaar">Aadhaar</option>
                    <option value="PAN">PAN</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Driving License">DL</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ID Last 4</label>
                  <input
                    type="text"
                    value={staffPatchDraft.idProofLast4 || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, idProofLast4: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PAN #</label>
                  <input
                    type="text"
                    value={staffPatchDraft.panNumber || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, panNumber: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Bank A/C / UPI</label>
                  <input
                    type="text"
                    value={staffPatchDraft.bankAccount || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, bankAccount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={staffPatchDraft.ifscCode || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, ifscCode: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PF UAN</label>
                  <input
                    type="text"
                    value={staffPatchDraft.pfUan || ""}
                    onChange={(e) => setStaffPatchDraft({ ...staffPatchDraft, pfUan: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                {!staffPatchDraft.onboardingChecklist.crmLoginGranted ? (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerStaffId(null);
                      onPrefillLoginForStaff(drawerStaff);
                    }}
                    className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold hover:bg-indigo-100 cursor-pointer"
                  >
                    + Grant Application Login
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save Onboarding Record</span>
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* ============================================================ */}
      {/* EDIT USER LOGIN DRAWER (z-[45])                              */}
      {/* ============================================================ */}
      {drawerUser && userEditDraft && (
        <div className="fixed inset-0 z-[45] flex justify-end bg-slate-950/45 backdrop-blur-[1px]">
          <div className="fixed inset-0" aria-hidden="true" onClick={() => setDrawerUserId(null)} />
          <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50 flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono font-bold text-slate-500">{drawerUser.username}</span>
                <h2 className="font-extrabold text-slate-950 text-base">{drawerUser.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerUserId(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateUserAccount(drawerUser.id, userEditDraft);
                setDrawerUserId(null);
              }}
              className="p-4 sm:p-5 space-y-3.5 text-xs flex-1 overflow-y-auto"
            >
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={userEditDraft.name}
                  onChange={(e) => setUserEditDraft({ ...userEditDraft, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Role</label>
                <ModernSelect
                  value={userEditDraft.role}
                  onChange={(e) => setUserEditDraft({ ...userEditDraft, role: e.target.value as UserRole })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
                >
                  <option value="supervisor">Supervisor (Restricted)</option>
                  <option value="site_engineer">Site Engineer (Restricted)</option>
                  <option value="project_manager">Project Manager (Restricted)</option>
                  <option value="manager">Manager (Restricted)</option>
                  <option value="owner">Owner / Co-Admin</option>
                </ModernSelect>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Assigned Site / Branch</label>
                <input
                  type="text"
                  value={userEditDraft.assignedSite}
                  onChange={(e) => setUserEditDraft({ ...userEditDraft, assignedSite: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={userEditDraft.phone}
                  onChange={(e) => setUserEditDraft({ ...userEditDraft, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Reset Password (Optional)</label>
                <input
                  type="text"
                  placeholder="Leave blank to keep current password"
                  value={userEditDraft.password || ""}
                  onChange={(e) => setUserEditDraft({ ...userEditDraft, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerUserId(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 cursor-pointer"
                >
                  Save Access Settings
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
};

export interface SiteAiChatViewProps {
  data: MockState;
  currentUser: UserAccount | null;
  userRole: UserRole;
  chatSiteId: string;
  setChatSiteId: React.Dispatch<React.SetStateAction<string>>;
  chatMessages: Array<{ sender: "user" | "ai"; text: string; time: string; queuedItem?: MockState["approvalQueue"][number] }>;
  isAiChatLoading: boolean;
  chatInput: string;
  setChatInput: React.Dispatch<React.SetStateAction<string>>;
  isListeningSpeech: boolean;
  setIsListeningSpeech: React.Dispatch<React.SetStateAction<boolean>>;
  setIsVoiceModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleApprovalAction: (
    id: number,
    action: "approve" | "reject",
    overrideItem?: MockState["approvalQueue"][0]
  ) => Promise<boolean>;
  handleSendChatMessage: (e: React.FormEvent) => void;
}

export const SiteAiChatView: React.FC<SiteAiChatViewProps> = ({
  data,
  currentUser,
  userRole,
  chatSiteId,
  setChatSiteId,
  chatMessages,
  isAiChatLoading,
  chatInput,
  setChatInput,
  isListeningSpeech,
  setIsListeningSpeech,
  setIsVoiceModalOpen,
  handleApprovalAction,
  handleSendChatMessage,
}) => {
  const locationList =
    data.businessProfile?.accountType === "product_based"
      ? (data.shops || []).map((s) => ({ id: s.id, name: s.name }))
      : data.sites.map((s) => ({ id: s.id, name: s.name }));
  const activeSiteValue = chatSiteId || String(locationList[0]?.id || "");

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-950">Site Engineer &amp; Supervisor AI Chatbot</h1>
        <p className="text-xs text-slate-500 mt-1">
          Site team inputs daily updates here via conversational prompts. AI parses data and stages it for Owner approval.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100dvh-215px)] sm:h-[calc(100dvh-230px)] min-h-[380px] max-h-[600px]">
        <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">DAMMERZ AI Site &amp; Staff Agent</p>
              <p className="text-[11px] text-slate-500">
                Smart AI Parser • Logged in: {currentUser?.name} ({userRole.replace("_", " ").toUpperCase()})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ModernSelect
              value={activeSiteValue}
              onChange={(e) => setChatSiteId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800"
            >
              {locationList.map((loc) => (
                <option key={loc.id} value={String(loc.id)}>
                  {loc.name}
                </option>
              ))}
            </ModernSelect>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              Online &amp; Ready
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {chatMessages.map((msg, i) => (
            <div
              key={i}
              className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[85%] p-3.5 rounded-2xl ${msg.sender === "user"
                  ? "bg-slate-900 text-white rounded-tr-none shadow-sm"
                  : "bg-slate-100 text-slate-900 rounded-tl-none border border-slate-200/70"
                  }`}
              >
                <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                {msg.queuedItem && (() => {
                  const liveItem = data.approvalQueue.find((q) => q.id === msg.queuedItem!.id);
                  const liveStatus = liveItem?.status || msg.queuedItem.status;
                  return (
                    <div className="mt-2.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold uppercase text-indigo-700">
                          {msg.queuedItem.entityType.replace(/_/g, " ")}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            liveStatus === "approved"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : liveStatus === "rejected"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {liveStatus === "approved"
                            ? "✓ Approved"
                            : liveStatus === "rejected"
                              ? "✕ Declined"
                              : "⏳ Pending Approval"}
                        </span>
                      </div>
                      <p className="font-semibold text-slate-800">{liveItem?.summary || msg.queuedItem.summary}</p>
                      {msg.queuedItem.entityType === "sales" && msg.queuedItem.details && (
                        <div className="flex flex-wrap gap-1.5 text-[10px] text-slate-600 pt-0.5">
                          {Boolean(msg.queuedItem.details.billDate) && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 font-semibold">
                              Date: {String(msg.queuedItem.details.billDate)}
                            </span>
                          )}
                          {msg.queuedItem.details.gstRatePct !== undefined && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-bold">
                              GST: {String(msg.queuedItem.details.gstRatePct)}% (₹{Number(msg.queuedItem.details.taxGst || 0).toLocaleString("en-IN")})
                            </span>
                          )}
                          {Boolean(msg.queuedItem.details.clientGstin) && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 font-mono font-bold">
                              GSTIN: {String(msg.queuedItem.details.clientGstin)}
                            </span>
                          )}
                          {Boolean(msg.queuedItem.details.clientPhone) && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100">
                              {String(msg.queuedItem.details.clientPhone)}
                            </span>
                          )}
                        </div>
                      )}
                      {liveStatus === "pending" && userRole === "owner" && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(msg.queuedItem!.id, "approve")}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 transition"
                          >
                            ✓ Approve &amp; Save to Database
                          </button>
                          <button
                            type="button"
                            onClick={() => handleApprovalAction(msg.queuedItem!.id, "reject")}
                            className="px-2.5 py-1 rounded-lg bg-white border border-red-200 text-red-600 font-semibold hover:bg-red-50 transition"
                          >
                            ✕ Reject
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.time}</span>
            </div>
          ))}

          {isAiChatLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200 w-fit">
              <Sparkles className="w-4 h-4 text-indigo-600 animate-spin" />
              <span>Gemini AI is parsing entities, checking units, and staging for Owner approval...</span>
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-100 bg-slate-50 flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0">
          <span className="text-slate-400 font-semibold shrink-0">Quick Log:</span>
          <button
            type="button"
            onClick={() => setChatInput("Aaj ke saare business updates, attendance aur stock ka summary Hinglish mein batao")}
            className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-800 font-semibold hover:bg-indigo-100 whitespace-nowrap"
          >
            📊 Hinglish Summary
          </button>
          <button
            type="button"
            onClick={() =>
              setChatInput(`Pay ${data.staff[0]?.name || "Rahul"} 2000 kharch via UPI`)
            }
            className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-semibold hover:bg-amber-100 whitespace-nowrap"
          >
            💸 Staff Pay / Kharch
          </button>
          <button
            type="button"
            onClick={() =>
              setChatInput(
                "Create bill\nName: Rajesh Kumar\nFirm: Kumar Traders\nAddress: Plot 45 Sector 14, Gurugram\nPhone: 9811223344\nGSTIN: 07AABCU9603R1ZM\nDate: 15 Dec 2026\nItems: 20 Bags Cement @ 400\nGST: 18%\nPaid: 5000 UPI"
              )
            }
            className="px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-900 font-semibold hover:bg-blue-100 whitespace-nowrap"
          >
            🧾 Historical Bill (Name/Addr/GST/Date)
          </button>
          <button
            type="button"
            onClick={() => setChatInput("Add employee Ramesh Kumar Painter phone 9876543210 daily wage 850")}
            className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold hover:bg-emerald-100 whitespace-nowrap"
          >
            👷 + Add Employee
          </button>
          {data.businessProfile?.accountType === "product_based" ? (
            <>
              <button
                type="button"
                onClick={() => setChatInput("Sold 10 Pcs LED Panels to Mehta Electricals for 8500")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                💰 Log Sale (₹8,500)
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Purchased 50 boxes Stock from Agarwal Wholesale for 32000")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                🛒 Restock Purchase (₹32,000)
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Aaj 4 counter staff aur 2 godown helpers present hain")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                👥 Log Staff Attendance
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Received 100 cartons Packaging Material in godown from Balaji Traders")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                📦 Stock Inward
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Shop electricity and tea expense 1800 today")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                🧾 Log Expense
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setChatInput("Aaj 200 bags UltraTech cement receive hua Shree Ji se challan 4410")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                📦 200 Bags Cement Inward
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Today 18 masons and 24 helpers present, 2 hours overtime on 4th floor slab")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                👷 18 Masons &amp; 24 Helpers Attendance
              </button>
              <button
                type="button"
                onClick={() => setChatInput("15 tons Fe-550 TMT Steel delivered by Jindal Steel for raft")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                🏗️ 15 Tons TMT Steel Delivery
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Sold 50 bags UltraTech cement to Sharma Builders for 22500")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                💰 Log Sale (₹22,500)
              </button>
              <button
                type="button"
                onClick={() => setChatInput("Purchased 10 tons TMT steel from Jindal Steel for 620000")}
                className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
              >
                🛒 Log Purchase (₹6,20,000)
              </button>
            </>
          )}
        </div>

        <form onSubmit={handleSendChatMessage} className="p-4 border-t border-slate-200 bg-slate-50/50 flex gap-2">
          <button
            type="button"
            onClick={() => {
              const SpeechRec = (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void } }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void } }).webkitSpeechRecognition;
              if (SpeechRec) {
                const rec = new SpeechRec();
                rec.lang = "en-IN";
                setIsListeningSpeech(true);
                rec.onresult = (ev) => {
                  const transcript = ev.results?.[0]?.[0]?.transcript || "";
                  if (transcript) setChatInput(transcript);
                };
                rec.onend = () => setIsListeningSpeech(false);
                rec.start();
              } else {
                setIsVoiceModalOpen(true);
              }
            }}
            title="Dictate Site Voice Note (Hinglish/English Speech)"
            className={`px-3.5 py-2.5 rounded-xl text-white text-xs font-semibold transition shadow-sm flex items-center gap-1.5 shrink-0 ${isListeningSpeech ? "bg-red-600 hover:bg-red-700" : "bg-amber-500 hover:bg-amber-600"
              }`}
          >
            <Mic className="w-3.5 h-3.5 animate-pulse" />
            <span className="hidden sm:inline">{isListeningSpeech ? "Listening..." : "Voice Note"}</span>
          </button>
          <textarea
            rows={1}
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (chatInput.trim() && !isAiChatLoading) {
                  e.currentTarget.form?.requestSubmit();
                }
              }
            }}
            placeholder="Paste historical bill (Name, Address, GSTIN, Date), buy stock, mark attendance ('25 Dec Rahul absent'), or add/pay staff..."
            className="flex-1 min-w-0 px-3 sm:px-4 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-slate-900 bg-white resize-y min-h-[40px] max-h-36 leading-snug"
          />
          <button
            type="submit"
            disabled={isAiChatLoading || !chatInput.trim()}
            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition shadow-sm disabled:opacity-50 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};

